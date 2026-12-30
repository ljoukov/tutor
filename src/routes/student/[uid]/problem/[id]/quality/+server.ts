import { json } from '@sveltejs/kit';
import { getVercelOidcToken } from '@vercel/oidc';
import { readQualityDetail } from '#lib/server/quality-detail.js';
import { qualityDetailRequest } from '#lib/server/quality-detail-request.js';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import { supervisorStudent } from '#lib/server/supervisor-reports.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const missing = () => json({ error: 'not_found' }, { status: 404, headers });
const unavailable = () => json({ error: 'unavailable' }, { status: 503, headers });

const quality: RequestHandler = async ({ locals, params, request, url }) => {
	requireSupervisor(locals.user, url);
	const generate = request.method === 'POST';
	if (generate && request.headers.get('origin') !== url.origin) {
		return json({ error: 'origin' }, { status: 403, headers });
	}
	const input = qualityDetailRequest.safeParse({
		uid: params.uid, problemId: params.id, attemptId: url.searchParams.get('attempt')
	});
	if (!input.success) return json({ error: 'invalid_submission' }, { status: 400, headers });
	const { uid, problemId, attemptId } = input.data;
	try {
		if (!await supervisorStudent(uid)) return missing();
		const state = await readQualityDetail(uid, problemId, attemptId);
		if (!state) return missing();
		if (!generate || state.status !== 'available') return json(state, { headers });

		// Only an explicit request for a saved solution without details reaches the learner site's writer.
		const token = await getVercelOidcToken();
		const result = await fetch('https://bio.eviworld.com/api/quality/details', {
			method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
			body: JSON.stringify(input.data), redirect: 'error', signal: AbortSignal.timeout(110_000)
		});
		if (result.status === 404) return missing();
		if (!result.ok || result.headers.get('content-type')?.split(';')[0] !== 'application/json') return unavailable();
		const value = await result.json();
		if (typeof value?.status !== 'string') return unavailable();
		return json(value, { headers });
	} catch {
		return unavailable();
	}
};

export const GET = quality;
export const POST = quality;
