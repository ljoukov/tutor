import { streamReview } from '#lib/server/review-response.js';
import { retryRevisionHeader, reviewStreamType } from '#lib/supervisor/review-stream.js';
import { logFailure } from '#lib/server/failure-log.js';
import { json } from '@sveltejs/kit';
import { readJson } from '#lib/server/json-body.js';
import { generateQualityDetail } from '#lib/server/quality-detail.js';
import { qualityDetailRequest } from '#lib/server/quality-detail-request.js';
import { isSupervisorProject } from '#lib/server/supervisor-authorization.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };

export const POST: RequestHandler = async ({ request }) => {
	const token = /^Bearer (\S+)$/u.exec(request.headers.get('authorization') ?? '')?.[1];
	if (!await isSupervisorProject(token)) return json({ error: 'forbidden' }, { status: 403, headers });
	const input = qualityDetailRequest.safeParse(await readJson(request, 1024));
	if (!input.success) return json({ error: 'invalid_submission' }, { status: 400, headers });
	const { uid, problemId, attemptId } = input.data;
	if (request.headers.get('accept') === reviewStreamType) {
		const retry = request.headers.get(retryRevisionHeader) === '1';
		return streamReview(show => generateQualityDetail(uid, problemId, attemptId, undefined, show, retry));
	}
	try {
		const state = await generateQualityDetail(uid, problemId, attemptId);
		if (!state) return json({ error: 'not_found' }, { status: 404, headers });
		return json(state, { headers });
	} catch (error) {
		logFailure('quality.worker', error);
		return json({ error: 'unavailable' }, { status: 503, headers });
	}
};
