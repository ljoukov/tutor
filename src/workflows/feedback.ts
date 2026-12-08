import { RetryableError } from 'workflow';
import { extractStudentFeedback, summarizeStudentFeedback } from '../lib/server/feedback-store.js';
import { analysisJobDocument } from '../lib/server/recommendation-store.js';
import { getFirestore } from '../lib/server/firestore.js';

export async function captureFeedback(account: string) {
	'use step';
	try {
		await capture(account);
	} catch {
		throw new RetryableError('Feedback extraction temporarily unavailable.', { retryAfter: '20s' });
	}
}
captureFeedback.maxRetries = 3;

export async function capturePracticeFeedback(key: string, revision: string) {
	'use step';
	try {
		const account = (await analysisJobDocument(getFirestore(), key, revision).get()).get('account');
		if (typeof account === 'string') await capture(account);
	} catch {
		// Saving an exercise recommendation does not depend on feedback extraction.
		console.warn('BIO feedback extraction deferred.');
	}
}
capturePracticeFeedback.maxRetries = 0;

async function capture(account: string) {
	for (let i = 0; i < 3; i++) {
		if (await extractStudentFeedback(account) !== 'more') break;
	}
}

async function summarizeFeedbackBatch() {
	'use step';
	try {
		return await summarizeStudentFeedback();
	} catch {
		throw new RetryableError('Feedback synthesis temporarily unavailable.', { retryAfter: '20s' });
	}
}
summarizeFeedbackBatch.maxRetries = 2;

export async function runFeedbackSummary() {
	'use workflow';
	for (let batch = 0; batch < 8; batch++) {
		if (await summarizeFeedbackBatch() !== 'complete') break;
	}
}
