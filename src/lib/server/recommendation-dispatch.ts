import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import { runPracticeRecommendation } from '../../workflows/practice-recommendation.js';
import { logFailure } from './failure-log.js';
import { claimDispatch, finishDispatch, hasDurableAdmission } from './recommendation-store.js';

export async function dispatchRecommendation(key: string, revision: string) {
	const claim = await claimDispatch(key, revision);
	if (!claim) {
		if (await hasDurableAdmission(key, revision)) return;
		throw new Error('Recommendation admission pending.');
	}
	const { lease, dispatchId, qualityOnly } = claim;
	let accepted = false;
	try {
		// This hook is acquired atomically on admission, including ambiguous network retries.
		await start(runPracticeRecommendation, [key, revision, qualityOnly], {
			experimental_hook: { token: 'bio-analysis-' + key + '-' + dispatchId }
		});
		accepted = true;
	} catch (error) {
		accepted = HookConflictError.is(error);
		if (!accepted) logFailure(qualityOnly ? 'quality.dispatch' : 'recommendation.dispatch', error);
	} finally {
		await finishDispatch(key, revision, lease, accepted);
	}
	if (!accepted) {
		// A deferred grade must not cause the browser to resend a committed receipt.
		if (qualityOnly) return;
		throw new Error('Recommendation admission unavailable.');
	}
	console.info('BIO recommendation admitted', { trace: revision.slice(0, 8) });
}
