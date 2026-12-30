import { capturePracticeFeedback } from './feedback.js';
import { getStepMetadata, RetryableError } from 'workflow';
import { processRecommendationJob } from '../lib/server/recommendation-worker.js';
import { analysisJobDocument, finishQualityReview } from '../lib/server/recommendation-store.js';
import { logFailure } from '../lib/server/failure-log.js';
import { getFirestore } from '../lib/server/firestore.js';
import { fillCodeQuality, rateSolution } from '../lib/server/solution-quality.js';

async function analyseSavedPractice(key: string, revision: string) {
	'use step';
	try {
		const result = await processRecommendationJob(key, revision);
		if (result === 'busy') throw new RetryableError('Analysis lease active.', { retryAfter: '60s' });
	} catch (error) {
		if (RetryableError.is(error)) throw error;
		logFailure('recommendation.workflow', error);
		// The Workflow dashboard receives no conversation content or identifying metadata.
		throw new RetryableError('Analysis temporarily unavailable.', { retryAfter: '15s' });
	}
}

analyseSavedPractice.maxRetries = 8;

async function reviewSolutionQuality(key: string, revision: string, recovery: boolean) {
	'use step';
	const { attempt, maxAttempts } = getStepMetadata();
	try {
		const ref = analysisJobDocument(getFirestore(), key, revision);
		const job = (await ref.get()).data();
		if (!job || (!job.qualityPending && !recovery)) return;
		let outcome: 'complete' | 'incomplete' | 'retry-later' = 'complete';
		// A recovered original job still owes its award. Rescoring history never awards gems.
		if (job.attempt?.attemptId === revision && job.attempt.passed === true) {
			const result = await rateSolution(job.account, revision, recovery ? 'recovery' : attempt >= maxAttempts);
			if (result === 'busy') throw new RetryableError('Quality review lease active.', { retryAfter: '45s' });
			if (result === 'retry-later') outcome = result;
			else if (result === 'unavailable') outcome = 'incomplete';
		}
		if (job.refreshHistory && !recovery) {
			try {
				await fillCodeQuality(job.account);
			} catch (error) {
				if (attempt < maxAttempts) throw error;
				if (outcome === 'complete') outcome = 'incomplete';
				logFailure('quality.history-refresh', error);
			}
		}
		await finishQualityReview(key, revision, outcome);
	} catch (error) {
		if (RetryableError.is(error)) throw error;
		logFailure('quality.workflow', error);
		throw new RetryableError('Quality review temporarily unavailable.', { retryAfter: '10s' });
	}
}
reviewSolutionQuality.maxRetries = 2;

export async function runPracticeRecommendation(key: string, revision: string, qualityOnly = false) {
	'use workflow';
	if (qualityOnly) return reviewSolutionQuality(key, revision, true);
	await Promise.all([
		reviewSolutionQuality(key, revision, false),
		analyseSavedPractice(key, revision).then(() => capturePracticeFeedback(key, revision))
	]);
}
