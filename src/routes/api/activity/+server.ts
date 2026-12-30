import { json } from '@sveltejs/kit';
import { progressAccountHeader } from '#lib/progress/model.js';
import { parseActivityBatch, writeActivity } from '#lib/server/activity-store.js';
import { queueCloudLog } from '#lib/server/cloud-logging.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readJson } from '#lib/server/json-body.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
function failure(error: string, status: number) { return json({ error }, { headers, status }); }

function rejected(reason: 'body_too_large' | 'invalid_activity' | 'unavailable', status: number, errorCode?: unknown) {
	const payload = { message: 'BIO activity upload rejected', reason, status,
		...(typeof errorCode === 'number' && Number.isSafeInteger(errorCode) && { errorCode }),
		region: process.env.VERCEL_REGION, revision: process.env.VERCEL_GIT_COMMIT_SHA };
	console.warn(JSON.stringify(payload));
	queueCloudLog('bio-activity', 'WARNING', payload, () => console.warn('BIO activity Cloud Logging write failed.'));
	return failure(reason, status);
}

export const POST: RequestHandler = async ({ request, locals, url }) => {
	if (supervisorMode) return failure('not_found', 404);
	if (!locals.user) return failure('signed_out', 401);
	if (request.headers.get('origin') !== url.origin) return failure('origin', 403);
	if (request.headers.get(progressAccountHeader) !== locals.user.id) return failure('account_changed', 409);
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return failure('content_type', 415);
	if (!isFirestoreConfigured()) return rejected('unavailable', 503);
	const maxBytes = 50 * 1024;
	if (Number(request.headers.get('content-length')) > maxBytes) return rejected('body_too_large', 413);
	const batch = parseActivityBatch(await readJson(request, maxBytes));
	// Navigation can interrupt an in-flight upload. The outbox retries it on
	// the next page, so do not classify a partial request as invalid telemetry.
	if (!batch && request.signal.aborted) return failure('upload_interrupted', 408);
	if (!batch) return rejected('invalid_activity', 400);
	try {
		await writeActivity(locals.user, batch);
		return json({ ok: true }, { headers });
	} catch (err) {
		const code = err && typeof err === 'object' && 'code' in err ? err.code : undefined;
		return rejected('unavailable', 503, code);
	}
};
