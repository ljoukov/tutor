import { capturePracticeFeedback } from './feedback.js';
import { RetryableError } from 'workflow';
import { processRecommendationJob } from '../lib/server/recommendation-worker.js';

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

export async function runPracticeRecommendation(key: string, revision: string) {
	'use workflow';
	await analyseSavedPractice(key, revision);
	await capturePracticeFeedback(key, revision);
}
