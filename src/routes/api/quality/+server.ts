import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { progressAccountHeader } from '#lib/progress/model.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readSolutionQuality } from '#lib/server/solution-quality.js';
import type { RequestHandler } from './$types';

const cache = { 'cache-control': 'private, no-store' };

export const GET: RequestHandler = async ({ locals, request, url }) => {
	const account = locals.user?.id;
	if (!account) return json({ error: 'signed_out' }, { status: 401, headers: cache });
	if (request.headers.get(progressAccountHeader) !== account) return json({ error: 'account_changed' }, { status: 409, headers: cache });
	const id = z.uuid().safeParse(url.searchParams.get('attempt'));
	if (!id.success) return json({ error: 'invalid_attempt' }, { status: 400, headers: cache });
	if (!isFirestoreConfigured()) return json({ status: 'unavailable' }, { headers: cache });
	try {
		return json(await readSolutionQuality(account, id.data), { headers: cache });
	} catch {
		return json({ error: 'unavailable' }, { status: 503, headers: cache });
	}
};
