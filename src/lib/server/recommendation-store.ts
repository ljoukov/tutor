import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, type Firestore, type Transaction, type DocumentReference } from '@google-cloud/firestore';
import { curriculumVersion, isRoundCheck } from '#lib/curriculum/round-one/index.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import type { RecentDraft } from '#lib/progress/recommendations.svelte.js';
import type { RecommendationAttempt, TextGrade } from '#lib/progress/text-completion.js';
import { sessionAnalysisVersion, type SessionAnalysis } from '#lib/progress/session-analysis.js';
import type { PracticeRecommendation } from '#lib/progress/recommendation.js';
import { logFailure } from './failure-log.js';
import { getFirestore, learnerDocument } from './firestore.js';

export interface SavedRecommendation extends PracticeRecommendation {
	curriculumVersion: string;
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
	curriculumVersion?: string;
	analysisVersion?: number;
	revision: string;
	latest: RecommendationAttempt;
	pending: boolean;
	recommendation?: SavedRecommendation;
	previousAssessment?: { analysis: SessionAnalysis; updatedAt: string };
}

interface AnalysisJob {
	account: string;
	key: string;
	revision: string;
	attempt: RecommendationAttempt;
	pending: boolean;
	queuedAt?: number;
	admitted?: boolean;
	dispatchId?: string;
	qualityPending?: boolean;
	qualityIncomplete?: boolean;
	qualityUntil?: number;
	recoverAfter?: number;
	workLease?: string | null;
	workUntil?: number;
	failures: number;
	recommendation?: SavedRecommendation;
}

export const recommendationJobKey = (account: string) => createHash('sha256').update(account).digest('hex');
const qualityWindow = 6 * 60_000;

export function recommendationDocument(db: Firestore, key: string) {
	return db.collection('tutorPracticeRecommendations').doc(key);
}

export function analysisJobDocument(db: Firestore, key: string, revision: string) {
	return recommendationDocument(db, key).collection('jobs').doc(revision);
}

/** Older accounts may not have a recommendation header or a written attempt history. */
async function latestSubmission(learner: DocumentReference, tx?: Transaction) {
	const rows = await Promise.all(['attempts', 'textAttempts', 'textCompletions'].map((name) => {
		const query = learner.collection(name).orderBy('recordedAt', 'desc').limit(1);
		return tx ? tx.get(query) : query.get();
	}));
	return rows.flatMap(({ docs }) => docs.map((doc) => doc.data() as RecommendationAttempt))
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId))[0];
}

/** Atomically add the submission's outbox item alongside its progress receipt. */
export async function enqueuePracticeAnalysis(
	tx: Transaction, learner: DocumentReference, account: string, submitted: RecommendationAttempt
) {
	const db = learner.firestore;
	const key = recommendationJobKey(account);
	const current = recommendationDocument(db, key);
	const header = (await tx.get(current)).data() as RecommendationState | undefined;
	// Every new submission establishes or updates this header atomically. Once its absence
	// is guarded by tx.get, read old records without locking the ranges being inserted into
	// by concurrent first submissions. A concurrent header creation retries this transaction.
	const latest = header?.latest ?? await latestSubmission(learner);
	const newer = !latest || submitted.recordedAt > latest.recordedAt ||
		(submitted.recordedAt === latest.recordedAt && submitted.attemptId >= latest.attemptId);
	const createJob = (item: RecommendationAttempt) => createAnalysisJob(tx, db, key, account, item.attemptId, item);
	createJob(submitted);
	if (newer || !header) {
		const anchor = newer ? submitted : latest!;
		tx.set(current, { revision: anchor.attemptId, latest: anchor, pending: true, analysisVersion: sessionAnalysisVersion, curriculumVersion }, { mergeFields: ['revision', 'latest', 'pending', 'analysisVersion', 'curriculumVersion'] });
		// Keep the newer legacy work when the first receipt is an older offline submission.
		if (!newer) createJob(anchor);
	}
}

function createAnalysisJob(tx: Transaction, db: Firestore, key: string, account: string, revision: string, attempt: RecommendationAttempt) {
	const queuedAt = Date.now();
	const checkCode = revision !== attempt.attemptId || ('passed' in attempt && attempt.passed);
	tx.create(analysisJobDocument(db, key, revision), {
		account, key, revision, attempt, pending: true, queuedAt,
		...(checkCode && { qualityPending: true, qualityUntil: queuedAt + qualityWindow }),
		...(revision !== attempt.attemptId && { refreshHistory: true }),
		recoverAfter: 0, workLease: null, workUntil: 0, dispatchLease: null, failures: 0
	});
}

function qualityActive(job: AnalysisJob | undefined) {
	return job?.qualityPending === true && (job.qualityUntil ?? 0) > Date.now();
}

// The two workflow branches can finish in either order. Keep the existing
// outbox deadline until the original award completes or its one recovery runs.
function qualityDeadline(job: AnalysisJob) {
	if (job.revision !== job.attempt?.attemptId || !('passed' in job.attempt) || !job.attempt.passed) return;
	if (job.qualityPending || job.qualityIncomplete) return job.qualityUntil || undefined;
}

export async function finishQualityReview(key: string, revision: string, outcome: 'complete' | 'incomplete' | 'retry-later') {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	await db.runTransaction(async tx => {
		const job = (await tx.get(ref)).data() as AnalysisJob | undefined;
		if (!job || job.revision !== revision) return;
		const qualityUntil = outcome === 'retry-later' ? Date.now() + qualityWindow : 0;
		tx.update(ref, {
			qualityPending: false, qualityUntil, qualityIncomplete: outcome !== 'complete',
			...(!job.pending && { recoverAfter: qualityUntil || FieldValue.delete(), dispatchLease: null })
		});
	});
}

function jobStatus(job: AnalysisJob | undefined, now: number): 'queued' | 'running' | 'retrying' | 'stalled' {
	if (!job?.pending) return 'stalled';
	if ((job.workUntil ?? 0) > now) return 'running';
	// A new receipt can be observed between the progress transaction and dispatch.
	if (job.recoverAfter === 0 && (job.queuedAt ?? 0) > now - 30_000) return 'queued';
	if ((job.recoverAfter ?? 0) <= now) return 'stalled';
	return job.failures || job.workLease ? 'retrying' : 'queued';
}

/** Seed a changed prompt automatically, or refresh the latest submission on supervisor request. */
export async function refreshSessionAnalysis(account: string, manual = false) {
	const db = getFirestore();
	const key = recommendationJobKey(account);
	const ref = recommendationDocument(db, key);
	if (!manual) {
		const saved = await ref.get();
		if (saved.get('analysisVersion') === sessionAnalysisVersion && saved.get('curriculumVersion') === curriculumVersion) return null;
	}
	const learner = learnerDocument(db, account);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(ref)).data() as RecommendationState | undefined;
		if (!manual && state?.analysisVersion === sessionAnalysisVersion && state.curriculumVersion === curriculumVersion) return null;
		const latest = await latestSubmission(learner, tx);
		if (!latest) return null;
		if (state?.revision && state.analysisVersion === sessionAnalysisVersion && state.curriculumVersion === curriculumVersion &&
			state.latest?.attemptId === latest.attemptId) {
			const jobRef = analysisJobDocument(db, key, state.revision);
			const job = (await tx.get(jobRef)).data() as AnalysisJob | undefined;
			if (job?.pending) {
				if (jobStatus(job, Date.now()) !== 'stalled') return null;
				// Reuse the receipt but request a new run even if an earlier hook still exists.
				tx.update(jobRef, { queuedAt: Date.now(), recoverAfter: 0, dispatchId: randomUUID(), admitted: false, dispatchLease: null,
					refreshHistory: true, qualityPending: true, qualityUntil: Date.now() + qualityWindow });
				return state.revision;
			}
			if (qualityActive(job)) return null;
		}
		// A distinct revision fences late results and skips the original submission's quality award.
		const revision = 'analysis-' + sessionAnalysisVersion + '-' + randomUUID();
		createAnalysisJob(tx, db, key, account, revision, latest);
		tx.set(ref, { revision, latest, pending: true, analysisVersion: sessionAnalysisVersion, curriculumVersion }, { mergeFields: ['revision', 'latest', 'pending', 'analysisVersion', 'curriculumVersion'] });
		return revision;
	});
}

export type ReviewStatus = 'empty' | 'outdated' | 'fallback' | 'ready' | ReturnType<typeof jobStatus>;

/** Read the current job and header together so completion cannot look like a stalled job. */
export async function readSupervisorReview(account: string) {
	const db = getFirestore();
	const key = recommendationJobKey(account);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(recommendationDocument(db, key))).data() as RecommendationState | undefined;
		const latest = await latestSubmission(learnerDocument(db, account), tx);
		const recommendation = state?.recommendation?.curriculumVersion === curriculumVersion ? state.recommendation : undefined;
		const version: number | undefined = recommendation?.analysis?.version;
		// The recommendation can finish before the parallel quality step.
		const job = state?.revision
			? (await tx.get(analysisJobDocument(db, key, state.revision))).data() as AnalysisJob | undefined : undefined;
		let status: ReviewStatus;
		if (!latest) status = 'empty';
		else if (state?.analysisVersion !== sessionAnalysisVersion || state.curriculumVersion !== curriculumVersion || state.latest?.attemptId !== latest.attemptId) status = 'outdated';
		else if (state.pending) status = jobStatus(job, Date.now());
		else if (recommendation?.basedOnAttemptId !== latest.attemptId || (version && version !== sessionAnalysisVersion)) {
			status = 'outdated';
		} else status = recommendation.analysis ? 'ready' : 'fallback';
		// Linked evidence has the same shape since version 9. Keep it visible during refresh.
		const saved = state?.recommendation?.analysis ? state.recommendation : state?.previousAssessment;
		const savedVersion: number | undefined = saved?.analysis?.version;
		const assessment = savedVersion !== undefined && savedVersion >= 9 && savedVersion <= sessionAnalysisVersion ? saved?.analysis : undefined;
		const assessmentAt = assessment && saved ? saved.updatedAt : null;
		const current = status !== 'stalled' && status !== 'outdated' && status !== 'empty';
		const qualityPending = current && qualityActive(job);
		const qualityIncomplete = current && !qualityPending && Boolean(job?.qualityIncomplete || job?.qualityPending);
		return { status, latestAt: latest?.recordedAt ?? null, recommendation, assessment, assessmentAt, qualityPending, qualityIncomplete };
	}, { readOnly: true });
}

export async function readSessionAnalysis(account: string) {
	const state = (await recommendationDocument(getFirestore(), recommendationJobKey(account)).get()).data() as RecommendationState | undefined;
	const saved = state?.recommendation?.curriculumVersion === curriculumVersion ? state.recommendation : undefined;
	const recommendation = saved ? {
		...saved, analysis: saved.analysis?.version === sessionAnalysisVersion ? saved.analysis : undefined
	} : null;
	return { recommendation, pending: state?.pending ?? false };
}

// Only the pointer crosses the wire. The editor reads the actual draft in its own scope.
async function newestDraft(account: string): Promise<RecentDraft | null> {
	const learner = learnerDocument(getFirestore(), account);
	const { docs: [doc] } = await learner.collection('pythonDrafts').orderBy('updatedAt', 'desc')
		.select('updatedAt', 'code').limit(1).get();
	if (!doc || !doc.get('code')?.trim()) return null;
	const [questionId, scope] = doc.id.split(':');
	if (scope !== 'practice' && scope !== 'check' && scope !== 'transfer') return null;
	return { questionId, assessment: scope === 'practice' ? null : scope, updatedAt: doc.get('updatedAt') };
}

export async function readRecommendationState(account: string) {
	const [{ recommendation, pending }, recentDraft] = await Promise.all([
		readSessionAnalysis(account), newestDraft(account).catch(error => {
			logFailure('recommendation.draft', error);
			return null;
		})
	]);
	if (!recommendation?.questionId) return { recommendation: null, pending, recentDraft };
	const { analysis: _analysis, ...visible } = recommendation;
	return { recommendation: visible, pending, recentDraft };
}

export async function askCoachingContext(account: string, problemId: string) {
	const { recommendation } = await readSessionAnalysis(account);
	const analysis = recommendation?.analysis;
	if (!analysis || Date.now() - Date.parse(analysis.covered.to) > 45 * 86_400_000) return undefined;
	const role = adaptiveExercise(problemId)?.role;
	const observation = analysis.observation;
	const observedHere = observation?.evidence.some(source => source.problemId === problemId);
	if (!observedHere && analysis.nextCheck?.questionId !== problemId) return undefined;
	const relatedObservation = observedHere && !isRoundCheck(problemId) && role !== 'check' && role !== 'transfer'
		? observation?.text : undefined;
	return { approach: analysis.coaching, ...(relatedObservation && { relatedObservation }) };
}

export async function claimDispatch(key: string, revision: string) {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	return db.runTransaction(async (tx) => {
		const state = (await tx.get(ref)).data() as AnalysisJob | undefined;
		const now = Date.now();
		if (!state || (state.recoverAfter ?? 0) > now || (state.workUntil ?? 0) > now) return null;
		const qualityOnly = !state.pending;
		if (qualityOnly && (state.recoverAfter === undefined || (qualityDeadline(state) ?? Infinity) > now)) return null;
		const lease = randomUUID();
		// Retain the same hook for ambiguous retries. An admitted run that exceeded
		// its recovery deadline needs a new hook, still guarded by the job's work lease.
		const dispatchId = state.admitted ? randomUUID() : state.dispatchId ?? revision;
		tx.update(ref, { dispatchLease: lease, dispatchId, admitted: false, recoverAfter: now + 30_000,
			...(!qualityOnly && state.qualityPending && { qualityUntil: now + qualityWindow }) });
		return { dispatchId, lease, qualityOnly };
	});
}

export async function finishDispatch(key: string, revision: string, lease: string, accepted: boolean) {
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	await db.runTransaction(async (tx) => {
		const state = await tx.get(ref);
		if (state.get('revision') !== revision || state.get('dispatchLease') !== lease) return;
		if (!state.get('pending')) {
			// Retain the hook on uncertain admission. Once accepted the recovery
			// cannot enqueue another model attempt, even if its worker crashes.
			tx.update(ref, accepted
				? { dispatchLease: null, admitted: true, recoverAfter: FieldValue.delete(), qualityPending: true, qualityUntil: Date.now() + qualityWindow }
				: { dispatchLease: null, recoverAfter: Date.now() + 60_000 });
			return;
		}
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
		tx.update(ref, { admitted: true, dispatchLease: null, workLease: lease, workUntil: until, recoverAfter: until + 60_000 });
		return { lease, state };
	});
}

export async function saveRecommendationResult(key: string, revision: string, lease: string, analyzed?: Omit<SavedRecommendation, 'curriculumVersion'>) {
	const result = analyzed && { ...analyzed, curriculumVersion };
	const db = getFirestore();
	const ref = analysisJobDocument(db, key, revision);
	return db.runTransaction(async (tx) => {
		const current = recommendationDocument(db, key);
		const [state, header] = await tx.getAll(ref, current);
		if (state.get('revision') !== revision || state.get('workLease') !== lease || !state.get('pending')) return false;
		if (result) {
			if (header.get('revision') === revision) {
				const previous = header.get('recommendation') as SavedRecommendation | undefined;
				// Keep the last observation if ranking fell back. Never carry a stale check or
				// use this historical assessment for the learner's current Ask coaching.
				const previousAssessment = result.analysis ? FieldValue.delete() : previous?.analysis && previous.updatedAt ? {
					analysis: { ...previous.analysis, nextCheck: null }, updatedAt: previous.updatedAt
				} : undefined;
				tx.update(current, { recommendation: result, pending: false, ...(previousAssessment && { previousAssessment }) });
			}
			tx.update(ref, {
				pending: false, recommendation: result, workLease: null, workUntil: 0, dispatchLease: null,
				recoverAfter: qualityDeadline(state.data() as AnalysisJob) ?? FieldValue.delete()
			});
		} else {
			tx.update(ref, { workLease: null, workUntil: 0, failures: FieldValue.increment(1), recoverAfter: Date.now() + 65_000 });
		}
		return true;
	});
}
