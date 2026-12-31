import { paperActive } from '#lib/papers/sitting.js';
import { createHash, randomUUID } from 'node:crypto';
import type { Transaction } from '@google-cloud/firestore';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import type { TextCompletion } from '#lib/progress/text-completion.js';
import { writtenLockedByPaper, writtenPaperYear } from '#lib/tutor/written-location.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { prepareProblemSnapshots } from './problem-snapshots.js';
import { enqueuePracticeAnalysis } from './recommendation-store.js';
import { gradeTextAnswer } from './text-grader.js';
import { prepareWrittenCredit } from './written-results.js';

export class TextCompletionError extends Error {
	constructor(readonly status: number, readonly code: string, readonly retryAfter?: number) { super(code); }
}

export async function readTextCompletion(account: string, questionId: string): Promise<TextCompletion | null> {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const latest = learner.collection('textCompletions').doc(questionId);
	const year = writtenPaperYear(questionId);
	if (!year) return (await latest.get()).data() as TextCompletion ?? null;
	const [record, lock] = await db.getAll(latest, learner.collection('paperStatus').doc('active'));
	if (paperActive(lock.data()) && writtenLockedByPaper(questionId, lock.get('year'))) {
		throw new TextCompletionError(423, 'paper_active');
	}
	return record.data() as TextCompletion ?? null;
}

type Submission = Pick<TextCompletion, 'attemptId' | 'questionId' | 'answer' | 'utcOffsetMinutes' | 'problemSnapshot'> & { recordedAt?: string };
type Claim = { saved: TextCompletion } | { pending: true } | { lease: string; attemptId: string; recordedAt: string };

// Bound distinct paid work per account. Reopening a graded answer or retrying its receipt costs nothing.
export function gradeSlots(calls: number[], now: number) {
	const hour = calls.filter(time => time > now - 3_600_000);
	const minute = hour.filter(time => time > now - 60_000);
	const delay = Math.max(minute.length >= 8 ? minute[0] + 60_000 - now : 0,
		hour.length >= 60 ? hour[0] + 3_600_000 - now : 0);
	if (delay > 0) throw new TextCompletionError(429, 'rate_limited', Math.ceil(delay / 1000));
	return [...hour, now];
}

export async function saveTextCompletion(account: string, input: Submission, grade = gradeTextAnswer): Promise<TextCompletion> {
	const subject = findWrittenSubject(input.questionId);
	if (!subject) throw new TextCompletionError(404, 'unknown_question');
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const answer = input.answer.trim();
	const digest = createHash('sha256').update(JSON.stringify([input.questionId, answer])).digest('hex');
	const reservation = learner.collection('textGrades').doc(digest);
	const request = learner.collection('textGradeRequests').doc(input.attemptId);
	const attempts = learner.collection('textAttempts');
	const latest = learner.collection('textCompletions').doc(input.questionId);
	const paper = learner.collection('paperStatus').doc('active');
	const quota = learner.collection('textGradingStatus').doc('usage');
	async function recordGrade(tx: Transaction, completion: TextCompletion, previous?: TextCompletion) {
		const observed = { id: completion.questionId, pointer: input.problemSnapshot };
		const [problemForms, saveCredit] = await Promise.all([
			prepareProblemSnapshots(tx, db, [observed]), prepareWrittenCredit(tx, learner, completion, previous)
		]);
		const problemSnapshot = problemForms.pointerFor(observed);
		const { problemSnapshot: _previousVersion, ...facts } = completion;
		const recorded = { ...facts, ...(problemSnapshot && { problemSnapshot }) };
		await enqueuePracticeAnalysis(tx, learner, account, recorded);
		problemForms.write();
		saveCredit();
		tx.create(attempts.doc(recorded.attemptId), recorded);
		if (!previous || recorded.recordedAt > previous.recordedAt ||
			(recorded.recordedAt === previous.recordedAt && recorded.attemptId >= previous.attemptId)) tx.set(latest, recorded);
		return recorded;
	}
	const reserve = (): Promise<Claim> => db.runTransaction(async tx => {
		const [memo, requested, original, lock] = await tx.getAll(reservation, request, attempts.doc(input.attemptId), paper);
		const now = Date.now();
		if (paperActive(lock.data(), now)) throw new TextCompletionError(423, 'paper_active');
		if ((requested.exists && requested.get('digest') !== digest) || (original.exists &&
			(original.get('questionId') !== input.questionId || original.get('answer').trim() !== answer))) {
			throw new TextCompletionError(409, 'receipt_changed');
		}
		const submittedAt = new Date(input.recordedAt ? Math.min(Date.parse(input.recordedAt), now) : now).toISOString();
		if (memo.get('complete')) {
			const revision = requested.get('revision') ?? memo.get('attemptId');
			const [receipt, summary] = await tx.getAll(attempts.doc(revision), latest);
			const cached = receipt.data() as TextCompletion;
			if (requested.exists) return { saved:cached };
			const previous = summary.data() as TextCompletion | undefined;
			if (previous?.grade && previous.answer === answer) {
				tx.create(request, { digest, revision:previous.attemptId });
				return { saved:previous };
			}
			// A deliberate A → B → A revision keeps A's judgment and gets its own progress analysis.
			const calls = gradeSlots((await tx.get(quota)).get('calls') ?? [], now);
			const replay: TextCompletion = { ...cached, attemptId:original.exists ? randomUUID() : input.attemptId,
				recordedAt:submittedAt, ...(input.utcOffsetMinutes !== undefined && { utcOffsetMinutes:input.utcOffsetMinutes }) };
			const recorded = await recordGrade(tx, replay, previous);
			tx.create(request, { digest, revision:replay.attemptId });
			tx.set(quota, { calls });
			return { saved:recorded };
		}
		if (memo.get('until') > now) {
			if (!requested.exists) tx.create(request, { digest, revision:memo.get('attemptId') });
			return { pending:true };
		}
		const recent = await tx.get(quota);
		const calls = gradeSlots(recent.get('calls') ?? [], now);
		// Legacy, ungraded reflections already have a separate immutable analysis receipt.
		const attemptId = memo.get('attemptId') ?? (original.exists ? randomUUID() : input.attemptId);
		const recordedAt = memo.get('recordedAt') ?? submittedAt;
		const lease = randomUUID();
		if (!requested.exists) tx.create(request, { digest, revision:attemptId });
		tx.set(reservation, { attemptId, recordedAt, lease, until:now + 120_000 });
		tx.set(quota, { calls });
		return { attemptId, recordedAt, lease };
	});
	const claim = await reserve();
	if ('saved' in claim) return claim.saved;
	if ('pending' in claim) throw new TextCompletionError(409, 'grading_pending', 3);
	try {
		const result = await grade(subject, answer);
		const completion: TextCompletion = { kind:'text', questionId:subject.id, answer, grade:result,
			attemptId:claim.attemptId, recordedAt:claim.recordedAt,
			...(input.utcOffsetMinutes !== undefined && { utcOffsetMinutes:input.utcOffsetMinutes }) };
		return await db.runTransaction(async tx => {
			const [memo, record, lock] = await tx.getAll(reservation, latest, paper);
			if (paperActive(lock.data())) throw new TextCompletionError(423, 'paper_active');
			if (memo.get('lease') !== claim.lease) throw new TextCompletionError(409, 'grading_pending', 3);
			const recorded = await recordGrade(tx, completion, record.data() as TextCompletion | undefined);
			tx.set(reservation, { complete:true, attemptId:claim.attemptId });
			return recorded;
		});
	} catch (error) {
		await db.runTransaction(async tx => {
			if ((await tx.get(reservation)).get('lease') === claim.lease) tx.update(reservation, { lease:null, until:0 });
		});
		if (error instanceof TextCompletionError) throw error;
		throw new TextCompletionError(503, 'grading_unavailable', 3);
	}
}
