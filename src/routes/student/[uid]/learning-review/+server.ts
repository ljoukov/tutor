import { json } from '@sveltejs/kit';
import { getVercelOidcToken } from '@vercel/oidc';
import { readProgress } from '#lib/server/progress-store.js';
import { supervisorAnalysis } from '#lib/server/supervisor-analysis.js';
import { supervisorCodeQuality } from '#lib/server/supervisor-code-quality.js';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import { supervisorStudent } from '#lib/server/supervisor-reports.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };

const review: RequestHandler = async ({ params, request, locals, url }) => {
	requireSupervisor(locals.user, url);
	const refresh = request.method === 'POST';
	if (refresh && request.headers.get('origin') !== url.origin) {
		return json({ error: 'origin' }, { status: 403, headers });
	}
	try {
		const { uid } = params;
		if (!await supervisorStudent(uid)) return json({ error: 'not_found' }, { status: 404, headers });
		if (refresh) {
			// The supervisor project has read-only access. Only the learner site writes and starts workflows.
			const token = await getVercelOidcToken();
			const result = await fetch('https://bio.eviworld.com/api/recommendations/refresh', {
				method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
				body: JSON.stringify({ uid }), redirect: 'error', signal: AbortSignal.timeout(12_000)
			});
			if (!result.ok) return json({ error: 'start_failed' }, { status: 503, headers });
		}
		const progress = readProgress(uid, { repairLegacy: false }).catch(() => null);
		const analysis = await supervisorAnalysis(uid, progress);
		const quality = analysis.qualityPending ? undefined : await supervisorCodeQuality(uid, progress).catch(() => null);
		return json({ ...analysis, quality }, { headers });
	} catch {
		return json({ error: 'unavailable' }, { status: 503, headers });
	}
};

export const GET = review;
export const POST = review;
