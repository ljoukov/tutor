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

export async function readProgress(learnerId: string, { repairLegacy = true } = {}): Promise<ProgressMap> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const snapshot = await learner.collection('questions').get();
	const progress: ProgressMap = Object.fromEntries(snapshot.docs.map((doc) => [doc.id, doc.data() as QuestionProgress]));
	if (!repairLegacy) return progress;
	// Older summaries kept the first perfect result received by the server, which can
	// differ from the earliest submission when a device has an offline queue.
	const legacy = snapshot.docs.filter((doc) => progress[doc.id].solved && !progress[doc.id].firstSolved);
	if (!legacy.length) return progress;
	const recovered = await db.runTransaction(async (tx) => {
		const records = await tx.getAll(...legacy.map((doc) => doc.ref));
		const updates: ProgressMap = Object.fromEntries(records.filter((doc) => doc.exists)
			.map((doc) => [doc.id, doc.data() as QuestionProgress]));
		const missing = records.filter((doc) => updates[doc.id]?.solved && !updates[doc.id].firstSolved);
		if (!missing.length) return updates;
		const accepted = await tx.get(learner.collection('attempts').where('passed', '==', true));
		const firsts = new Map<string, PracticeAttempt>();
		for (const event of accepted.docs) {
			const attempt = event.data() as PracticeAttempt;
			const first = earliestSolve(firsts.get(attempt.questionId), attempt);
			if (first) firsts.set(attempt.questionId, first);
		}
		for (const doc of missing) {
			const record = updates[doc.id];
			const firstSolved = earliestSolve(record.best, record.latest, firsts.get(doc.id));
			if (firstSolved) {
				updates[doc.id] = { ...record, firstSolved };
				tx.update(doc.ref, { firstSolved });
			}
		}
		return updates;
	});
	return { ...progress, ...recovered };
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
		let previous = record.data() as QuestionProgress | undefined;
		if (saved.exists) {
			if (!previous || saved.get('questionId') !== attempt.questionId) {
				throw new Error('Inconsistent practice attempt.');
			}
			if (queued.exists) return previous;
		}
		if (!saved.exists && previous?.solved && !previous.firstSolved) {
			const history = await transaction.get(learner.collection('attempts').where('questionId', '==', attempt.questionId));
			let firstSolved = earliestSolve(previous.best, previous.latest);
			for (const doc of history.docs) firstSolved = earliestSolve(firstSolved, doc.data() as PracticeAttempt);
			if (firstSolved) previous = { ...previous, firstSolved };
		}
		const { problemSnapshot: pointer, ...facts } = attempt;
		const observed = { id: facts.questionId, pointer, assessment: facts.assessment?.mode };
		const problemForms = saved.exists ? undefined : await prepareProblemSnapshots(transaction, db, [observed]);
		const problemSnapshot = problemForms?.pointerFor(observed);
		const submitted = saved.exists ? saved.data() as PracticeAttempt :
			await verifyCheck(transaction, learner, previous, { ...facts, ...(problemSnapshot && { problemSnapshot }) });
		await enqueuePracticeAnalysis(transaction, learner, learnerId, submitted);
		if (saved.exists) return previous!;
		problemForms?.write();
		const next = addAttempt(previous, submitted);
		transaction.create(event, submitted);
		if (sourceCode) transaction.create(learner.collection('submissionCode').doc(attempt.attemptId), sourceCode);
		transaction.set(summary, next);
		return next;
	});
}
