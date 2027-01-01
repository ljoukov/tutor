import { noteStudyEvent } from '#lib/activity/events.js';
import { reportFailure } from '#lib/diagnostics.js';
import { resolve } from '$app/paths';
import { Conversation, type Turn } from './context.svelte';
import type { AskStreamEvent, TutorError, TutorPending, TutorPracticeRequest, TutorResponse, TutorStatus } from './protocol';
import type { AskStoredTurn, AskThreadSummary, AskThreadView } from './threads';

type Availability = TutorStatus['status'] | 'idle' | 'loading' | 'error' | 'paper-active' | 'account-changed';

export function browserValue(storage: 'localStorage' | 'sessionStorage', key: string, value?: string): string {
  try {
    const store = window[storage];
    if (value === undefined) return store.getItem(key) ?? '';
    if (value) store.setItem(key, value);
    else store.removeItem(key);
  } catch { /* The open conversation still works with browser storage disabled. */ }
  return '';
}

class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message); }
}

const reconnectDelays = [150, 300, 600, 1000, 1600, 2500, 4000, 6500];
const admissionTimeoutMs = 20_000;
const readTimeoutMs = 15_000;
const frameTimeoutMs = 30_000;

// Abort the individual fetch, including any pending body read. The stream's
// parent signal cancels the entire sequence of reconnects when Ask closes.
function timedRead(parent?: AbortSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  parent?.addEventListener('abort', abort, { once: true });
  const started = Date.now();
  function timeout() {
    if (controller.signal.aborted) return;
    reportFailure(parent ? 'ask.streamTimeout' : 'ask.readTimeout', { elapsedMs: Date.now() - started });
    abort();
  }
  let timer = window.setTimeout(timeout, readTimeoutMs);
  return {
    controller,
    receivedFrame() {
      clearTimeout(timer);
      timer = window.setTimeout(timeout, frameTimeoutMs);
    },
    dispose() {
      clearTimeout(timer);
      parent?.removeEventListener('abort', abort);
      controller.abort();
    }
  };
}

interface AskCursor {
  threadId: string;
  turnId: string;
  index: number;
  retriedAdmission?: boolean;
}

function waitToReconnect(delay: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(done, delay);
    signal.addEventListener('abort', done, { once: true });
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    }
  });
}

function streamEvent(line: string): AskStreamEvent {
  const event = JSON.parse(line);
  const text = (value: unknown): value is string => typeof value === 'string';
  const summaries = event?.reasoning;
  switch (event?.type) {
    case 'thinking':
      return { type: 'thinking' };
    case 'reasoning':
      if (Number.isInteger(event.block) && event.block >= 0 && event.block < 128 && text(event.delta)) return event;
      break;
    case 'answer':
      if (text(event.delta)) return event;
      break;
    case 'finished':
      if (text(event.reply) && (summaries === undefined || Array.isArray(summaries) && summaries.every(text))
        && (event.notice === undefined || event.notice === 'warning' || event.notice === 'closed')
        && (event.qualityReview === undefined || event.qualityReview === true)) return event;
      break;
    case 'failed':
      if (text(event.message)) return event;
  }
  throw new Error('Invalid reply event');
}

async function readReply(response: Response, apply: (event: AskStreamEvent) => boolean): Promise<void> {
  if (!response.body?.getReader || !response.headers.get('content-type')?.startsWith('application/x-ndjson')) {
    throw new Error('Reply stream unavailable');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let tail = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      const lines = (tail + decoder.decode(value, { stream: true })).split('\n');
      tail = lines.pop() ?? '';
      for (const line of lines) if (line.trim() && !apply(streamEvent(line))) return;
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export class SubjectChat {
  thread = $state(new Conversation(''));
  summaries = $state<AskThreadSummary[]>([]);
  availability = $state<Availability>('idle');
  error = $state('');
  generationUnavailable = $state(false);
  writing = $state(false);
  switching = $state(false);
  loadingEarlier = $state(false);
  loadingHistory = $state(false);
  beforeTurn = $state<number | null>(null);
  beforeThread = $state<string | null>(null);
  private destroyed = false;
  private revision = 0;
  private reading?: AbortController;
  private readonly lifecycle = new AbortController();
  private sleeping = false;
  private channel?: BroadcastChannel;
  private following = false;
  private cursor?: AskCursor;
  private reader?: AbortController;
  private readonly prefix: string;
  private readonly headers: Record<string,string>;

  constructor(readonly account: string | null, readonly scope: string, readonly label: (request: TutorPracticeRequest) => string | undefined) {
    this.prefix = 'bio:ask:v1:' + encodeURIComponent(account ?? 'guest') + ':' + encodeURIComponent(scope);
    this.headers = { 'x-ask-account': account ?? 'guest' };
  }

  get busy() { return this.switching || this.writing || this.thread.turns.some((t) => t.status === 'pending'); }

  canRestoreDraft() {
    const { draft, id } = this.thread;
    return !draft || (!!id && browserValue('sessionStorage', this.prefix + ':selected') === id &&
      browserValue('localStorage', this.prefix + ':draft:' + id) === draft);
  }

  listen() {
    // A suspended iPad can retain a dead socket and freeze the request timer.
    // Resume only the reader. Admission and the server workflow are independent.
    const sleep = () => {
      this.sleeping = true;
      this.stopReading();
    };
    const wake = () => {
      if (document.hidden) return;
      this.sleeping = false;
      if (!this.following) return;
      this.stopReading();
      void this.connect();
    };
    const options = { signal: this.lifecycle.signal };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) sleep();
      else if (this.sleeping) wake();
    }, options);
    window.addEventListener('pagehide', sleep, options);
    window.addEventListener('pageshow', event => { if (event.persisted || this.sleeping) wake(); }, options);
    window.addEventListener('focus', () => { if (this.sleeping) wake(); }, options);
    window.addEventListener('online', wake, options);
    this.sleeping = document.hidden;
    if (this.account && typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(this.prefix);
      this.channel.onmessage = (e) => { if (e.data === this.thread.id && this.following && !this.reader) void this.refresh(); };
    }
  }

  pause() {
    this.following = false;
    this.stopReading();
  }

  dispose() {
    this.destroyed = true;
    this.pause();
    this.lifecycle.abort();
    this.channel?.close();
  }

  private stopReading() {
    this.reading?.abort();
    this.reading = undefined;
    if (this.availability === 'loading') this.availability = 'idle';
    this.abortReader();
  }

  private abortReader() {
    this.reader?.abort();
    this.reader = undefined;
  }

  private async view(params: Record<string,string> = {}, action?: 'new' | 'select', signal = AbortSignal.timeout(readTimeoutMs)): Promise<AskThreadView> {
    const query = new URLSearchParams({ scope: this.scope, ...params });
    const response = await fetch(resolve('/api/ask/threads') + (action ? '' : '?' + query), {
      method: action ? 'POST' : 'GET',
      signal,
      headers: action ? { ...this.headers, 'Content-Type':'application/json' } : this.headers,
      body: action ? JSON.stringify({ scope:this.scope, threadId:params.threadId, action }) : undefined
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new ApiError(body.message || 'Could not open the conversation.', response.status, body.code);
    }
    return response.json();
  }

  private outbox(threadId: string): Turn[] {
    try {
      const value = JSON.parse(browserValue('sessionStorage', this.prefix + ':outbox:' + threadId) || '[]');
      return Array.isArray(value) ? value.filter((t) => t && typeof t.id === 'string' && t.request && typeof t.request.action === 'string') : [];
    } catch { return []; }
  }

  private saveOutbox(threadId: string, rows: Turn[]) {
    browserValue('sessionStorage', this.prefix + ':outbox:' + threadId, rows.length ? JSON.stringify(rows) : '');
  }

  private postTurn(threadId: string, turn: Turn, signal?: AbortSignal) {
    const deadline = AbortSignal.timeout(admissionTimeoutMs);
    return fetch(resolve('/api/tutor'), {
      method: 'POST', headers: { ...this.headers, 'Content-Type': 'application/json' },
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      body: JSON.stringify({ ...turn.request, scope: this.scope, turnId: turn.id, threadId, caseLabel: turn.caseLabel })
    });
  }

  private localTurn(turn: AskStoredTurn): Turn {
    return { ...turn, error:turn.status === 'failed' ? 'Could not reply.' : '', contextLabel:this.label(turn.request) };
  }

  private accept(view: AskThreadView, replace = false) {
    let thread = this.thread;
    if (thread.id !== view.threadId) {
      this.abortReader();
      this.cursor = undefined;
      thread = new Conversation(view.threadId);
      thread.draft = browserValue('localStorage', this.prefix + ':draft:' + view.threadId);
      this.thread = thread;
      replace = true;
    }
    browserValue('sessionStorage', this.prefix + ':selected', view.threadId);
    thread.closed ||= view.closed === true;
    const previous = new Map(thread.turns.map((turn) => [turn.id, turn]));
    const active = this.cursor?.threadId === thread.id ? previous.get(this.cursor.turnId) : undefined;
    const received = view.turns.map((item) => {
      const shown = previous.get(item.id);
      if (item.status === 'pending' && shown && shown === active && shown.status === 'pending') {
        shown.unsaved = false;
        return shown;
      }
      const local = this.localTurn(item);
      if (item.status === 'failed' && shown?.status === 'failed') {
        // The completed failure record has no partial reply. Keep what this reader already received.
        local.reply = shown.reply || local.reply;
        local.reasoning = shown.reasoning ?? local.reasoning;
        local.error = shown.error || local.error;
      }
      return local;
    });
    const receivedIds = new Set(received.map((item) => item.id));
    // Preserve previously loaded pages. A local request can temporarily precede its Firestore write.
    const local = new Map(this.outbox(thread.id).map((turn) => [turn.id, turn]));
    // Storage can be unavailable. Keep unsent questions in memory across a refresh.
    for (const turn of thread.turns) if (turn.unsaved) local.set(turn.id, turn);
    const overlaps = thread.turns.some((t) => receivedIds.has(t.id));
    const earlier = replace || !overlaps ? [] : thread.turns.filter((t) => !receivedIds.has(t.id) && !local.has(t.id));
    const unsaved = thread.closed ? [] : [...local.values()].filter((t) => !receivedIds.has(t.id));
    for (const turn of unsaved) turn.unsaved = true;
    this.saveOutbox(thread.id, unsaved);
    thread.turns = [...earlier, ...received, ...unsaved.map((turn) => turn.id === active?.id ? active : turn)];
    if (replace || !earlier.length) this.beforeTurn = view.beforeTurn;
    this.summaries = view.threads;
    this.beforeThread = view.beforeThread;
    this.error = '';
    this.availability = 'ready';
    this.followPending();
  }

  private report(error: unknown) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 423 || error.code === 'account-changed')) {
      this.abortReader();
      this.cursor = undefined;
      this.availability = error.code === 'account-changed' ? 'account-changed' : error.status === 401 ? 'sign-in-required' : 'paper-active';
      this.thread = new Conversation('');
      this.summaries = [];
    } else {
      this.error = error instanceof ApiError ? error.message : 'Could not connect.';
      if (!this.thread.id) this.availability = 'error';
    }
  }

  async connect() {
    if (this.destroyed) return;
    this.following = true;
    if (this.sleeping || this.reading || this.writing || this.switching) return;
    if (this.thread.id && this.availability === 'ready' && !this.generationUnavailable) {
      const pending = this.thread.turns.find(turn => turn.status === 'pending');
      if (pending) {
        pending.interrupted = false;
        this.followPending();
      } else await this.refresh();
      return;
    }
    this.error = '';
    if (!this.thread.id) this.availability = 'loading';
    const revision = ++this.revision;
    const read = timedRead();
    this.reading = read.controller;
    const { signal } = read.controller;
    try {
      if (!this.account) { this.availability = 'sign-in-required'; return; }
      const statusRequest = fetch(resolve('/api/tutor'), { headers:this.headers, signal })
        .then(async (response) => {
          if (response.ok) return (await response.json() as TutorStatus).status;
          if (response.status === 423) return 'paper-active';
          if (response.status === 401) return 'sign-in-required';
          if (response.status === 409 && (await response.json()).code === 'account-changed') return 'account-changed';
          return 'unconfigured';
        }).catch(() => 'unconfigured');
      const selected = this.thread.id || browserValue('sessionStorage', this.prefix + ':selected');
      let view: AskThreadView;
      try { view = await this.view(selected ? { threadId:selected } : {}, undefined, signal); }
      catch (error) {
        if (!selected || !(error instanceof ApiError) || error.status !== 404) throw error;
        view = await this.view({}, undefined, signal);
      }
      const status = await statusRequest;
      if (!this.destroyed && this.reading === read.controller && revision === this.revision) {
        if (status === 'account-changed' || status === 'paper-active' || status === 'sign-in-required') {
          this.availability = status;
          this.thread = new Conversation('');
          this.summaries = [];
          return;
        }
        this.generationUnavailable = status !== 'ready';
        this.accept(view, true);
      }
    } catch (error) {
      if (!this.destroyed && this.reading === read.controller && revision === this.revision) this.report(error);
    } finally {
      read.dispose();
      if (this.reading === read.controller) this.reading = undefined;
    }
  }

  async refresh() {
    if (!this.thread.id || this.destroyed || this.sleeping || !this.following || this.reading ||
      this.switching || this.writing || this.loadingEarlier || this.loadingHistory) return;
    const read = timedRead();
    this.reading = read.controller;
    const revision = this.revision;
    try {
      const view = await this.view({ threadId:this.thread.id }, undefined, read.controller.signal);
      if (!this.destroyed && this.reading === read.controller && revision === this.revision) this.accept(view);
    } catch (error) {
      if (!this.destroyed && this.reading === read.controller && revision === this.revision) this.report(error);
    } finally {
      read.dispose();
      if (this.reading === read.controller) this.reading = undefined;
    }
  }

  async choose(action: 'new' | 'select', threadId = crypto.randomUUID() as string) {
    if (this.switching || this.destroyed || this.availability !== 'ready') return false;
    const revision = ++this.revision;
    this.switching = true;
    try {
      const view = await this.view({ threadId }, action);
      if (this.destroyed || revision !== this.revision) return false;
      this.accept(view, true);
      return true;
    } catch (error) { if (!this.destroyed && revision === this.revision) this.report(error); return false; }
    finally { this.switching = false; }
  }

  async earlier() {
    if (this.beforeTurn === null || this.loadingEarlier || this.switching) return;
    this.loadingEarlier = true;
    const revision = this.revision;
    try {
      const view = await this.view({ threadId:this.thread.id, beforeTurn:String(this.beforeTurn) });
      if (this.destroyed || revision !== this.revision) return;
      const ids = new Set(this.thread.turns.map((t) => t.id));
      this.thread.turns = [...view.turns.filter((t) => !ids.has(t.id)).map((t) => this.localTurn(t)), ...this.thread.turns];
      this.beforeTurn = view.beforeTurn;
      this.error = '';
    } catch (error) { if (!this.destroyed && revision === this.revision) this.report(error); }
    finally { this.loadingEarlier = false; }
  }

  async moreHistory() {
    if (!this.beforeThread || this.loadingHistory || this.switching) return;
    this.loadingHistory = true;
    const revision = this.revision;
    try {
      const view = await this.view({ threadId:this.thread.id, beforeThread:this.beforeThread });
      if (this.destroyed || revision !== this.revision) return;
      const ids = new Set(this.summaries.map((t) => t.id));
      this.summaries = [...this.summaries, ...view.threads.filter((t) => !ids.has(t.id))];
      this.beforeThread = view.beforeThread;
      this.error = '';
    } catch (error) { if (!this.destroyed && revision === this.revision) this.report(error); }
    finally { this.loadingHistory = false; }
  }

  draft(value: string) {
    this.thread.draft = value;
    if (this.thread.id) browserValue('localStorage', this.prefix + ':draft:' + this.thread.id, value);
  }

  send(request: TutorPracticeRequest, clearDraft: boolean, caseLabel?: string) {
    if (this.availability !== 'ready' || this.generationUnavailable || !this.thread.id || this.thread.closed || this.busy || this.destroyed) return;
    const turn: Turn = { id:crypto.randomUUID(), request, caseLabel, contextLabel:this.label(request), reply:'', status:'pending', error:'' };
    this.thread.turns.push(turn);
    noteStudyEvent('askTurn');
    if (clearDraft) this.draft('');
    void this.deliver(turn.id);
  }

  private async deliver(id: string) {
    const thread = this.thread;
    const turn = thread.turns.find((item) => item.id === id);
    if (!turn || thread.closed || this.availability !== 'ready' || this.writing || this.switching || this.destroyed) return;
    ++this.revision;
    this.writing = true;
    turn.status = 'pending';
    turn.phase = 'connecting';
    turn.interrupted = false;
    turn.error = '';
    turn.reply = '';
    turn.reasoning = undefined;
    this.error = '';
    if (this.cursor?.turnId === id) {
      this.abortReader();
      this.cursor = undefined;
    }
    this.saveOutbox(thread.id, [...this.outbox(thread.id).filter((t) => t.id !== id), turn]);
    let admitted = false;
    let closedElsewhere = false;
    try {
      const response = await this.postTurn(thread.id, turn);
      const body: TutorResponse | TutorError | TutorPending = await response.json();
      if (response.status === 202 && 'status' in body && body.status === 'pending') {
        admitted = true;
      } else if ('message' in body) {
        if (response.status === 409 && body.code === 'in-progress') return;
        if (response.status === 409 && body.code === 'conversation-closed') {
          admitted = true;
          closedElsewhere = true;
          thread.closed = true;
          thread.turns = thread.turns.filter((item) => item.id !== id);
          return;
        }
        turn.status = 'failed';
        turn.error = body.message;
        if (!this.destroyed && this.thread === thread) {
          if (body.code === 'account-changed') this.report(new ApiError(body.message, 409, body.code));
          if (body.access === 'sign-in-required') this.report(new ApiError(body.message, 401));
          if (response.status === 423) this.report(new ApiError(body.message, 423));
        }
        if (body.access === 'unconfigured') this.generationUnavailable = true;
      } else if (response.ok && 'text' in body) {
        admitted = true;
        turn.status = 'answered';
        turn.reply = body.text;
        turn.reasoning = body.reasoning;
        turn.notice = body.notice;
        turn.qualityReview = body.qualityReview;
        if (body.notice === 'closed') thread.closed = true;
      } else { throw new Error(); }
    } catch {
      // The POST may have reached the server before the connection closed.
      // Check the saved turn before offering a retry with the same ID.
      if (!this.destroyed) reportFailure('ask.send');
    } finally {
      turn.unsaved = !admitted;
      this.writing = false;
      const remaining = this.outbox(thread.id).filter((item) => item.id !== id);
      if (!admitted) remaining.push(turn);
      this.saveOutbox(thread.id, remaining);
      if (!this.destroyed) {
        this.channel?.postMessage(thread.id);
        if (closedElsewhere) void this.refresh();
        else this.followPending();
      }
    }
  }

  retry(id: string) {
    const turn = this.thread.turns.find((item) => item.id === id);
    if (!turn || this.thread.closed || this.availability !== 'ready' || this.writing || this.switching || this.destroyed) return;
    if (turn.status === 'pending' && turn.interrupted) {
      turn.interrupted = false;
      this.error = '';
      this.followPending();
    } else if (turn.status === 'failed' && !this.busy) {
      void this.deliver(id);
    }
  }

  private followPending() {
    const pending = this.thread.turns.find((turn) => turn.status === 'pending');
    if (!pending) {
      this.abortReader();
      this.cursor = undefined;
      return;
    }
    if (pending.interrupted || !this.following || this.sleeping || this.destroyed || this.writing || this.availability !== 'ready') return;
    if (this.cursor?.threadId !== this.thread.id || this.cursor.turnId !== pending.id) {
      this.abortReader();
      this.cursor = { threadId: this.thread.id, turnId: pending.id, index: 0 };
    }
    if (this.reader) return;
    const reader = new AbortController();
    this.reader = reader;
    void this.followReply(this.cursor, reader);
  }

  private async followReply(cursor: AskCursor, reader: AbortController) {
    const { signal } = reader;
    const current = () => !signal.aborted && this.thread.id === cursor.threadId
      ? this.thread.turns.find((turn) => turn.id === cursor.turnId && turn.status === 'pending') : undefined;
    let misses = 0;
    let absent = false;
    let settled = false;
    try {
      for (let attempt = 0; current() && attempt <= reconnectDelays.length; attempt++) {
        absent = false;
        const read = timedRead(signal);
        try {
          const query = new URLSearchParams({
            scope: this.scope, threadId: cursor.threadId, turnId: cursor.turnId, startIndex: String(cursor.index)
          });
          const response = await fetch(resolve('/api/tutor/stream') + '?' + query, {
            headers: { ...this.headers, Accept: 'application/x-ndjson' }, cache: 'no-store', signal: read.controller.signal
          });
          const pending = current();
          if (!pending) return;
          if (response.status === 404) absent = true;
          else if (response.status === 202) {
            // If the admission was interrupted before the workflow started, the
            // same saved turn can be re-admitted without creating a second turn.
            if (misses >= 4 && cursor.index === 0 && !cursor.retriedAdmission) {
              cursor.retriedAdmission = true;
              const admission = await this.postTurn(cursor.threadId, pending, read.controller.signal);
              void admission.body?.cancel().catch(() => {});
            }
          } else {
            if (!response.ok) {
              const body: TutorError = await response.json().catch(() => ({ message: 'Could not reconnect.' }));
              if (response.status === 401 || response.status === 423 || body.code === 'account-changed') {
                if (current()) this.report(new ApiError(body.message, response.status, body.code));
                return;
              }
              throw new Error(body.message);
            }
            await readReply(response, (event) => {
              const turn = current();
              if (!turn) return false;
              read.receivedFrame();
              turn.unsaved = false;
              cursor.index++;
              misses = 0;
              this.error = '';
              if (event.type === 'thinking') {
                if (!turn.phase || turn.phase === 'connecting') turn.phase = 'thinking';
              } else if (event.type === 'answer') {
                turn.reply += event.delta;
                if (event.delta.trim()) turn.phase = 'streaming';
              } else if (event.type === 'reasoning') {
                turn.reasoning ??= [];
                turn.reasoning[event.block] = (turn.reasoning[event.block] ?? '') + event.delta;
                if (turn.phase !== 'streaming' && event.delta.trim()) turn.phase = 'reasoning';
              } else {
                settled = true;
                if (event.type === 'finished') {
                  turn.status = 'answered';
                  turn.reply = event.reply;
                  turn.reasoning = event.reasoning ?? turn.reasoning;
                  turn.notice = event.notice;
                  turn.qualityReview = event.qualityReview;
                  if (event.notice === 'closed') this.thread.closed = true;
                  this.saveOutbox(cursor.threadId, this.outbox(cursor.threadId).filter((item) => item.id !== turn.id));
                } else {
                  turn.status = 'failed';
                  turn.error = (turn.reply.trim() || turn.reasoning?.some((block) => block.trim())) && event.message === 'Could not reply. Try again.'
                    ? 'Reply interrupted.' : event.message;
                }
                return false;
              }
              return true;
            });
          }
        } catch { /* Retry the stream from the last complete frame. */ }
        finally { read.dispose(); }
        if (!current() || attempt === reconnectDelays.length) break;
        await waitToReconnect(reconnectDelays[misses++], signal);
      }
      const turn = current();
      if (turn) {
        reportFailure('ask.interrupted');
        if (absent && cursor.index === 0) {
          turn.status = 'failed';
          turn.error = 'Send interrupted.';
          const outbox = this.outbox(cursor.threadId);
          const unsent = outbox.find((item) => item.id === turn.id);
          if (unsent) {
            unsent.status = turn.status;
            unsent.error = turn.error;
            this.saveOutbox(cursor.threadId, outbox);
          }
        } else turn.interrupted = true;
      }
    } finally {
      if (this.reader === reader) this.reader = undefined;
      if (settled && !signal.aborted && !this.destroyed) {
        this.channel?.postMessage(cursor.threadId);
        void this.refresh();
      }
    }
  }
}
