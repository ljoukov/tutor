import { json, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { progressAccountHeader } from '#lib/progress/model.js';
import { textAssessments } from '#lib/progress/text-completion.js';
import { readJson } from '#lib/server/json-body.js';
import { dispatchRecommendation } from '#lib/server/recommendation-dispatch.js';
import { recommendationJobKey } from '#lib/server/recommendation-store.js';
import { readTextCompletion, saveTextCompletion, TextCompletionError } from '#lib/server/text-completions.js';
import { problemSnapshotPattern } from '#lib/server/problem-snapshots.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const fail = (error: string, status: number) => json({ error }, { status, headers });
const submission = z.object({
	questionId: z.string().max(120), attemptId: z.uuidv4(), answer: z.string().max(32000).refine(value => !!value.trim()),
	utcOffsetMinutes: z.number().int().min(-840).max(840).optional(),
	recordedAt: z.iso.datetime().optional(), assessment: z.enum(textAssessments).optional(),
	problemSnapshot: z.string().regex(problemSnapshotPattern).optional()
}).strict();

function accountFor({ locals, request }: RequestEvent) {
	const account = locals.user?.id;
	if (!account) return fail('signed_out', 401);
	return request.headers.get(progressAccountHeader) === account ? account : fail('account_changed', 409);
}

function storageFailure(error: unknown) {
	if (!(error instanceof TextCompletionError)) return fail('unavailable', 503);
	return json({ error:error.code }, { status:error.status,
		headers: { ...headers, ...(error.retryAfter && { 'retry-after':String(error.retryAfter) }) } });
}

export const GET: RequestHandler = async (event) => {
	const account = accountFor(event);
	if (account instanceof Response) return account;
	const subject = findWrittenSubject(event.url.searchParams.get('questionId'));
	if (!subject) return fail('unknown_question', 404);
	try {
		return json({ completion: await readTextCompletion(account, subject.id) }, { headers });
	} catch (error) { return storageFailure(error); }
};

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) return fail('origin', 403);
	const account = accountFor(event);
	if (account instanceof Response) return account;
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return fail('content_type', 415);
	const body = submission.safeParse(await readJson(request, 256 * 1024));
	if (!body.success) return fail('invalid_submission', 400);
	if (!findWrittenSubject(body.data.questionId)) return fail('unknown_question', 404);
	try {
		const completion = await saveTextCompletion(account, body.data);
		try {
			await dispatchRecommendation(recommendationJobKey(account), completion.attemptId);
		} catch {
			return json({ error: 'analysis_pending', completion }, { status: 503, headers: { ...headers, 'retry-after': '2' } });
		}
		return json({ completion }, { headers });
	} catch (error) { return storageFailure(error); }
};
