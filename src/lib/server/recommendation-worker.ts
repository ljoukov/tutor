import { textProblemsForQuestion } from '#lib/curriculum/text-problems.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import { recommendationScope, type RecommendationEvidence } from '#lib/progress/recommendation.js';
import type { TextCompletion } from '#lib/progress/text-completion.js';
import { readProgress } from './progress-store.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { recommendationActivity } from './recommendation-activity.js';
import { recentAskEvidence } from './recent-ask-evidence.js';
import { analyzePractice, fallbackRecommendation } from './recommendation-analysis.js';
import { claimRecommendationWork, recommendationDocument, saveRecommendationResult } from './recommendation-store.js';

export async function processRecommendationJob(key: string, revision: string, analyze = analyzePractice) {
	const claim = await claimRecommendationWork(key, revision);
	if (claim === 'busy' || claim === 'finished') return claim;
	const { state, lease } = claim;
	const trace = revision.slice(0, 8);
	try {
		const learner = learnerDocument(getFirestore(), state.account);
		const [progress, recent, recentText, conversations, current, activity] = await Promise.all([
			readProgress(state.account),
			learner.collection('attempts').orderBy('recordedAt', 'desc').limit(20).get(),
			learner.collection('textCompletions').orderBy('recordedAt', 'desc').limit(6).get(),
			recentAskEvidence(state.account, recommendationScope(state.attempt)),
			recommendationDocument(getFirestore(), key).get(),
			recommendationActivity(state.account, state.attempt.utcOffsetMinutes)
		]);
		const evidence: RecommendationEvidence = {
			attempt: state.attempt, progress, recentAttempts: recent.docs.map((d) => d.data() as PracticeAttempt),
			recentText: recentText.docs.map((doc) => doc.data() as TextCompletion),
			conversations, activity, previous: current.get('recommendation')
		};
		let result;
		try {
			result = await analyze(evidence);
		} catch {
			if (state.failures < 2) throw new Error('Analysis unavailable');
			result = fallbackRecommendation(evidence);
		}
		const questionId = result.picks[0] ?? null;
		const submitted = state.attempt;
		const committed = await saveRecommendationResult(key, revision, lease, {
			...result, basedOnAttemptId: submitted.attemptId, questionId,
			...('kind' in submitted && {
				basedOnTextAt: submitted.recordedAt,
				...(submitted.grade && { basedOnTextVerdict: submitted.grade.verdict }),
				relatedToText: Boolean(questionId && textProblemsForQuestion(questionId).some(({ id }) => id === submitted.questionId))
			}),
			reason: result.rationale, updatedAt: new Date().toISOString()
		});
		if (committed) console.info('BIO recommendation completed', { trace, source: result.source, picks: result.picks.length, conversations: conversations.length });
		return committed ? 'completed' : 'finished';
	} catch {
		const current = await saveRecommendationResult(key, revision, lease);
		if (!current) return 'finished';
		console.warn('BIO recommendation retry', { trace, attempt: state.failures + 1 });
		throw new Error('Recommendation temporarily unavailable.');
	}
}
