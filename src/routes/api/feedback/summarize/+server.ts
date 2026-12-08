import { json } from '@sveltejs/kit';
import { start } from 'workflow/api';
import { isFeedbackSupervisor } from '#lib/server/feedback-authorization.js';
import { feedbackItems, feedbackSummaryStatus } from '#lib/server/feedback-store.js';
import { getFirestore } from '#lib/server/firestore.js';
import { runFeedbackSummary } from '../../../../workflows/feedback.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
export const POST: RequestHandler = async ({ request }) => {
	const token = /^Bearer (\S+)$/u.exec(request.headers.get('authorization') ?? '')?.[1];
	if (!await isFeedbackSupervisor(token)) return json({ error: 'forbidden' }, { status: 403, headers });
	try {
		const db = getFirestore();
		const [state, available] = await Promise.all([
			feedbackSummaryStatus(db).get(), feedbackItems(db).where('themeId', '==', null).limit(1).get()
		]);
		if ((state.get('until') ?? 0) > Date.now()) return json({ status: 'running' }, { status: 202, headers });
		if (available.empty) return json({ status: 'empty' }, { headers });
		await start(runFeedbackSummary, []);
		return json({ status: 'queued' }, { status: 202, headers });
	} catch {
		return json({ error: 'unavailable' }, { status: 503, headers });
	}
};
