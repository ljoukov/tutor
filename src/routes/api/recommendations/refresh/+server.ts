import { json } from '@sveltejs/kit';
import { readJson } from '#lib/server/json-body.js';
import { dispatchRecommendation } from '#lib/server/recommendation-dispatch.js';
import { recommendationJobKey, refreshSessionAnalysis } from '#lib/server/recommendation-store.js';
import { isSupervisorProject } from '#lib/server/supervisor-authorization.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };

export const POST: RequestHandler = async ({ request }) => {
	const token = /^Bearer (\S+)$/u.exec(request.headers.get('authorization') ?? '')?.[1];
	if (!await isSupervisorProject(token)) return json({ error: 'forbidden' }, { status: 403, headers });
	const uid = (await readJson(request, 512) as { uid?: unknown } | null)?.uid;
	if (typeof uid !== 'string' || !/^[\w-]{1,128}$/u.test(uid)) {
		return json({ error: 'invalid_student' }, { status: 400, headers });
	}
	try {
		const revision = await refreshSessionAnalysis(uid, true);
		if (revision) await dispatchRecommendation(recommendationJobKey(uid), revision);
		return new Response(null, { status: revision ? 202 : 204, headers });
	} catch {
		return json({ error: 'unavailable' }, { status: 503, headers });
	}
};
