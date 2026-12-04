import { json } from '@sveltejs/kit';
import { isChatGptDictationSampleRate } from '@ljoukov/llm';
import { upgradeWebSocket } from '@vercel/functions';
import { LLM_AUTH_API_KEY, LLM_AUTH_URL } from '$app/env/private';
import {
  AskDictationError, checkDictationPaper, dictationIssue, readDictationAudio, relayAskDictation,
  reserveDictation, transcribeDictationClip
} from '#lib/server/ask-dictation.js';
import { dictationFrameBytes } from '#lib/tutor/dictation.js';
import type { RequestEvent, RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };

function authenticate({ locals, request, url }: RequestEvent) {
  if (!locals.user?.id) throw new AskDictationError(401, 'Your session has ended.');
  if (request.headers.get('origin') !== url.origin) throw new AskDictationError(403, 'Open BIO and try again.');
  if (!LLM_AUTH_URL || !LLM_AUTH_API_KEY) throw new AskDictationError(503, 'Dictation is unavailable right now.');
  const sampleRate = Number(url.searchParams.get('sampleRate'));
  if (!isChatGptDictationSampleRate(sampleRate)) throw new AskDictationError(400, 'Unsupported recording format.');
  return { account: locals.user.id, sampleRate };
}

function errorResponse(error: unknown) {
  const { message, status } = dictationIssue(error);
  return json({ message }, { status, headers });
}

export const GET: RequestHandler = async event => {
  try {
    const { account, sampleRate } = authenticate(event);
    if (event.request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
      return errorResponse(new AskDictationError(426, 'Expected a WebSocket connection.'));
    }
    // The Vercel runtime supplies the socket upgrade context to the SvelteKit function.
    return await upgradeWebSocket(socket => relayAskDictation(socket, account, sampleRate), { maxPayload: dictationFrameBytes });
  } catch (error) {
    return errorResponse(error);
  }
};

export const POST: RequestHandler = async event => {
  try {
    const { account, sampleRate } = authenticate(event);
    if (event.request.headers.get('content-type') !== 'application/octet-stream') {
      return errorResponse(new AskDictationError(415, 'Expected PCM audio.'));
    }
    const audio = await readDictationAudio(event.request, sampleRate);
    await reserveDictation(account);
    const signal = AbortSignal.any([event.request.signal, AbortSignal.timeout(45_000)]);
    const text = await transcribeDictationClip(audio, sampleRate, signal);
    await checkDictationPaper(account);
    return json({ text }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
};
