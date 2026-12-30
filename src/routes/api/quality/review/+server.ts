import { json } from '@sveltejs/kit';
import { progressAccountHeader } from '#lib/progress/model.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { generateQualityDetail, readQualityDetail } from '#lib/server/quality-detail.js';
import { qualityDetailRequest } from '#lib/server/quality-detail-request.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const failure = (status: number, error: string) => json({ error }, { status, headers });

const review: RequestHandler = async ({ locals, request, url }) => {
	const uid = locals.user?.id;
	if (!uid) return failure(401, 'signed_out');
	if (request.headers.get(progressAccountHeader) !== uid) return failure(409, 'account_changed');
	const generate = request.method === 'POST';
	if (generate && request.headers.get('origin') !== url.origin) return failure(403, 'origin');
	const input = qualityDetailRequest.safeParse({
		uid, problemId: url.searchParams.get('problem'), attemptId: url.searchParams.get('attempt')
	});
	if (!input.success || url.searchParams.size !== 2 || request.body) return failure(400, 'invalid_submission');
	if (!isFirestoreConfigured()) return failure(503, 'unavailable');

	const { problemId, attemptId } = input.data;
	try {
		if (await activePaperSitting(uid)) return failure(423, 'paper_active');
		const state = generate
			? await generateQualityDetail(uid, problemId, attemptId)
			: await readQualityDetail(uid, problemId, attemptId);
		if (!state) return failure(404, 'not_found');
		// A paper may have started in another tab while the model was working.
		if (generate && await activePaperSitting(uid)) return failure(423, 'paper_active');
		return json(state, { headers });
	} catch {
		return failure(503, 'unavailable');
	}
};

export const GET = review;
export const POST = review;
