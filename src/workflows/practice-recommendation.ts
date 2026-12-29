import { capturePracticeFeedback } from './feedback.js';
import { getStepMetadata, RetryableError } from 'workflow';
import { processRecommendationJob } from '../lib/server/recommendation-worker.js';
import { analysisJobDocument } from '../lib/server/recommendation-store.js';
import { getFirestore } from '../lib/server/firestore.js';
import { fillCodeQuality, rateSolution } from '../lib/server/solution-quality.js';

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
		const ref = analysisJobDocument(getFirestore(), key, revision);
		const job = (await ref.get()).data();
		if (!job) return;
		let qualityIncomplete = false;
		// A recovered original job still owes its award. Rescoring history never awards gems.
		if (job.attempt?.attemptId === revision && job.attempt.passed === true) {
			const result = await rateSolution(job.account, revision, attempt >= maxAttempts);
			if (result === 'busy') throw new RetryableError('Quality review lease active.', { retryAfter: '45s' });
			qualityIncomplete = result === 'unavailable';
		}
		if (job.refreshHistory && job.qualityPending) {
			try {
				await fillCodeQuality(job.account);
			} catch (error) {
				if (attempt < maxAttempts) throw error;
				qualityIncomplete = true;
				console.warn('Code quality history refresh incomplete.');
			}
		}
		if (job.qualityPending) await ref.update({ qualityPending: false, qualityUntil: 0, qualityIncomplete });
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
