import { curriculumVersion } from '#lib/curriculum/round-one/index.js';
import { json, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { submissionSnapshotLimit } from '#lib/activity/work-snapshot.js';
import { readJson } from '#lib/server/json-body.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { validCheckMode } from '#lib/curriculum/check-mode.js';
import { progressAccountHeader, type PracticeAttempt } from '#lib/progress/model.js';
import { isProgressConfigured, readProgress, readStreakCredits, writeAttempt } from '#lib/server/progress-store.js';
import { recommendationJobKey } from '#lib/server/recommendation-store.js';
import { dispatchRecommendation } from '#lib/server/recommendation-dispatch.js';
import { problemSnapshotPattern } from '#lib/server/problem-snapshots.js';
import type { RequestHandler } from './$types';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const snapshotSchema = z.strictObject({ text: z.string().max(submissionSnapshotLimit), truncated: z.literal(true).optional() });
const noStore = { 'cache-control': 'private, no-store' };

function identifyLearner({ locals, request }: RequestEvent): string | Response {
	const learnerId = locals.user?.id;
	if (!learnerId) return json({ error: 'signed_out' }, { status: 401, headers: noStore });
	const expected = request.headers.get(progressAccountHeader);
	if ((request.method === 'POST' || expected !== null) && expected !== learnerId) {
		return json({ error: 'account_changed' }, { status: 409, headers: noStore });
	}
	if (!isProgressConfigured()) return json({ error: 'unconfigured' }, { status: 503, headers: noStore });
	return learnerId;
}

function validAttempt(input: unknown): PracticeAttempt | undefined {
	if (input === null || typeof input !== 'object') return;
	const { questionId, attemptId, passedCases, totalCases, recordedAt, utcOffsetMinutes, assessment, checkSession, problemSnapshot } = input as Partial<PracticeAttempt>;
	if (typeof questionId !== 'string' || !findQuestion(questionId)) return;
	if (typeof attemptId !== 'string' || !uuid.test(attemptId)) return;
	if (typeof totalCases !== 'number' || !Number.isInteger(totalCases) || totalCases < 1 || totalCases > 250) return;
	if (typeof passedCases !== 'number' || !Number.isInteger(passedCases) || passedCases < 0 || passedCases > totalCases) return;
	if (typeof recordedAt !== 'string' || !Number.isFinite(Date.parse(recordedAt))) return;
	if (utcOffsetMinutes !== undefined && (typeof utcOffsetMinutes !== 'number' || !Number.isInteger(utcOffsetMinutes) || Math.abs(utcOffsetMinutes) > 840)) return;
	if (assessment !== undefined && (!assessment || typeof assessment !== 'object' ||
		!validCheckMode(questionId, assessment.mode) ||
		(assessment.assistance !== 'none' && assessment.assistance !== 'used'))) return;
	if (checkSession !== undefined && (!assessment || typeof checkSession !== 'string' || !uuid.test(checkSession))) return;
	return {
		curriculum: curriculumVersion,
		questionId,
		attemptId,
		passed: passedCases === totalCases,
		passedCases,
		totalCases,
		recordedAt: new Date(Math.min(Date.parse(recordedAt), Date.now())).toISOString(),
		...(utcOffsetMinutes !== undefined && { utcOffsetMinutes }),
		...(typeof problemSnapshot === 'string' && problemSnapshotPattern.test(problemSnapshot) && { problemSnapshot }),
		...(checkSession && { checkSession }),
		...(assessment && { assessment: { mode: assessment.mode, assistance: assessment.assistance } })
	};
}

function storageError(error: unknown) {
	const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
	console.error('Firestore progress operation failed', typeof code === 'number' ? code : 'unavailable');
	return json({ error: 'unavailable' }, { status: 503, headers: noStore });
}

export const GET: RequestHandler = async (event) => {
	const learner = identifyLearner(event);
	if (learner instanceof Response) return learner;
	try {
		const [progress, streakCredits] = await Promise.all([readProgress(learner), readStreakCredits(learner)]);
		return json({ progress, ...(streakCredits.length > 0 && { streakCredits }) }, { headers: noStore });
	} catch (error) {
		return storageError(error);
	}
};

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) return json({ error: 'origin' }, { status: 403, headers: noStore });
	const learner = identifyLearner(event);
	if (learner instanceof Response) return learner;
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
		return json({ error: 'content_type' }, { status: 415, headers: noStore });
	}
	const maxBytes = submissionSnapshotLimit * 6 + 2048;
	if (Number(request.headers.get('content-length')) > maxBytes) {
		return json({ error: 'invalid_attempt' }, { status: 413, headers: noStore });
	}
	const body = await readJson(request, maxBytes) as { sourceCode?: unknown } | null;
	const attempt = validAttempt(body);
	const code = snapshotSchema.optional().safeParse(body?.sourceCode);
	if (!attempt || !code.success) return json({ error: 'invalid_attempt' }, { status: 400, headers: noStore });
	try {
		const progress = await writeAttempt(learner, attempt, code.data);
		try {
			await dispatchRecommendation(recommendationJobKey(learner), attempt.attemptId);
		} catch {
			// The progress and outbox record are already committed. Retrying the same
			// receipt only retries dispatch; the solve and its XP count once.
			return json({ error: 'analysis_pending', progress }, { status: 503, headers: { ...noStore, 'retry-after': '2' } });
		}
		return json({ progress }, { headers: noStore });
	} catch (error) {
		return storageError(error);
	}
};
