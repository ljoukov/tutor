import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, type Firestore, type Transaction, type DocumentReference } from '@google-cloud/firestore';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import type { RecommendationAttempt, TextGrade } from '#lib/progress/text-completion.js';
import { sessionAnalysisVersion } from '#lib/progress/session-analysis.js';
import type { PracticeRecommendation } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';

export interface SavedRecommendation extends PracticeRecommendation {
	questionId: string | null;
	reason: string;
	basedOnAttemptId: string;
	basedOnTextAt?: string;
	basedOnTextVerdict?: TextGrade['verdict'];
	relatedToText?: boolean;
	relatedPicks?: string[];
	updatedAt: string;
}

export interface RecommendationState {
	analysisVersion?: number;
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
	const createJob = (item: RecommendationAttempt) => createAnalysisJob(tx, db, key, account, item.attemptId, item);
	createJob(submitted);
	if (newer || !header) {
		const anchor = newer ? submitted : latest!;
		tx.set(current, { revision: anchor.attemptId, latest: anchor, pending: true, analysisVersion: sessionAnalysisVersion }, { mergeFields: ['revision', 'latest', 'pending', 'analysisVersion'] });
		// Upgrade old coding accounts when the first newly received item is older offline work.
		if (!newer) createJob(anchor);
	}
}

function createAnalysisJob(tx: Transaction, db: Firestore, key: string, account: string, revision: string, attempt: RecommendationAttempt) {
	tx.create(analysisJobDocument(db, key, revision), {
		account, key, revision, attempt, pending: true,
		recoverAfter: 0, workLease: null, workUntil: 0, dispatchLease: null, failures: 0
	});
}

/** Seed one analysis with the current prompt for accounts that already have saved work. */
export async function refreshSessionAnalysis(account: string) {
	const db = getFirestore();
	const key = recommendationJobKey(account);
	const ref = recommendationDocument(db, key);
	const existing = (await ref.get()).data() as RecommendationState | undefined;
	if (existing?.analysisVersion === sessionAnalysisVersion) return null;
	const learner = learnerDocument(db, account);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(ref)).data() as RecommendationState | undefined;
		if (state?.analysisVersion === sessionAnalysisVersion) return null;
		const candidates = state?.latest ? [state.latest] : (await Promise.all(['attempts', 'textCompletions'].map((name) =>
			tx.get(learner.collection(name).orderBy('recordedAt', 'desc').limit(1))))).flatMap(({ docs }) =>
				docs.map((doc) => doc.data() as RecommendationAttempt));
		const latest = candidates.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId))[0];
		if (!latest) return null;
		const revision = 'analysis-' + sessionAnalysisVersion + '-' + latest.attemptId;
		createAnalysisJob(tx, db, key, account, revision, latest);
		tx.set(ref, { revision, latest, pending: true, analysisVersion: sessionAnalysisVersion }, { mergeFields: ['revision', 'latest', 'pending', 'analysisVersion'] });
		return revision;
	});
}

export async function readSessionAnalysis(account: string) {
	const state = (await recommendationDocument(getFirestore(), recommendationJobKey(account)).get()).data() as RecommendationState | undefined;
	return { recommendation: state?.recommendation ?? null, pending: state?.pending ?? false,
		needsRefresh: Boolean(state?.latest && state.analysisVersion !== sessionAnalysisVersion) };
}

export async function readRecommendationState(account: string) {
	const { recommendation, pending } = await readSessionAnalysis(account);
	if (!recommendation?.questionId) return { recommendation: null, pending };
	const { analysis: _analysis, ...visible } = recommendation;
	return { recommendation: visible, pending };
}

export async function askCoachingContext(account: string, problemId: string) {
	const { recommendation } = await readSessionAnalysis(account);
	const analysis = recommendation?.analysis;
	if (!analysis || Date.now() - Date.parse(analysis.covered.to) > 45 * 86_400_000) return undefined;
	const role = adaptiveExercise(problemId)?.role;
	const edge = 'profile' in analysis ? analysis.profile.growthEdge : analysis.findings.find((finding) =>
		finding.kind === 'next-step' && finding.evidence.some((source) => source.problemId === problemId));
	const relatedObservation = role !== 'check' && role !== 'transfer' && edge?.evidence.some((source) => source.problemId === problemId)
		? edge.observation : undefined;
	return { approach: analysis.coaching, ...(relatedObservation && { relatedObservation }) };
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
