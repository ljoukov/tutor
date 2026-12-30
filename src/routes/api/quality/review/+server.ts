import { streamReview } from '#lib/server/review-response.js';
import { retryRevisionHeader, reviewStreamType } from '#lib/supervisor/review-stream.js';
import { json } from '@sveltejs/kit';
import { progressAccountHeader } from '#lib/progress/model.js';
import { logFailure } from '#lib/server/failure-log.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { generateQualityDetail, readQualityDetail } from '#lib/server/quality-detail.js';
import { qualityDetailRequest } from '#lib/server/quality-detail-request.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const failure = (status: number, error: string) => json({ error }, { status, headers });

async function emptyBody(request: Request) {
	if (Number(request.headers.get('content-length')) > 0) return false;
	if (!request.body) return true;
	if (request.bodyUsed || request.body.locked) return false;
	// Adapters can expose a bodyless POST as a closed stream or a zero-byte chunk then EOF.
	// Stop at the first byte and never drain an upload or an endless series of empty chunks.
	const reader = request.body.getReader();
	try {
		const first = await reader.read();
		return first.done || (first.value.byteLength === 0 && (await reader.read()).done);
	} catch {
		return false;
	} finally {
		void reader.cancel().catch(() => undefined);
		reader.releaseLock();
	}
}

const review: RequestHandler = async ({ locals, request, url }) => {
	const uid = locals.user?.id;
	if (!uid) return failure(401, 'signed_out');
	if (request.headers.get(progressAccountHeader) !== uid) return failure(409, 'account_changed');
	const generate = request.method === 'POST';
	if (generate && request.headers.get('origin') !== url.origin) return failure(403, 'origin');
	const input = qualityDetailRequest.safeParse({
		uid, problemId: url.searchParams.get('problem'), attemptId: url.searchParams.get('attempt')
	});
	if (!input.success || url.searchParams.size !== 2 || !await emptyBody(request)) return failure(400, 'invalid_submission');
	if (!isFirestoreConfigured()) return failure(503, 'unavailable');

	const { problemId, attemptId } = input.data;
	try {
		if (await activePaperSitting(uid)) return failure(423, 'paper_active');
		if (generate && request.headers.get('accept') === reviewStreamType) {
			const retry = request.headers.get(retryRevisionHeader) === '1';
			return streamReview(show => generateQualityDetail(uid, problemId, attemptId, undefined, show, retry),
				async () => Boolean(await activePaperSitting(uid)));
		}
		const state = generate
			? await generateQualityDetail(uid, problemId, attemptId)
			: await readQualityDetail(uid, problemId, attemptId);
		if (!state) return failure(404, 'not_found');
		// A paper may have started in another tab while the model was working.
		if (generate && await activePaperSitting(uid)) return failure(423, 'paper_active');
		return json(state, { headers });
	} catch (error) {
		logFailure('quality.learner', error);
		return failure(503, 'unavailable');
	}
};

export const GET = review;
export const POST = review;
