import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, type Firestore, type Transaction, type DocumentReference } from '@google-cloud/firestore';
import type { PracticeAttempt } from '#lib/progress/model.js';
import type { RecommendationAttempt, TextGrade } from '#lib/progress/text-completion.js';
import type { PracticeRecommendation } from '#lib/progress/recommendation.js';
import { getFirestore } from './firestore.js';

export interface SavedRecommendation extends PracticeRecommendation {
	questionId: string | null;
	reason: string;
	basedOnAttemptId: string;
	basedOnTextAt?: string;
	basedOnTextVerdict?: TextGrade['verdict'];
	relatedToText?: boolean;
	updatedAt: string;
}

export interface RecommendationState {
	revision: string;
	latest: RecommendationAttempt;
	pending: boolean;
	recommendation?: SavedRecommendation;
}

interface AnalysisJob {
	account: string;
	key: string;
	revision: string;
	attempt: RecommendationAttempt;
	pending: boolean;
	recoverAfter?: number;
	workLease?: string | null;
	workUntil?: number;
	failures: number;
	recommendation?: SavedRecommendation;
}

export const recommendationJobKey = (account: string) => createHash('sha256').update(account).digest('hex');

export function recommendationDocument(db: Firestore, key: string) {
	return db.collection('tutorPracticeRecommendations').doc(key);
}

export function analysisJobDocument(db: Firestore, key: string, revision: string) {
	return recommendationDocument(db, key).collection('jobs').doc(revision);
}

/** Atomically add the submission's outbox item alongside its progress receipt. */
export async function enqueuePracticeAnalysis(
	tx: Transaction, learner: DocumentReference, account: string, submitted: RecommendationAttempt
) {
	const db = learner.firestore;
	const key = recommendationJobKey(account);
	const current = recommendationDocument(db, key);
	const header = (await tx.get(current)).data() as RecommendationState | undefined;
	const latest = header?.latest ?? (await tx.get(learner.collection('attempts')
		.orderBy('recordedAt', 'desc').limit(1))).docs[0]?.data() as PracticeAttempt | undefined;
	const newer = !latest || submitted.recordedAt > latest.recordedAt ||
		(submitted.recordedAt === latest.recordedAt && submitted.attemptId >= latest.attemptId);
	const createJob = (item: RecommendationAttempt) => tx.create(analysisJobDocument(db, key, item.attemptId), {
		account, key, revision: item.attemptId, attempt: item, pending: true,
		recoverAfter: 0, workLease: null, workUntil: 0, dispatchLease: null, failures: 0
	});
	createJob(submitted);
	if (newer || !header) {
		const anchor = newer ? submitted : latest!;
		tx.set(current, { revision: anchor.attemptId, latest: anchor, pending: true }, { mergeFields: ['revision', 'latest', 'pending'] });
		// Upgrade old coding accounts when the first newly received item is older offline work.
		if (!newer) createJob(anchor);
	}
}

export async function readRecommendationState(account: string) {
	const key = recommendationJobKey(account);
	const state = (await recommendationDocument(getFirestore(), key).get()).data() as RecommendationState | undefined;
	const recommendation = state?.recommendation;
	return {
		recommendation: recommendation?.questionId ? recommendation : null,
		pending: state?.pending ?? false
	};
}

export async function claimDispatch(key: string, revision: string) {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(ref)).data() as AnalysisJob | undefined;
		const now = Date.now();
		if (!state?.pending || (state.recoverAfter ?? 0) > now || (state.workUntil ?? 0) > now) return null;
		const lease = randomUUID();
		tx.update(ref, { dispatchLease: lease, recoverAfter: now + 30_000 });
		return { revision: state.revision, lease };
	});
}

export async function finishDispatch(key: string, revision: string, lease: string, accepted: boolean) {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	await db.runTransaction(async (tx) => {
		const state = await tx.get(ref);
		if (state.get('revision') !== revision || !state.get('pending') || state.get('dispatchLease') !== lease) return;
		tx.update(ref, { dispatchLease: null, ...(accepted && { admitted: true }), recoverAfter: Date.now() + (accepted ? 10 * 60_000 : 1_000) });
	});
}

export async function dueRecommendationJobs(key: string) {
	const due = await recommendationDocument(getFirestore(), key).collection('jobs')
		.where('recoverAfter', '<=', Date.now()).orderBy('recoverAfter').limit(6).get();
	return due.docs.map((doc) => doc.id);
}

export async function hasDurableAdmission(key: string, revision: string) {
	const job = await analysisJobDocument(getFirestore(), key, revision).get();
	// A reservation only means a publisher is trying; it cannot acknowledge the submission.
	return job.exists && (job.get('admitted') === true || job.get('pending') === false);
}

export type WorkClaim = { state: AnalysisJob; lease: string } | 'finished' | 'busy';

export async function claimRecommendationWork(key: string, revision: string): Promise<WorkClaim> {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(ref)).data() as AnalysisJob | undefined;
		if (!state?.pending || state.revision !== revision) return 'finished';
		if ((state.workUntil ?? 0) > Date.now()) return 'busy';
		const lease = randomUUID();
		const until = Date.now() + 270_000;
		tx.update(ref, { admitted: true, workLease: lease, workUntil: until, recoverAfter: until + 60_000 });
		return { lease, state };
	});
}

export async function saveRecommendationResult(key: string, revision: string, lease: string, result?: SavedRecommendation) {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	return db.runTransaction(async (tx) => {
		const current = recommendationDocument(db, key);
		const [state, header] = await tx.getAll(ref, current);
		if (state.get('revision') !== revision || state.get('workLease') !== lease || !state.get('pending')) return false;
		if (result) {
			if (header.get('revision') === revision) tx.update(current, { recommendation: result, pending: false });
			tx.update(ref, {
				pending: false, recommendation: result, workLease: null, workUntil: 0, dispatchLease: null,
				recoverAfter: FieldValue.delete()
			});
		} else {
			tx.update(ref, { workLease: null, workUntil: 0, failures: FieldValue.increment(1), recoverAfter: Date.now() + 65_000 });
		}
		return true;
	});
}
