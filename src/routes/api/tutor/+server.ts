import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { coach, tutorConfigured } from '#lib/server/tutor.js';
import { AskStoreError, beginAskTurn, completeAskTurn, failAskTurn } from '#lib/server/ask-store.js';
import { readJson } from '#lib/server/json-body.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { sitePages } from '#lib/tutor/protocol.js';
import type { TutorAccessProblem, TutorError, TutorResponse, TutorStatus } from '#lib/tutor/protocol.js';
import type { RequestHandler } from './$types';

const maxBodyBytes = 64 * 1024;
const count = z.number().int().min(0).max(10_000);
const requestSchema = z.object({
	action: z.enum(['hint', 'ask']),
	questionId: z.string().trim().min(1).max(180).optional(),
	writtenId: z.string().trim().min(1).max(180).optional(),
	writtenAnswer: z.string().max(6000).optional(),
	scope: z.string().max(200).optional(),
	threadId: z.uuid().optional(),
	turnId: z.uuid().optional(),
	caseLabel: z.string().trim().min(1).max(120).optional(),
	page: z.enum(sitePages).optional(),
	topic: z.string().trim().max(100).optional(),
	year: z.number().int().min(2007).max(2100).optional(),
	activity: z.object({ todaySolved: count, dailyStreak: count, weeklyStreak: count, points: count, bonusPoints: count }).optional(),
	solved: z.array(z.string().min(1).max(180)).max(200).optional(),
	nextQuestionId: z.string().min(1).max(180).optional(),
	text: z.string().trim().max(2000).optional(),
	code: z.string().max(12_000).optional(),
	runOutput: z.string().max(5000).optional(),
	previousHint: z.string().max(500).optional(),
	history: z.array(z.object({
		role: z.enum(['user', 'assistant']),
		text: z.string().trim().min(1).max(2000)
	})).max(8).optional()
}).refine((value) => [value.questionId, value.writtenId, value.page].filter(Boolean).length === 1)
  .refine((value) => value.action === 'ask' ? Boolean(value.text) : Boolean(value.questionId || value.writtenId))
  .refine((value) => !value.caseLabel || Boolean((value.questionId && value.runOutput) || (value.writtenId && (value.code || value.runOutput))))
  .refine((value) => value.code === undefined && value.runOutput === undefined || Boolean(value.questionId || (value.writtenId && value.caseLabel)))
  .refine((value) => !value.writtenAnswer || Boolean(value.writtenId))
  .refine((value) => !(value.scope || value.turnId || value.threadId) || Boolean(value.scope && value.threadId && value.turnId));

const privateHeaders = { 'cache-control': 'private, no-store' };

function problem(message: string, status: number, access?: TutorAccessProblem, code?: TutorError['code']) {
	return json({ message, access, code } satisfies TutorError, { status, headers: privateHeaders });
}

async function paperRestriction(account: string) {
	try {
		if (await activePaperSitting(account)) return problem('Ask opens after you finish your paper.', 423, undefined, 'paper-active');
	} catch {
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

	const { scope, threadId, turnId, caseLabel, ...input } = parsed.data;
	const contextScope = input.questionId ? `exercise/${input.questionId}` : input.writtenId ? `written/${input.writtenId}` : 'general';
	if (scope && scope !== contextScope) return problem('This message belongs to a different conversation.', 409, undefined, 'conflict');
	if (!scope || !threadId || !turnId) return problem('Open a conversation and try again.', 400);
	if ((input.questionId && !findQuestion(input.questionId)) || (input.writtenId && !findWrittenSubject(input.writtenId))) {
		return problem('That question was not found.', 404);
	}
	let lease: string | undefined;
	try {
		const { history: _history, previousHint: _hint, ...snapshot } = input;
		const claim = await beginAskTurn(account, scope, threadId, turnId, snapshot, caseLabel);
		if (claim.kind === 'answered') {
			return json({ kind: input.action === 'hint' ? 'hint' : 'answer', text: claim.reply } satisfies TutorResponse, { headers: privateHeaders });
		}
		if (claim.kind === 'busy') return problem('A reply is in progress.', 409, undefined, 'in-progress');
		lease = claim.lease;
		// A saved turn can finish if its tab refreshes or the student switches questions.
		const result = await coach(claim.request, AbortSignal.timeout(30_000));
		if (!result) throw new Error('Model unavailable');
		if (!await completeAskTurn(account, scope, threadId, turnId, lease, result.text)) {
			return problem('This reply was retried. Reopen the conversation.', 409, undefined, 'in-progress');
		}
		// A sitting may have started on another device during generation.
		const restriction = await paperRestriction(account);
		if (restriction) return restriction;

		return json({ kind: result.kind, text: result.text } satisfies TutorResponse, {
			headers: {
				...privateHeaders,
				'x-tutor-model': result.model,
				'x-tutor-model-version': result.modelVersion.replace(/[^a-z0-9_.:-]/gi, ''),
				'x-tutor-speed-requested': result.requestedSpeed,
				'x-tutor-speed': result.effectiveSpeed ?? 'unreported',
				'x-tutor-source': result.source
			}
		});
	} catch (error) {
		if (lease) {
			await failAskTurn(account, scope, threadId, turnId, lease).catch(() => {});
		}
		if (error instanceof AskStoreError) {
			return problem(error.message, error.status, undefined, error.status === 409 ? 'conflict' : undefined);
		}
		const message = error instanceof Error ? error.message : '';
		const status = message.match(/^(?:LLM auth request for openai failed|ChatGPT Codex request failed) \((\d{3})\)/u);
		const kind = request.signal.aborted
			? 'aborted'
			: status?.[0] ?? (error instanceof Error ? error.name : 'unknown');
		console.warn('Tutor generation failed.', kind);
		return problem('Could not reply. Try again.', 502);
	}
};
