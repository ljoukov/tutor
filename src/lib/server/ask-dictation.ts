import { paperActive as hasActivePaper } from '#lib/papers/sitting.js';
import { startChatGptDictation } from '@ljoukov/llm';
import { dictationFrameBytes, dictationMaxBytes, dictationMaxText, type DictationUpdate } from '#lib/tutor/dictation.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { activePaperSitting } from './paper-sittings.js';

export class AskDictationError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

const unavailable = 'Dictation is unavailable right now. Try typing your question.';
const paperActive = 'Ask opens after you finish your paper.';
const rateWindowMs = 60_000;
const sessionsPerMinute = 8;

export async function reserveDictation(account: string) {
  const db = getFirestore();
  const learner = learnerDocument(db, account);
  const reservation = learner.collection('askDictation').doc('usage');
  const paper = learner.collection('paperStatus').doc('active');
  await db.runTransaction(async (tx) => {
    const [usage, lock] = await tx.getAll(reservation, paper);
    const now = Date.now();
    if (hasActivePaper(lock.data(), now)) throw new AskDictationError(423, paperActive);
    const attempts: number[] = usage.get('attempts') ?? [];
    const recent = attempts.filter(time => time > now - rateWindowMs);
    if (recent.length >= sessionsPerMinute) throw new AskDictationError(429, 'Wait a minute before dictating again.');
    tx.set(reservation, { attempts: [...recent, now] });
  });
}

export async function checkDictationPaper(account: string) {
  if (await activePaperSitting(account)) throw new AskDictationError(423, paperActive);
}

export function dictationIssue(error: unknown) {
  return error instanceof AskDictationError ? error : new AskDictationError(503, unavailable);
}

// Audio stays in request memory. Check the actual bytes even if the caller omits Content-Length.
export async function readDictationAudio(request: Request, sampleRate: number) {
  const maxBytes = dictationMaxBytes(sampleRate);
  if (Number(request.headers.get('content-length')) > maxBytes) {
    throw new AskDictationError(413, 'Recordings can be up to 30 seconds.');
  }
  if (!request.body) throw new AskDictationError(400, 'No audio was recorded.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) throw new AskDictationError(413, 'Recordings can be up to 30 seconds.');
      chunks.push(value);
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (!total || total % 2) throw new AskDictationError(400, 'Invalid audio recording.');
  return Buffer.concat(chunks, total);
}

export async function transcribeDictationClip(
  audio: Uint8Array, sampleRate: number, signal: AbortSignal, start = startChatGptDictation
) {
  const session = await start({ sampleRate, signal });
  try {
    await session.ready;
    for (let cursor = 0; cursor < audio.byteLength; cursor += dictationFrameBytes) {
      signal.throwIfAborted();
      session.appendAudio(audio.subarray(cursor, cursor + dictationFrameBytes));
      // Let the upstream socket drain between groups of frames.
      if ((cursor / dictationFrameBytes + 1) % 8 === 0) {
        await new Promise<void>(resolve => setTimeout(resolve, 20));
      }
    }
    session.finish();
    return (await session.result).text.trim().slice(0, dictationMaxText);
  } finally {
    session.close();
  }
}

// Only the socket operations used by the relay are needed from the Vercel upgrade.
interface DictationSocket {
  readonly readyState: number;
  on(event: 'message', handler: (data: unknown, isBinary: boolean) => void): unknown;
  on(event: 'close' | 'error', handler: () => void): unknown;
  send(message: string): void;
  close(code?: number): void;
}

export async function relayAskDictation(
  socket: DictationSocket, account: string, sampleRate: number,
  start = startChatGptDictation, reserve = reserveDictation, checkPaper = checkDictationPaper
) {
  const abort = new AbortController();
  const timeout = setTimeout(() => {
    send({ type: 'error', message: 'Dictation timed out. Try again.' });
    stop(1011);
  }, 75_000);
  let session: Awaited<ReturnType<typeof start>> | undefined;
  let phase: 'connecting' | 'recording' | 'finishing' = 'connecting';
  let bytes = 0;

  function send(event: DictationUpdate) {
    if (socket.readyState === 1) socket.send(JSON.stringify(event));
  }

  function stop(code = 1000) {
    abort.abort();
    if (socket.readyState === 1) socket.close(code);
  }

  socket.on('close', stop);
  socket.on('error', () => stop(1011));
  socket.on('message', (data, binary) => {
    if (abort.signal.aborted) return;
    if (phase === 'recording' && session && Buffer.isBuffer(data)) {
      try {
        if (binary && data.length && data.length % 2 === 0) {
          bytes += data.length;
          if (bytes > dictationMaxBytes(sampleRate)) throw new AskDictationError(413, 'Recordings can be up to 30 seconds.');
          session.appendAudio(data);
          return;
        }
        if (!binary && data.toString() === 'finish') {
          if (!bytes) throw new AskDictationError(400, 'No audio was recorded.');
          phase = 'finishing';
          session.finish();
          return;
        }
      } catch (error) {
        send({ type: 'error', message: dictationIssue(error).message });
        stop(1011);
        return;
      }
    }
    send({ type: 'error', message: 'Invalid dictation message.' });
    stop(1008);
  });

  try {
    await reserve(account);
    abort.signal.throwIfAborted();
    session = await start({
      sampleRate, signal: abort.signal,
      onTranscript: text => send({ type: 'transcript', text: text.slice(0, dictationMaxText) })
    });
    await session.ready;
    abort.signal.throwIfAborted();
    phase = 'recording';
    send({ type: 'ready' });
    const { text } = await session.result;
    await checkPaper(account);
    send({ type: 'done', text: text.trim().slice(0, dictationMaxText) });
    stop();
  } catch (error) {
    if (!abort.signal.aborted) {
      send({ type: 'error', message: dictationIssue(error).message });
      stop(1011);
    }
  } finally {
    clearTimeout(timeout);
    session?.close();
  }
}
