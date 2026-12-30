import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import { addAttempt, earliestSolve, type PracticeAttempt, type ProgressMap, type QuestionProgress } from '#lib/progress/model.js';
import { streakCreditDates } from '#lib/progress/activity.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { verifyCheck } from './check-evidence.js';
import { prepareProblemSnapshots } from './problem-snapshots.js';
import { analysisJobDocument, enqueuePracticeAnalysis, recommendationJobKey } from './recommendation-store.js';
export { isFirestoreConfigured as isProgressConfigured } from './firestore.js';

export async function readStreakCredits(learnerId: string): Promise<string[]> {
	const db = getFirestore();
	const [learner] = await db.getAll(learnerDocument(db, learnerId), { fieldMask: ['streakCredits'] });
	return streakCreditDates(learner.get('streakCredits'));
}

// Some legacy summaries no longer have a complete set of receipts. Remember this
// in storage so an unknown first attempt never triggers a scan on every page.
type StoredQuestion = QuestionProgress & { historyIncomplete?: true };

function summaryOf(record: StoredQuestion): QuestionProgress {
	const { historyIncomplete: _, ...summary } = record;
	return summary;
}

function needsHistory(record: StoredQuestion, solving = false) {
	return !record.historyIncomplete && (
		(record.solved && !record.firstSolved) ||
		((record.solved || solving) && record.attempts > 1 && !record.firstAttempt)
	);
}

function recoverMilestones(record: QuestionProgress, history: PracticeAttempt[]) {
	const fields: Partial<StoredQuestion> = {};
	if (record.solved && !record.firstSolved) {
		// Delivery order can differ from submission order for offline work.
		const firstSolved = earliestSolve(record.best, record.latest, ...history);
		if (firstSolved) fields.firstSolved = firstSolved;
		else fields.historyIncomplete = true;
	}
	if (record.attempts > 1 && !record.firstAttempt) {
		// A repeat after acceptance is not evidence that the student debugged a failure.
		// Match addAttempt's ordering, including ties in device timestamps.
		const complete = history.length === record.attempts && history.every(item =>
			item.attemptId && typeof item.passed === 'boolean' && Number.isFinite(Date.parse(item.recordedAt)));
		if (complete) {
			fields.firstAttempt = history.reduce((prior, item) => item.recordedAt < prior.recordedAt ||
				(item.recordedAt === prior.recordedAt && item.attemptId < prior.attemptId) ? item : prior);
		} else fields.historyIncomplete = true;
	}
	return fields;
}

export async function readProgress(learnerId: string, { repairLegacy = true } = {}): Promise<ProgressMap> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const snapshot = await learner.collection('questions').get();
	const progress: ProgressMap = {};
	const legacy = [];
	for (const doc of snapshot.docs) {
		const record = doc.data() as StoredQuestion;
		progress[doc.id] = summaryOf(record);
		if (repairLegacy && needsHistory(record)) legacy.push(doc.ref);
	}
	// Bound each transaction to one Firestore "in" query on the affected questions.
	for (let start = 0; start < legacy.length; start += 30) {
		const batch = legacy.slice(start, start + 30);
		const recovered = await db.runTransaction(async (tx) => {
			const records = await tx.getAll(...batch);
			const updates: ProgressMap = {};
			const missing = [];
			for (const doc of records) {
				if (!doc.exists) continue;
				const record = doc.data() as StoredQuestion;
				updates[doc.id] = summaryOf(record);
				if (needsHistory(record)) missing.push(doc);
			}
			if (!missing.length) return updates;
			const receipts = await tx.get(learner.collection('attempts').where('questionId', 'in', missing.map(doc => doc.id)));
			const byQuestion = Map.groupBy(receipts.docs.map(doc => doc.data() as PracticeAttempt), item => item.questionId);
			for (const doc of missing) {
				const fields = recoverMilestones(updates[doc.id], byQuestion.get(doc.id) ?? []);
				tx.update(doc.ref, fields);
				updates[doc.id] = summaryOf({ ...updates[doc.id], ...fields });
			}
			return updates;
		});
		Object.assign(progress, recovered);
	}
	return progress;
}

export function writeAttempt(learnerId: string, attempt: PracticeAttempt, sourceCode?: WorkSnapshot): Promise<QuestionProgress> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const summary = learner.collection('questions').doc(attempt.questionId);
	const event = learner.collection('attempts').doc(attempt.attemptId);
	return db.runTransaction(async (transaction) => {
		const key = recommendationJobKey(learnerId);
		const job = analysisJobDocument(db, key, attempt.attemptId);
		const [saved, record, queued] = await transaction.getAll(event, summary, job);
		let previous = record.data() as StoredQuestion | undefined;
		if (saved.exists && (!previous || saved.get('questionId') !== attempt.questionId)) {
			throw new Error('Inconsistent practice attempt.');
		}
		// A queued submission can arrive before the first read of a legacy summary.
		let recovered: Partial<StoredQuestion> | undefined;
		if (previous && needsHistory(previous, !saved.exists && attempt.passed)) {
			const history = await transaction.get(learner.collection('attempts').where('questionId', '==', attempt.questionId));
			recovered = recoverMilestones(previous, history.docs.map(doc => doc.data() as PracticeAttempt));
			previous = { ...previous, ...recovered };
		}
		if (saved.exists) {
			if (!queued.exists) await enqueuePracticeAnalysis(transaction, learner, learnerId, saved.data() as PracticeAttempt);
			if (recovered) transaction.update(summary, recovered);
			return summaryOf(previous!);
		}
		const { problemSnapshot: pointer, ...facts } = attempt;
		const observed = { id: facts.questionId, pointer, assessment: facts.assessment?.mode };
		const problemForms = await prepareProblemSnapshots(transaction, db, [observed]);
		const problemSnapshot = problemForms.pointerFor(observed);
		const submitted = await verifyCheck(transaction, learner, previous, { ...facts, ...(problemSnapshot && { problemSnapshot }) });
		await enqueuePracticeAnalysis(transaction, learner, learnerId, submitted);
		problemForms.write();
		const next = addAttempt(previous, submitted);
		transaction.create(event, submitted);
		if (sourceCode) transaction.create(learner.collection('submissionCode').doc(attempt.attemptId), sourceCode);
		transaction.set(summary, previous?.historyIncomplete ? { ...next, historyIncomplete: true } : next);
		return next;
	});
}
