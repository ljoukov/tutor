import { json } from '@sveltejs/kit';
import { progressAccountHeader } from '#lib/progress/model.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { problemTimeResource, readProblemTime } from '#lib/server/problem-time-store.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
function failure(error: string, status: number) { return json({ error }, { headers, status }); }

export const GET: RequestHandler = async ({ request, locals, url }) => {
	if (supervisorMode) return failure('not_found', 404);
	if (!locals.user) return failure('signed_out', 401);
	if (request.headers.get(progressAccountHeader) !== locals.user.id) return failure('account_changed', 409);
	const question = problemTimeResource(url.searchParams.get('questionId'));
	if (!question) return failure('unknown_problem', 404);
	const dayValues = url.searchParams.getAll('day');
	if (dayValues.length > 8 || dayValues.some((value) => !/^\d{1,6}$/.test(value))) return failure('invalid_day', 400);
	if (!isFirestoreConfigured()) return failure('unavailable', 503);
	const days = Array.from(new Set(dayValues.map(Number)));
	try {
		return json(await readProblemTime(locals.user.id, question, days), { headers });
	} catch (err) {
		const code = err && typeof err === 'object' && 'code' in err ? err.code : undefined;
		console.error('Firestore problem time read failed', typeof code === 'number' ? code : 'unavailable');
		return failure('unavailable', 503);
	}
};
