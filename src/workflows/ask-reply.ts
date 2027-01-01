import { getWorkflowMetadata, getWritable } from 'workflow';
import {
	attachAskRun, completeAskTurn, failAskTurn, readAskClaim
} from '../lib/server/ask-store.js';
import { activePaperSitting } from '../lib/server/paper-sittings.js';
import { askCoachingContext } from '../lib/server/recommendation-store.js';
import { coach } from '../lib/server/tutor.js';
import { askSpeed, askUsage, logAsk } from '../lib/server/ask-logging.js';
import { captureFeedback } from './feedback.js';
import type { AskStreamEvent } from '../lib/tutor/protocol.js';

type ReplyDelta = Extract<AskStreamEvent, { type: 'answer' | 'reasoning' }>;
type Progress = ReplyDelta | Extract<AskStreamEvent, { type: 'thinking' }>;

function sameBlock(previous: ReplyDelta | undefined, event: ReplyDelta) {
	if (event.type === 'answer') return previous?.type === 'answer';
	return previous?.type === 'reasoning' && previous.block === event.block;
}

async function generateAskReply(account: string, scope: string, threadId: string, turnId: string, lease: string) {
	'use step';
	const writer = getWritable<AskStreamEvent>().getWriter();
	let buffered: ReplyDelta | undefined;
	let previous: ReplyDelta | undefined;
	let writing: Promise<void> | undefined;
	let flushTimer: ReturnType<typeof setTimeout> | undefined;
	let firstAnswerMs: number | undefined;
	let speed: ReturnType<typeof askSpeed> | undefined;
	let toolCalls = 0;
	let toolFailures = 0;
	const usage = askUsage();
	const started = Date.now();
	let runId: string | undefined;
	let stage: 'claim' | 'paper-status' | 'model' | 'save-reply' | 'publish-reply' = 'claim';
	const trace = () => ({ turnId, runId, elapsedMs: Date.now() - started, toolCalls, toolFailures });
	// Only terminal events carry usage. A format repair can also emit diagnostic events.
	const summary = () => ({ ...trace(), stage, ...speed, firstAnswerMs, tokens: usage.tokens });

	function flush() {
		clearTimeout(flushTimer);
		flushTimer = undefined;
		if (buffered) {
			writing = writer.write(buffered);
			buffered = undefined;
			// A timer can flush before generation yields another delta to await the write.
			void writing.catch(() => {});
		}
		return writing;
	}

	async function publish(event: Progress) {
		if (event.type === 'thinking') {
			await writer.write(event);
			return;
		}
		if (event.type === 'answer') firstAnswerMs ??= Date.now() - started;
		if (buffered && sameBlock(buffered, event)) {
			buffered.delta += event.delta;
		} else {
			await flush();
			buffered = { ...event };
		}
		if (!sameBlock(previous, event) || buffered.delta.length >= 280) await flush();
		else flushTimer ??= setTimeout(flush, 45);
		previous = event;
	}

	try {
		const { workflowRunId } = getWorkflowMetadata();
		runId = workflowRunId;
		if (!await attachAskRun(account, scope, threadId, turnId, lease, workflowRunId)) return;
		const claim = await readAskClaim(account, scope, threadId, turnId, lease);
		if (!claim) return;
		const { request, previousWork, problemSnapshot, caseLabel, warned } = claim;
		stage = 'paper-status';
		if (await activePaperSitting(account)) throw new Error('paper-active');

		const problemId = request.questionId ?? request.writtenId;
		const coaching = problemId ? await askCoachingContext(account, problemId).catch(() => undefined) : undefined;
		stage = 'model';
		const reply = await coach(request, AbortSignal.timeout(95_000), publish, {
			account, coaching, previousWork, problemSnapshot, caseLabel, warned,
			onUsage: usage.add,
			onTool(_name, succeeded) {
				toolCalls++;
				if (!succeeded) toolFailures++;
			},
			observe(stage, error) {
				logAsk({ ...trace(), stage, outcome: stage === 'concept-reference' ? 'failed' : 'recovered' }, error);
			}
		});
		if (!reply) throw new Error('empty-reply');
		speed = askSpeed(reply);
		stage = 'paper-status';
		if (await activePaperSitting(account)) throw new Error('paper-active');
		stage = 'publish-reply';
		await flush();
		stage = 'save-reply';
		if (!await completeAskTurn(account, scope, threadId, turnId, lease, reply.text, reply.reasoning, reply.notice, reply.qualityReview)) {
			logAsk({ ...summary(), outcome: 'superseded', model: reply.model });
			return;
		}

		stage = 'publish-reply';
		if (firstAnswerMs === undefined && !reply.notice) {
			firstAnswerMs = Date.now() - started;
			await writer.write({ type: 'answer', delta: reply.text });
		}
		await writer.write({ type: 'finished', reply: reply.text, ...(reply.reasoning && { reasoning: reply.reasoning }),
			...(reply.notice && { notice: reply.notice }), ...(reply.qualityReview && { qualityReview: reply.qualityReview }) });
		logAsk({ ...summary(), outcome: reply.source === 'fallback' ? 'fallback' : 'answered', model: reply.model });
	} catch (error) {
		await flush()?.catch(() => {});
		await failAskTurn(account, scope, threadId, turnId, lease).catch(() => {});
		const message = error instanceof Error && error.message === 'paper-active'
			? 'Ask opens after you finish your paper.' : 'Could not reply. Try again.';
		logAsk({ ...summary(), outcome: 'failed' }, error);
		await writer.write({ type: 'failed', message }).catch(() => {});
	} finally {
		try { await writer.close(); }
		catch { /* A reconnect can still retrieve the canonical saved turn. */ }
		finally { writer.releaseLock(); }
	}
}

// The turn ID and lease fence explicit retries without replaying already-published deltas.
generateAskReply.maxRetries = 0;

export async function runAskReply(account: string, scope: string, threadId: string, turnId: string, lease: string) {
	'use workflow';
	await generateAskReply(account, scope, threadId, turnId, lease);
	await captureFeedback(account);
}
