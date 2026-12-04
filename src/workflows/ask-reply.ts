import { getWorkflowMetadata, getWritable } from 'workflow';
import {
	attachAskRun, completeAskTurn, failAskTurn, readAskClaim
} from '../lib/server/ask-store.js';
import { activePaperSitting } from '../lib/server/paper-sittings.js';
import { coach } from '../lib/server/tutor.js';
import type { AskStreamEvent } from '../lib/tutor/protocol.js';

type ReplyDelta = Extract<AskStreamEvent, { type: 'answer' | 'reasoning' }>;

async function generateAskReply(account: string, scope: string, threadId: string, turnId: string, lease: string) {
	'use step';
	const writer = getWritable<AskStreamEvent>().getWriter();
	let buffered: ReplyDelta | undefined;
	let lastWrite = 0;

	async function flush() {
		if (!buffered) return;
		const event = buffered;
		buffered = undefined;
		await writer.write(event);
		lastWrite = Date.now();
	}

	async function publish(event: ReplyDelta) {
		if (buffered?.type === 'answer' && event.type === 'answer'
			|| buffered?.type === 'reasoning' && event.type === 'reasoning' && buffered.block === event.block) {
			buffered.delta += event.delta;
		} else {
			await flush();
			buffered = { ...event };
		}
		if (Date.now() - lastWrite >= 45 || buffered.delta.length >= 280) await flush();
	}

	try {
		const { workflowRunId } = getWorkflowMetadata();
		if (!await attachAskRun(account, scope, threadId, turnId, lease, workflowRunId)) return;
		const request = await readAskClaim(account, scope, threadId, turnId, lease);
		if (!request) return;
		if (await activePaperSitting(account)) throw new Error('paper-active');

		const reply = await coach(request, AbortSignal.timeout(95_000), publish);
		if (!reply) throw new Error('empty-reply');
		if (await activePaperSitting(account)) throw new Error('paper-active');
		await flush();
		if (!await completeAskTurn(account, scope, threadId, turnId, lease, reply.text, reply.reasoning)) return;

		await writer.write({ type: 'finished', reply: reply.text, ...(reply.reasoning && { reasoning: reply.reasoning }) });
	} catch (error) {
		await failAskTurn(account, scope, threadId, turnId, lease).catch(() => {});
		const message = error instanceof Error && error.message === 'paper-active'
			? 'Ask opens after you finish your paper.' : 'Could not reply. Try again.';
		console.warn('Ask generation stopped.', error instanceof Error ? error.name : 'Error');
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
}
