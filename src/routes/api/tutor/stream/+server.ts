import { paperActive as hasActivePaper } from '#lib/papers/sitting.js';
import { json } from '@sveltejs/kit';
import { getRun } from 'workflow/api';
import { z } from 'zod';
import { readAskStream } from '#lib/server/ask-store.js';
import { logAsk } from '#lib/server/ask-logging.js';
import { getFirestore, learnerDocument } from '#lib/server/firestore.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import type { AskStreamEvent, TutorError } from '#lib/tutor/protocol.js';
import type { RequestHandler } from './$types';

const querySchema = z.object({
	scope: z.string().regex(/^(?:general|(?:exercise|written)\/[a-z0-9-]{1,180})$/u),
	threadId: z.uuid(),
	turnId: z.uuid(),
	startIndex: z.string().regex(/^(?:0|[1-9][0-9]{0,6})$/u).transform(Number)
});
type StreamQuery = z.output<typeof querySchema>;

const privateHeaders = { 'cache-control': 'private, no-store, no-transform' };
const streamHeaders = { ...privateHeaders, 'content-type': 'application/x-ndjson; charset=utf-8', 'x-accel-buffering': 'no' };
const encoder = new TextEncoder();
const paperActive = 'Ask opens after you finish your paper.';
const retryReply = 'Could not reply. Try again.';

function problem(message: string, status: number, code?: TutorError['code']) {
	return json({ message, code } satisfies TutorError, { status, headers: privateHeaders });
}

function frame(event: AskStreamEvent) {
	return JSON.stringify(event) + '\n';
}

function terminal(state: Awaited<ReturnType<typeof readAskStream>>): AskStreamEvent | undefined {
	if (state?.kind === 'answered') return {
		type: 'finished', reply: state.reply, ...(state.reasoning && { reasoning: state.reasoning }),
		...(state.notice && { notice: state.notice }), ...(state.qualityReview && { qualityReview: state.qualityReview })
	};
	if (state?.kind === 'failed') return { type: 'failed', message: retryReply };
}

function observeReply(account: string, query: StreamQuery, runId: string, signal: AbortSignal) {
	const reader = getRun(runId).getReadable<AskStreamEvent>({ startIndex: query.startIndex }).getReader();
	const active = learnerDocument(getFirestore(), account).collection('paperStatus').doc('active');
	const checked = Promise.withResolvers<void>();
	let closed = false;
	let unsubscribe = () => {};
	let finish: (event?: AskStreamEvent) => void;
	const abort = () => finish();

	function release() {
		closed = true;
		checked.resolve();
		unsubscribe();
		signal.removeEventListener('abort', abort);
		// This cancels the HTTP reader only. The independent workflow keeps writing.
		void reader.cancel().catch(() => {});
	}

	return new ReadableStream<Uint8Array>({
		start(controller) {
			finish = (event) => {
				if (closed) return;
				release();
				if (event) controller.enqueue(encoder.encode(frame(event)));
				controller.close();
			};
			if (signal.aborted) {
				finish();
				return;
			}
			signal.addEventListener('abort', abort, { once: true });
			// One initial read, then changes only. No reply data leaves before the first snapshot.
			unsubscribe = active.onSnapshot((snapshot) => {
				if (hasActivePaper(snapshot.data())) {
					finish({ type: 'failed', message: paperActive });
				} else {
					checked.resolve();
				}
			}, (error) => {
				logAsk({ turnId: query.turnId, runId, stage: 'paper-status', outcome: 'failed' }, error);
				finish();
			});
		},
		async pull(controller) {
			await checked.promise;
			if (closed) return;
			try {
				const { value, done } = await reader.read();
				if (closed) return;
				if (!done) {
					if (value.type === 'finished' || value.type === 'failed') finish(value);
					else controller.enqueue(encoder.encode(frame(value)));
					return;
				}
			} catch (error) {
				// The Workflow stream can expire once its canonical reply is saved.
				if (!closed) logAsk({ turnId: query.turnId, runId, stage: 'stream-read', outcome: 'recovered' }, error);
			}
			if (closed) return;
			const state = await readAskStream(account, query.scope, query.threadId, query.turnId).catch(() => null);
			finish(terminal(state));
		},
		cancel() {
			if (!closed) release();
		}
	});
}

export const GET: RequestHandler = async (event) => {
	const account = event.locals.user?.id;
	if (!account) return problem('Your session has ended.', 401);
	if (event.request.headers.get('x-ask-account') !== account) {
		return problem('Your account changed. Refresh this page.', 409, 'account-changed');
	}
	const params = event.url.searchParams;
	const parsed = querySchema.safeParse({
		scope: params.get('scope'),
		threadId: params.get('threadId'),
		turnId: params.get('turnId'),
		startIndex: params.get('startIndex') ?? '0'
	});
	if (!parsed.success) return problem('Unknown conversation.', 400);
	const query = parsed.data;
	try {
		if (await activePaperSitting(account)) return problem(paperActive, 423, 'paper-active');
		const state = await readAskStream(account, query.scope, query.threadId, query.turnId);
		if (!state) return problem('Message not found.', 404);
		if (state.kind === 'pending') {
			if (!state.runId) return json({ status: 'pending' }, { status: 202, headers: privateHeaders });
			return new Response(observeReply(account, query, state.runId, event.request.signal), { headers: streamHeaders });
		}
		const eventFrame = terminal(state);
		return new Response(eventFrame && frame(eventFrame), { headers: streamHeaders });
	} catch (error) {
		logAsk({ turnId: query.turnId, stage: 'stream-open', outcome: 'failed' }, error);
		return problem('Could not connect. Try again.', 503);
	}
};
