import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import { runPracticeRecommendation } from '../../workflows/practice-recommendation.js';
import { claimDispatch, finishDispatch, hasDurableAdmission } from './recommendation-store.js';

export async function dispatchRecommendation(key: string, revision: string) {
	const claim = await claimDispatch(key, revision);
	if (!claim) {
		if (await hasDurableAdmission(key, revision)) return;
		throw new Error('Recommendation admission pending.');
	}
	const { lease, dispatchId } = claim;
	let accepted = false;
	try {
		// This hook is acquired atomically on admission, including ambiguous network retries.
		await start(runPracticeRecommendation, [key, revision], {
			experimental_hook: { token: 'bio-analysis-' + key + '-' + dispatchId }
		});
		accepted = true;
	} catch (error) {
		accepted = HookConflictError.is(error);
		if (!accepted) console.warn('BIO recommendation admission failed', { trace: revision.slice(0, 8) });
	} finally {
		await finishDispatch(key, revision, lease, accepted);
	}
	if (!accepted) throw new Error('Recommendation admission unavailable.');
	console.info('BIO recommendation admitted', { trace: revision.slice(0, 8) });
}
