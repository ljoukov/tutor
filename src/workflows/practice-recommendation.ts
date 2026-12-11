import { capturePracticeFeedback } from './feedback.js';
import { getStepMetadata, RetryableError } from 'workflow';
import { processRecommendationJob } from '../lib/server/recommendation-worker.js';
import { analysisJobDocument } from '../lib/server/recommendation-store.js';
import { getFirestore } from '../lib/server/firestore.js';
import { rateSolution } from '../lib/server/solution-quality.js';

async function analyseSavedPractice(key: string, revision: string) {
	'use step';
	try {
		const result = await processRecommendationJob(key, revision);
		if (result === 'busy') throw new RetryableError('Analysis lease active.', { retryAfter: '60s' });
	} catch (error) {
		if (RetryableError.is(error)) throw error;
		// The Workflow dashboard receives no conversation content or identifying metadata.
		throw new RetryableError('Analysis temporarily unavailable.', { retryAfter: '15s' });
	}
}

analyseSavedPractice.maxRetries = 8;

async function reviewSolutionQuality(key: string, revision: string) {
	'use step';
	const { attempt, maxAttempts } = getStepMetadata();
	try {
		const job = (await analysisJobDocument(getFirestore(), key, revision).get()).data();
		if (!job || job.attempt?.attemptId !== revision || job.attempt.passed !== true) return;
		const result = await rateSolution(job.account, revision, attempt >= maxAttempts);
		if (result === 'busy') throw new RetryableError('Quality review lease active.', { retryAfter: '45s' });
	} catch (error) {
		if (RetryableError.is(error)) throw error;
		throw new RetryableError('Quality review temporarily unavailable.', { retryAfter: '10s' });
	}
}
reviewSolutionQuality.maxRetries = 2;

export async function runPracticeRecommendation(key: string, revision: string) {
	'use workflow';
	await Promise.all([
		reviewSolutionQuality(key, revision),
		analyseSavedPractice(key, revision).then(() => capturePracticeFeedback(key, revision))
	]);
}
