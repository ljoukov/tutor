import { logFailure } from '#lib/server/failure-log.js';
import { error } from '@sveltejs/kit';
import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import { findQuestion } from '#lib/curriculum/index.js';
import type { PaperStatus } from '#lib/papers/sitting.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import { qualityDetailRequest } from '#lib/server/quality-detail-request.js';
import type { PageServerLoad } from './$types';

const unavailable = { status: 'unavailable' } as const;

async function submission(uid: string, problemId: string, attemptId: string, paper: PaperStatus | Promise<PaperStatus>) {
	try {
		const status = await paper;
		if (status.paperStatusUnavailable || !isFirestoreConfigured()) return unavailable;
		if (status.activePaper) return { status: 'locked' } as const;

		const db = getFirestore();
		const learner = learnerDocument(db, uid);
		const [receipt, source] = await db.getAll(
			learner.collection('attempts').doc(attemptId), learner.collection('submissionCode').doc(attemptId)
		);
		const attempt = receipt.data() as PracticeAttempt | undefined;
		if (!attempt?.passed || attempt.attemptId !== attemptId || attempt.questionId !== problemId) {
			return { status: 'missing' } as const;
		}
		const at = Date.parse(attempt.recordedAt);
		if (!Number.isFinite(at)) return unavailable;
		const text = source.get('text');
		const snapshot: WorkSnapshot | undefined = typeof text === 'string'
			? { text, ...(source.get('truncated') && { truncated: true }) } : undefined;
		return { status: 'accepted', at, snapshot, problemSnapshot: attempt.problemSnapshot } as const;
	} catch (error) {
		logFailure('quality.submission', error);
		return unavailable;
	}
}

export const load: PageServerLoad = async ({ locals, params, url, parent, depends }) => {
	if (!locals.user) error(401, 'Sign in to see your code review.');
	const question = findQuestion(params.id);
	if (!question) error(404, 'Practice problem not found.');
	const input = qualityDetailRequest.safeParse({
		uid: locals.user.id, problemId: question.id, attemptId: url.searchParams.get('attempt')
	});
	if (!input.success || url.searchParams.getAll('attempt').length !== 1) error(400, 'Invalid submission.');
	const { uid, problemId, attemptId } = input.data;
	const { paperStatus } = await parent();
	depends('bio:review-submission');
	return {
		uid, attemptId, question: { id: question.id, title: question.title },
		submission: submission(uid, problemId, attemptId, paperStatus)
	};
};
