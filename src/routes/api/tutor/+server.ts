import { json } from '@sveltejs/kit';
import { start } from 'workflow/api';
import { HookConflictError, WorkflowStartError } from 'workflow/errors';
import { z } from 'zod';
import { submissionSnapshotLimit } from '#lib/activity/work-snapshot.js';
import { tutorConfigured } from '#lib/server/tutor.js';
import { logAsk } from '#lib/server/ask-logging.js';
import { AskStoreError, askLeaseDuration, attachAskRun, beginAskTurn, failAskTurn } from '#lib/server/ask-store.js';
import { readJson } from '#lib/server/json-body.js';
import { problemSnapshotPattern } from '#lib/server/problem-snapshots.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { askCodeLimit, qualityAskPrompt, reviewContextLimit, sitePages } from '#lib/tutor/protocol.js';
import type { TutorAccessProblem, TutorError, TutorResponse, TutorStatus } from '#lib/tutor/protocol.js';
import { runAskReply } from '../../../workflows/ask-reply.js';
import type { RequestHandler } from './$types';

// A review question can include the complete stored submission, with JSON escaping.
const maxBodyBytes = 64 * 1024 + submissionSnapshotLimit * 6;
const count = z.number().int().min(0).max(10_000);
const requestSchema = z.object({
	action: z.enum(['hint', 'ask', 'quality']),
	questionId: z.string().trim().min(1).max(180).optional(),
	writtenId: z.string().trim().min(1).max(180).optional(),
	writtenAnswer: z.string().max(6000).optional(),
	scope: z.string().max(200).optional(),
	threadId: z.uuid().optional(),
	turnId: z.uuid().optional(),
	caseLabel: z.string().trim().min(1).max(120).optional(),
	problemSnapshot: z.string().regex(problemSnapshotPattern).optional(),
	page: z.enum(sitePages).optional(),
	topic: z.string().trim().max(100).optional(),
	technique: z.string().regex(/^[1-3]\.\d{2}[a-z]$/).optional(),
	year: z.number().int().min(2007).max(2100).optional(),
	utcOffsetMinutes: z.number().int().min(-840).max(840).optional(),
	activity: z.object({ todaySolved: count, dailyStreak: count, weeklyStreak: count, points: count, bonusPoints: count }).optional(),
	solved: z.array(z.string().min(1).max(180)).max(200).optional(),
	nextQuestionId: z.string().min(1).max(180).optional(),
	text: z.string().trim().max(2000).optional(),
	code: z.string().max(submissionSnapshotLimit).optional(),
	runOutput: z.string().max(5000).optional(),
	reviewContext: z.string().max(reviewContextLimit).refine((text) => Boolean(text.trim())).optional(),
	previousHint: z.string().max(500).optional(),
	history: z.array(z.object({
		role: z.enum(['user', 'assistant']),
		text: z.string().trim().min(1).max(2000)
	})).max(8).optional()
}).refine((value) => [value.questionId, value.writtenId, value.page].filter(Boolean).length === 1)
	.refine((value) => value.action === 'hint' ? Boolean(value.questionId || value.writtenId) : Boolean(value.text))
	.refine((value) => value.action !== 'quality' || Boolean(value.questionId && value.code?.trim() && !value.caseLabel && value.text === qualityAskPrompt))
	.refine((value) => value.reviewContext === undefined
		? (value.code?.length ?? 0) <= askCodeLimit
		: Boolean(value.questionId && value.action === 'ask' && value.code?.trim() && !value.caseLabel && !value.runOutput))
  .refine((value) => !value.caseLabel || Boolean((value.questionId && value.runOutput) || (value.writtenId && (value.code || value.runOutput))))
  .refine((value) => value.code === undefined && value.runOutput === undefined || Boolean(value.questionId || (value.writtenId && value.caseLabel)))
  .refine((value) => !value.writtenAnswer || Boolean(value.writtenId))
  .refine((value) => !(value.scope || value.turnId || value.threadId) || Boolean(value.scope && value.threadId && value.turnId));

const privateHeaders = { 'cache-control': 'private, no-store' };

function pending() {
	return json({ status: 'pending' }, { status: 202, headers: privateHeaders });
}

function problem(message: string, status: number, access?: TutorAccessProblem, code?: TutorError['code']) {
	return json({ message, access, code } satisfies TutorError, { status, headers: privateHeaders });
}

async function paperRestriction(account: string) {
	try {
		if (await activePaperSitting(account)) return problem('Ask opens after you finish your paper.', 423, undefined, 'paper-active');
	} catch (error) {
		logAsk({ stage: 'paper-status', outcome: 'failed' }, error);
		return problem('Could not connect. Try again.', 503);
	}
}

export const GET: RequestHandler = async (event) => {
	const account = event.locals.user?.id;
	if (!account) return problem('Your session has ended.', 401, 'sign-in-required');
	const expected = event.request.headers.get('x-ask-account');
	if (expected && expected !== account) {
		return problem('Your account changed. Refresh this page.', 409, undefined, 'account-changed');
	}
	const restriction = await paperRestriction(account);
	if (restriction) return restriction;
	const status = tutorConfigured() ? 'ready' : 'unconfigured';
	return json({ status } satisfies TutorStatus, { headers: privateHeaders });
};

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) {
		return problem('Open BIO and try again.', 403);
	}
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
		return problem('Expected a JSON request.', 415);
	}

	const account = event.locals.user?.id;
	if (!account) return problem('Your session has ended.', 401, 'sign-in-required');
	if (!tutorConfigured()) return problem('Questions are unavailable right now.', 503, 'unconfigured');
	if (request.headers.get('x-ask-account') !== account) {
		return problem('Your account changed. Refresh this page.', 409, undefined, 'account-changed');
	}
	const restriction = await paperRestriction(account);
	if (restriction) return restriction;

	const parsed = requestSchema.safeParse(await readJson(request, maxBodyBytes));
	if (!parsed.success) return problem('Check your message and try again.', 400);

	const { scope, threadId, turnId, caseLabel, problemSnapshot, ...input } = parsed.data;
	const contextScope = input.questionId ? `exercise/${input.questionId}` : input.writtenId ? `written/${input.writtenId}` : 'general';
	if (scope && scope !== contextScope) return problem('This message belongs to a different conversation.', 409, undefined, 'conflict');
	if (!scope || !threadId || !turnId) return problem('Open a conversation and try again.', 400);
	if ((input.questionId && !findQuestion(input.questionId)) || (input.writtenId && !findWrittenSubject(input.writtenId))) {
		return problem('That question was not found.', 404);
	}
	let lease: string | undefined;
	try {
		const { history: _history, previousHint: _hint, ...snapshot } = input;
		const claim = await beginAskTurn(account, scope, threadId, turnId, snapshot, caseLabel, problemSnapshot);
		if (claim.kind === 'answered') {
			return json({
				kind: input.action === 'hint' ? 'hint' : 'answer', text: claim.reply,
				...(claim.reasoning && { reasoning: claim.reasoning }), ...(claim.notice && { notice: claim.notice }),
				...(claim.qualityReview && { qualityReview: claim.qualityReview })
			} satisfies TutorResponse, { headers: privateHeaders });
		}
		if (claim.kind === 'busy' && !claim.lease) {
			return problem('A different reply is in progress.', 409, undefined, 'conflict');
		}
		// Only a current turn with an explicitly unbound workflow can be admitted again.
		if (claim.kind === 'busy' && claim.runId !== null) return pending();
		lease = claim.lease;
		if (!lease) return pending();
		const token = 'ask:reply:' + lease;
		let runId: string | undefined;
		try {
			const run = await start(runAskReply, [account, scope, threadId, turnId, lease], {
				experimental_hook: { token, experimental_minRetention: askLeaseDuration },
				experimental_retention: 0
			});
			runId = run.runId;
		} catch (error) {
			if (HookConflictError.is(error) && error.token === token) runId = error.conflictingRunId;
			else if (WorkflowStartError.is(error)) logAsk({ turnId, stage: 'workflow-start', outcome: 'failed' }, error);
			else throw error;
		}
		// The worker also binds its run. A transient write failure here does not revoke admission.
		if (runId) await attachAskRun(account, scope, threadId, turnId, lease, runId).catch(() => {});
		return pending();
	} catch (error) {
		if (lease) {
			await failAskTurn(account, scope, threadId, turnId, lease).catch(() => {});
		}
		if (error instanceof AskStoreError) {
			return problem(error.message, error.status, undefined, error.code ?? (error.status === 409 ? 'conflict' : undefined));
		}
		logAsk({ turnId, stage: 'admission', outcome: 'failed' }, error);
		return problem('Could not reply. Try again.', 502);
	}
};
