import { json, type RequestEvent } from '@sveltejs/kit';
import { readJson } from '#lib/server/json-body.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { AskStoreError, changeThread, readThreadView } from '#lib/server/ask-store.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import type { AskScope } from '#lib/tutor/threads.js';
import type { RequestHandler } from './$types';

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const headers = { 'cache-control': 'private, no-store' };

function isScope(value: unknown): value is AskScope {
	if (value === 'general') return true;
	if (typeof value !== 'string' || value.length > 190) return false;
	if (value.startsWith('exercise/')) return Boolean(findQuestion(value.slice(9)));
	return value.startsWith('written/') && Boolean(findWrittenSubject(value.slice(8)));
}

function problem(message: string, status: number, code?: string) {
	return json({ message, code }, { status, headers });
}

async function account(event: RequestEvent) {
	const id = event.locals.user?.id;
	if (!id) return problem('Sign in to see your conversations.', 401);
	const expected = event.request.headers.get('x-ask-account');
	if ((event.request.method !== 'GET' || expected !== null) && expected !== id) {
		return problem('Your account changed. Refresh this page.', 409, 'account-changed');
	}
	if (!isFirestoreConfigured()) return problem('Conversations are unavailable right now.', 503);
	try {
		if (await activePaperSitting(id)) return problem('Ask opens after you finish your paper.', 423);
	} catch (error) { return storageError(error); }
	return id;
}

function storageError(error: unknown) {
	if (error instanceof AskStoreError) return problem(error.message, error.status);
	const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
	console.error('Ask conversation storage failed.', typeof code === 'number' ? code : 'unavailable');
	return problem('Could not load your conversations. Try again.', 503);
}

export const GET: RequestHandler = async (event) => {
	const id = await account(event);
	if (typeof id !== 'string') return id;
	const query = event.url.searchParams;
	const scope = query.get('scope');
	const threadId = query.get('threadId') ?? undefined;
	const beforeThread = query.get('beforeThread') ?? undefined;
	const beforeTurn = query.has('beforeTurn') ? Number(query.get('beforeTurn')) : undefined;
	if (!isScope(scope) || (threadId !== undefined && !uuid.test(threadId)) || (beforeThread !== undefined && !uuid.test(beforeThread))
		|| (beforeTurn !== undefined && (!Number.isSafeInteger(beforeTurn) || beforeTurn < 1))) {
		return problem('Unknown conversation.', 400);
	}
	try {
		return json(await readThreadView(id, scope, { threadId, beforeThread, beforeTurn }), { headers });
	} catch (error) {
		return storageError(error);
	}
};

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) return problem('Open BIO and try again.', 403);
	const id = await account(event);
	if (typeof id !== 'string') return id;
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return problem('Expected JSON.', 415);
	if (Number(request.headers.get('content-length')) > 1024) return problem('Request too large.', 413);
	const body = await readJson(request, 1024);
	if (!body || typeof body !== 'object' || !('scope' in body) || !isScope(body.scope)
		|| !('action' in body) || (body.action !== 'new' && body.action !== 'select')
		|| !('threadId' in body) || typeof body.threadId !== 'string' || !uuid.test(body.threadId)) {
		return problem('Unknown conversation.', 400);
	}
	try {
		return json(await changeThread(id, body.scope, body.action, body.threadId), { headers });
	} catch (error) {
		return storageError(error);
	}
};
