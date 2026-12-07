import { json } from '@sveltejs/kit';
import { progressAccountHeader } from '#lib/progress/model.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readRecommendationState, recommendationJobKey, dueRecommendationJobs, refreshSessionAnalysis } from '#lib/server/recommendation-store.js';
import { dispatchRecommendation } from '#lib/server/recommendation-dispatch.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };

export const GET: RequestHandler = async ({ locals, request }) => {
	const account = locals.user?.id;
	if (!account) return json({ error: 'signed_out' }, { status: 401, headers });
	const expected = request.headers.get(progressAccountHeader);
	if (expected !== null && expected !== account) return json({ error: 'account_changed' }, { status: 409, headers });
	if (!isFirestoreConfigured()) return json({ error: 'unconfigured' }, { status: 503, headers });
	try {
		const key = recommendationJobKey(account);
		const [state, due, refresh] = await Promise.all([readRecommendationState(account), dueRecommendationJobs(key), refreshSessionAnalysis(account)]);
		if (refresh && !due.includes(refresh)) due.push(refresh);
		// A fresh tab can recover all this account's orphaned admissions, including
		// older offline arrivals, while still showing the last completed result.
		await Promise.allSettled(due.map((revision) => dispatchRecommendation(key, revision)));
		return json({ ...state, pending: Boolean(refresh) || state.pending }, { headers });
	} catch {
		return json({ error: 'unavailable' }, { status: 503, headers });
	}
};
