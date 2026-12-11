import { json } from '@sveltejs/kit';
import { activeActivitySeconds, type ActivityTimeDay } from '#lib/activity/time-summary.js';
import { progressAccountHeader } from '#lib/progress/model.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
function failure(error: string, status: number) { return json({ error }, { headers, status }); }

export const GET: RequestHandler = async ({ locals, request }) => {
	if (supervisorMode) return failure('not_found', 404);
	if (!locals.user) return failure('signed_out', 401);
	if (request.headers.get(progressAccountHeader) !== locals.user.id) return failure('account_changed', 409);
	if (!isFirestoreConfigured()) return failure('unavailable', 503);
	try {
		const records = await learnerDocument(getFirestore(), locals.user.id).collection('activityDays').select('seconds').get();
		const days: ActivityTimeDay[] = records.docs.map((doc) => ({
			date: doc.id, activeSeconds: activeActivitySeconds(doc.get('seconds'))
		}));
		return json({ days }, { headers });
	} catch (error) {
		const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
		console.error('Firestore activity summary read failed', typeof code === 'number' ? code : 'unavailable');
		return failure('unavailable', 503);
	}
};
