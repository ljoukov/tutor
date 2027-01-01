import { resolve } from '$app/paths';
import { noteSavedWork } from '#lib/release.js';
import {
  pythonDraftAccountHeader, pythonDraftCodeLimit,
  type PythonDraft, type PythonDraftHistory, type PythonDraftResponse, type PythonDraftScope, type PythonDraftWrite
} from './draft.js';

const saveInterval = 20_000;
const encoder = new TextEncoder();

export type EditorDraft = Pick<PythonDraft, 'code' | 'history'>;
export type DraftSyncStatus = 'idle' | 'device' | 'saving' | 'saved' | 'unavailable' | 'too-large' | 'conflict';

type LocalDraft = EditorDraft & { base: string | null; pending: string | null; sent: string[]; assisted: boolean };
type DraftCallbacks = { restore: (draft: EditorDraft) => void; status: (status: DraftSyncStatus) => void; assisted: () => void };

export class PythonDraftClient {
  private saved: LocalDraft;
  private captureHistory: (() => PythonDraftHistory | null) | undefined;
  private remote: PythonDraftResponse | null = null;
  private checking = false;
  private known = false;
  private disposed = false;
  private accountChanged = false;
  private interval: number | undefined;
  private cacheTimer: number | undefined;

  constructor(
    private readonly key: string,
    private readonly scope: PythonDraftScope,
    private readonly account: string | null,
    private readonly callbacks: DraftCallbacks
  ) {
    this.saved = { code: '', history: null, base: null, pending: null, sent: [], assisted: false };
    try {
      const code = localStorage.getItem(key);
      let cached: Partial<LocalDraft> | null = null;
      try { cached = JSON.parse(localStorage.getItem(key + ':sync') ?? 'null'); } catch { /* The existing plain-code draft can still be recovered. */ }
      if (cached && typeof cached.code === 'string' && (cached.code === code || code === null)) {
        this.saved = {
          code: cached.code, history: cached.history ?? null, base: cached.base ?? null,
          pending: cached.pending ?? null, sent: Array.isArray(cached.sent) ? cached.sent : [], assisted: cached.assisted === true
        };
      } else if (code !== null) {
        this.saved.code = code;
        if (account) this.saved.pending = crypto.randomUUID();
      }
    } catch { /* Keep the workspace usable where browser storage is disabled. */ }
    if (this.saved.assisted) callbacks.assisted();
    callbacks.restore(this.saved);
    if (account) {
      callbacks.status(this.saved.pending ? 'device' : 'idle');
      void this.checkCloud();
      this.interval = window.setInterval(this.sync, saveInterval);
      window.addEventListener('online', this.sync);
      window.addEventListener('focus', this.checkCloud);
    }
    window.addEventListener('pagehide', this.flush);
    document.addEventListener('visibilitychange', this.flushWhenHidden);
  }

  edit(code: string, captureHistory: () => PythonDraftHistory | null) {
    this.saved.code = code;
    this.captureHistory = captureHistory;
    if (this.account) {
      this.saved.pending = crypto.randomUUID();
      this.callbacks.status(this.remote ? 'conflict' : this.accountChanged ? 'unavailable' : 'device');
    }
    this.cacheCode();
    window.clearTimeout(this.cacheTimer);
    this.cacheTimer = window.setTimeout(() => this.cache(), 250);
  }

  noteAssistance() {
    if (this.saved.assisted) return;
    this.saved.assisted = true;
    if (this.account) this.saved.pending = crypto.randomUUID();
    this.cache();
  }

  saveForReload(code: string) {
    if (this.saved.code !== code || this.accountChanged || this.remote) return false;
    if (!this.saved.pending && !this.captureHistory && !code && !this.saved.base) return true;
    // edit() saves the plain text immediately. If another tab replaced it or
    // the write failed, don't overwrite that tab or discard this editor.
    if (localStorage.getItem(this.key) !== code) return false;
    this.cache();
    const stored = JSON.parse(localStorage.getItem(this.key + ':sync') ?? 'null') as LocalDraft | null;
    return stored?.code === code && stored.pending === this.saved.pending && stored.base === this.saved.base
      && stored.assisted === this.saved.assisted;
  }

  choose(useCloud: boolean) {
    if (!this.remote) return;
    const { draft, assisted } = this.remote;
    this.remote = null;
    if (useCloud) {
      this.adopt(draft, assisted);
    } else {
      this.saved.base = draft?.revision ?? null;
      this.saved.sent = [];
      this.cache();
      void this.push();
    }
  }

  dispose() {
    this.flush();
    this.disposed = true;
    window.clearInterval(this.interval);
    window.clearTimeout(this.cacheTimer);
    window.removeEventListener('online', this.sync);
    window.removeEventListener('focus', this.checkCloud);
    window.removeEventListener('pagehide', this.flush);
    document.removeEventListener('visibilitychange', this.flushWhenHidden);
  }

  private cacheCode() {
    try { localStorage.setItem(this.key, this.saved.code); } catch { /* Preserve the in-memory draft. */ }
  }

  private cache() {
    if (this.captureHistory) {
      this.saved.history = this.captureHistory();
      this.captureHistory = undefined;
    }
    try { localStorage.setItem(this.key + ':sync', JSON.stringify(this.saved)); } catch {
      try { localStorage.setItem(this.key + ':sync', JSON.stringify({ ...this.saved, history: null })); } catch { /* The plain-code backup is still useful. */ }
    }
  }

  private adopt(draft: PythonDraft | null, cloudAssisted: boolean) {
    const pending = this.saved.pending && this.saved.assisted && !cloudAssisted ? crypto.randomUUID() : null;
    this.captureHistory = undefined;
    this.saved = {
      code: draft?.code ?? '', history: draft?.history ?? null, base: draft?.revision ?? null,
      pending, sent: [], assisted: this.saved.assisted
    };
    this.callbacks.restore(this.saved);
    this.callbacks.status(pending ? 'device' : draft ? 'saved' : 'idle');
    this.cacheCode();
    this.cache();
  }

  private received(response: PythonDraftResponse) {
    this.known = true;
    if (response.assisted) {
      this.saved.assisted = true;
      this.callbacks.assisted();
    }
    const { draft } = response;
    const revision = draft?.revision ?? null;
    // Typing can advance the pending revision while the last save is in flight.
    if (revision && this.saved.sent.includes(revision)) noteSavedWork('draft');
    if (!this.saved.pending) {
      if (revision !== this.saved.base) this.adopt(draft, response.assisted);
      else this.callbacks.status(draft ? 'saved' : 'idle');
      return;
    }
    if (revision === this.saved.pending) {
      this.saved.pending = null;
      this.saved.base = revision;
      this.saved.sent = [];
      this.remote = null;
      this.cache();
      this.callbacks.status('saved');
      return;
    }
    if (revision !== this.saved.base && draft?.code === this.saved.code && !this.saved.history && !this.captureHistory) {
      this.remote = null;
      this.adopt(draft, response.assisted);
      return;
    }
    if (revision && this.saved.sent.includes(revision)) {
      this.saved.base = revision;
      this.saved.sent = [];
      this.cache();
    }
    this.remote = revision === this.saved.base ? null : response;
    this.callbacks.status(this.remote ? 'conflict' : 'device');
  }

  private async exchange(request: () => Promise<Response>) {
    if (this.checking || this.disposed || this.accountChanged) return;
    this.checking = true;
    try {
      const response = await request();
      if (response.status !== 409 && !response.ok) throw new Error('Draft unavailable');
      const body = await response.json() as PythonDraftResponse | { error: string };
      if (this.disposed) return;
      if ('error' in body && body.error === 'account_changed') {
        this.accountChanged = true;
        this.callbacks.status('unavailable');
      } else if ('draft' in body) this.received(body);
    } catch {
      if (!this.disposed) this.callbacks.status(this.remote ? 'conflict' : 'unavailable');
    } finally { this.checking = false; }
  }

  private checkCloud = () => {
    const account = this.account;
    if (!account || document.visibilityState === 'hidden') return;
    const query = new URLSearchParams({ questionId: this.scope.questionId });
    if (this.scope.assessment) query.set('assessment', this.scope.assessment);
    return this.exchange(() => fetch(resolve('/api/python/draft') + '?' + query, {
      headers: { [pythonDraftAccountHeader]: account }, signal: AbortSignal.timeout(15_000)
    }));
  };

  private async push(leaving = false) {
    const account = this.account;
    const revision = this.saved.pending;
    if (!account || !revision || !this.known || this.remote || this.checking || this.disposed || this.accountChanged) return;
    if (encoder.encode(this.saved.code).length > pythonDraftCodeLimit) {
      this.callbacks.status('too-large');
      return;
    }
    this.saved.sent = [...new Set([...this.saved.sent, revision])].slice(-3);
    this.cache();
    const draft: PythonDraftWrite = {
      ...this.scope, code: this.saved.code, history: this.saved.history, baseRevision: this.saved.base, revision,
      assisted: this.saved.assisted
    };
    const body = JSON.stringify(draft);
    // Browsers cap in-flight keepalive request bodies at 64 KiB. Prefer a normal save for larger drafts.
    const keepalive = leaving && encoder.encode(body).length < 60 * 1024;
    if (!leaving) this.callbacks.status('saving');
    return this.exchange(() => fetch(resolve('/api/python/draft'), {
      method: 'PUT', body, keepalive, headers: { 'content-type': 'application/json', [pythonDraftAccountHeader]: account },
      ...(!leaving && { signal: AbortSignal.timeout(15_000) })
    }));
  }

  private sync = () => {
    if (!this.known) void this.checkCloud();
    else void this.push();
  };

  private flush = () => {
    if (!this.saved.pending && !this.captureHistory) return;
    this.cache();
    void this.push(true);
  };

  private flushWhenHidden = () => {
    if (document.visibilityState === 'hidden') this.flush();
  };
}
