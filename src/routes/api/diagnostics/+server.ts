import { z } from 'zod';
import { failureStages, maxFailureDuration } from '#lib/diagnostics.js';
import { logFailure } from '#lib/server/failure-log.js';
import { readJson } from '#lib/server/json-body.js';
import type { RequestHandler } from './$types';

const report = z.strictObject({
	stage: z.enum(failureStages),
	status: z.int().min(400).max(599).optional(),
	elapsedMs: z.int().min(0).max(maxFailureDuration).optional()
});
const limit = 512;
const headers = { 'cache-control': 'private, no-store' };
const reply = (status: number) => new Response(null, { status, headers });

// Short-lived, per-instance limits. The account key never enters a log or response.
const budgets = new Map<string, { requests: number; seen: Set<string> }>();
let reset = 0;
function budget(id: string) {
	const now = Date.now();
	if (now >= reset) {
		budgets.clear();
		reset = now + 60_000;
	}
	let current = budgets.get(id);
	if (!current) {
		if (budgets.size >= 256) return;
		current = { requests: 0, seen: new Set() };
		budgets.set(id, current);
	}
	if (++current.requests <= 24) return current;
}

export const POST: RequestHandler = async ({ locals, request, url }) => {
	if (!locals.user) return reply(401);
	if (request.headers.get('origin') !== url.origin) return reply(403);
	if (url.search) return reply(400);
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply(415);
	if (Number(request.headers.get('content-length')) > limit) return reply(413);
	const current = budget(locals.user.id);
	if (!current) return reply(429);
	const result = report.safeParse(await readJson(request, limit));
	if (!result.success) return reply(400);
	const { stage, status, elapsedMs } = result.data;
	if (!current.seen.has(stage) && !request.signal.aborted) {
		current.seen.add(stage);
		logFailure('client.' + stage, undefined, { status, elapsedMs });
	}
	return reply(204);
};
