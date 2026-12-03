import { addAttempt, earliestSolve, type PracticeAttempt, type ProgressMap, type QuestionProgress } from '#lib/progress/model.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { analysisJobDocument, recommendationDocument, recommendationJobKey, type RecommendationState } from './recommendation-store.js';
export { isFirestoreConfigured as isProgressConfigured } from './firestore.js';

export async function readProgress(learnerId: string): Promise<ProgressMap> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const snapshot = await learner.collection('questions').get();
	const progress: ProgressMap = Object.fromEntries(snapshot.docs.map((doc) => [doc.id, doc.data() as QuestionProgress]));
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

export function writeAttempt(learnerId: string, attempt: PracticeAttempt): Promise<QuestionProgress> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const summary = learner.collection('questions').doc(attempt.questionId);
	const event = learner.collection('attempts').doc(attempt.attemptId);
	return db.runTransaction(async (transaction) => {
		const key = recommendationJobKey(learnerId);
		const current = recommendationDocument(db, key);
		const job = analysisJobDocument(db, key, attempt.attemptId);
		const [saved, record, header, queued] = await transaction.getAll(event, summary, current, job);
		const state = header.data() as RecommendationState | undefined;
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
		// Each distinct attempt gets its own durable work item. Only the newest
		// recorded attempt is allowed to publish the account's visible recommendation.
		const submitted = saved.exists ? saved.data() as PracticeAttempt : attempt;
		const latest = state?.latest ?? (await transaction.get(learner.collection('attempts')
			.orderBy('recordedAt', 'desc').limit(1))).docs[0]?.data() as PracticeAttempt | undefined;
		const newer = !latest || submitted.recordedAt > latest.recordedAt ||
			(submitted.recordedAt === latest.recordedAt && submitted.attemptId >= latest.attemptId);
		const newJob = (item: PracticeAttempt) => ({
			account: learnerId, key, revision: item.attemptId, attempt: item, pending: true,
			recoverAfter: 0, workLease: null, workUntil: 0, dispatchLease: null, failures: 0
		});
		transaction.create(job, newJob(submitted));
		if (newer || !state) {
			const anchor = newer ? submitted : latest!;
			transaction.set(current, { revision: anchor.attemptId, latest: anchor, pending: true }, { merge: true });
			// Upgrade a legacy account when its first newly received item is old offline history.
			if (!newer) transaction.create(analysisJobDocument(db, key, anchor.attemptId), newJob(anchor));
		}
		if (saved.exists) return previous!;
		const next = addAttempt(previous, submitted);
		transaction.create(event, submitted);
		transaction.set(summary, next);
		return next;
	});
}
