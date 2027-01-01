import { readWrittenResults } from './written-results.js';
import type { ActivityEvent } from '#lib/activity/types.js';
import { findQuestion } from '#lib/curriculum/index.js';
import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import { textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import { recommendationScope, type RecommendationEvidence } from '#lib/progress/recommendation.js';
import type { TextCompletion } from '#lib/progress/text-completion.js';
import { readProgress } from './progress-store.js';
import { logFailure } from './failure-log.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { readPaperResults } from './paper-results.js';
import { recommendationActivity } from './recommendation-activity.js';
import { recentAskEvidence } from './recent-ask-evidence.js';
import { analyzePractice, fallbackRecommendation, reviewAttempts } from './recommendation-analysis.js';
import { claimRecommendationWork, recommendationDocument, saveRecommendationResult } from './recommendation-store.js';
import { createSessionArchive } from './session-archive.js';

export async function processRecommendationJob(key: string, revision: string, analyze = analyzePractice) {
	const claim = await claimRecommendationWork(key, revision);
	if (claim === 'busy' || claim === 'finished') return claim;
	const { state, lease } = claim;
	const trace = revision.slice(0, 8);
	try {
		const learner = learnerDocument(getFirestore(), state.account);
		const [progress, recent, recentText, conversations, current, activity, legacyText, events, paperResults, writtenResults] = await Promise.all([
			readProgress(state.account),
			learner.collection('attempts').orderBy('recordedAt', 'desc').limit(43).get(),
			learner.collection('textAttempts').orderBy('recordedAt', 'desc').limit(16).get(),
			recentAskEvidence(state.account, recommendationScope(state.attempt)),
			recommendationDocument(getFirestore(), key).get(),
			recommendationActivity(state.account, state.attempt.utcOffsetMinutes),
			learner.collection('textCompletions').orderBy('recordedAt', 'desc').limit(16).get(),
			learner.collection('activityEvents').orderBy('at', 'desc').limit(220)
				.select('id','at','kind','resource','outcome','cases','failedCases').get(),
			readPaperResults(state.account), readWrittenResults(state.account)
		]);
		const recentAttempts = reviewAttempts(progress, state.attempt, recent.docs.map(doc => doc.data() as PracticeAttempt));
		const ids = recentAttempts.slice(0, 16).map(item => item.attemptId);
		const snapshots = ids.length ? await learner.firestore.getAll(...ids.map(id => learner.collection('submissionCode').doc(id))) : [];
		const texts = new Map([...recentText.docs, ...legacyText.docs].map((doc) => {
			const completion = doc.data() as TextCompletion;
			return [completion.attemptId, completion] as const;
		}));
		const evidence: RecommendationEvidence = {
			attempt: state.attempt, progress, recentAttempts,
			recentText: [...texts.values()].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)).slice(0, 16),
			writtenResults: writtenResults ?? [],
			paperEvidence: paperResults?.map(({ year, endedAt, score, maximum, questions, exposure, paused }) =>
				({ year, endedAt, score, maximum, exposure, paused, questions })) ?? null,
			submittedCode: new Map(snapshots.filter((doc) => doc.exists).map((doc) => [doc.id, doc.data() as WorkSnapshot])),
			conversations, activity, recentEvaluations: events.docs.flatMap((doc) => {
				const { id, at, kind, resource, outcome, cases, failedCases } = doc.data() as ActivityEvent;
				const questionId = resource?.replace(/^practice:/u, '');
				return questionId && findQuestion(questionId) && outcome && (kind === 'run' || kind === 'submit')
					? [{ id, questionId, at, kind, outcome, cases, failedCases }] : [];
			}).slice(0, 45), previous: current.get('recommendation')
		};
		let result;
		try {
			result = await analyze(evidence, undefined, createSessionArchive(learner));
		} catch (error) {
			logFailure('recommendation.analyze', error);
			if (state.failures < 2) throw new Error('Analysis unavailable');
			result = fallbackRecommendation(evidence);
		}
		const questionId = result.picks[0] ?? null;
		const submitted = state.attempt;
		const relatedPicks = 'kind' in submitted
			? result.picks.filter((pick) => textProblemsForQuestion(pick).some(({ id }) => id === submitted.questionId))
			: [];
		const committed = await saveRecommendationResult(key, revision, lease, {
			...result, basedOnAttemptId: submitted.attemptId, questionId,
			...('kind' in submitted && {
				basedOnTextAt: submitted.recordedAt,
				...(submitted.grade && { basedOnTextVerdict: submitted.grade.verdict }),
				relatedToText: Boolean(questionId && relatedPicks.includes(questionId)), relatedPicks
			}),
			reason: result.rationale, updatedAt: new Date().toISOString()
		});
		if (committed) console.info('BIO recommendation completed', { trace, source: result.source, picks: result.picks.length, conversations: conversations.length });
		return committed ? 'completed' : 'finished';
	} catch (error) {
		logFailure('recommendation.worker', error);
		const current = await saveRecommendationResult(key, revision, lease);
		if (!current) return 'finished';
		console.warn('BIO recommendation retry', { trace, attempt: state.failures + 1 });
		throw new Error('Recommendation temporarily unavailable.');
	}
}
