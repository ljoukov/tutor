import type { RequestEvent } from '@sveltejs/kit';
import { queueCloudLog } from './cloud-logging.js';
import { supervisorMode } from './supervisor-access.js';

declare const __BIO_BUILD__: { commit: string | null };

interface FailureFields {
	status?: number;
	elapsedMs?: number;
}

const names = /^(?:quality|recommendation|client|supervisor|papers|progress|ask|python|activity)(?:\.[a-z][a-zA-Z-]{0,23}){1,3}$/;
const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const reviews = new Set([
	'/api/quality', '/api/quality/review', '/api/quality/details', '/api/recommendations/refresh',
	'/student/[uid]/learning-review', '/student/[uid]/problem/[id]/quality', '/practice/[id]/review'
]);

function statusCode(value: unknown) {
	return typeof value === 'number' && Number.isInteger(value) && value >= 400 && value < 600 ? value : undefined;
}

// Never serialize thrown values. A provider message or stack can include code, tokens or student work.
function describe(error: unknown) {
	try {
		if (error === undefined) return {};
		const cause = error as { name?: unknown; status?: unknown; response?: { status?: unknown }; code?: unknown } | null;
		const status = statusCode(cause?.status) ?? statusCode(cause?.response?.status);
		const category = cause?.name === 'TimeoutError' || cause?.code === 'ETIMEDOUT' || cause?.code === 4 ? 'timeout'
			: cause?.name === 'AbortError' ? 'aborted'
			: error instanceof SyntaxError ? 'parse'
			: cause?.code === 7 || status === 403 ? 'permission'
			: cause?.code === 8 || status === 429 ? 'rate-limit'
			: cause?.code === 14 || status === 503 ? 'unavailable'
			: cause?.code === 'ECONNRESET' || cause?.code === 'ENOTFOUND' ? 'transport' : 'error';
		return { category, status };
	} catch { return { category: 'error' }; }
}

// Bound repeated polling failures per instance. The keys contain only static stages or route templates.
const recent = new Map<string, number>();
function write(stage: string, fields: FailureFields, category?: string, route?: string, method?: string) {
	try {
		const now = Date.now();
		const status = statusCode(fields.status);
		const key = [stage, category, route, method, status].join('|');
		const until = recent.get(key);
		if (until && until > now) return;
		if (recent.size >= 256) {
			for (const [entry, expires] of recent) if (expires <= now) recent.delete(entry);
			if (recent.size >= 256) return;
		}
		recent.set(key, now + 10_000);
		const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? (typeof __BIO_BUILD__ === 'undefined' ? null : __BIO_BUILD__.commit);
		const payload = {
			message: 'BIO failure', stage, site: supervisorMode ? 'supervisor' : 'learner',
			revision: revision && /^[0-9a-f]{7,64}$/i.test(revision) ? revision : null,
			timestamp: new Date(now).toISOString(), category, route, method, status,
			elapsedMs: typeof fields.elapsedMs === 'number' && Number.isFinite(fields.elapsedMs) && fields.elapsedMs >= 0
				? Math.round(fields.elapsedMs) : undefined
		};
		console.warn(JSON.stringify(payload));
		// The console already has a copy. A failed log transport must never call the logger again.
		queueCloudLog('bio-failures', 'WARNING', payload, () => {});
	} catch { /* Diagnostics must not mask the original response or fail a background job. */ }
}

/** Stage names are constants in server code. Client reports must pass their own exact allowlist. */
export function logFailure(stage: string, error?: unknown, fields: FailureFields = {}) {
	const cause = describe(error);
	write(typeof stage === 'string' && names.test(stage) ? stage : 'server.unclassified',
		{ status: statusCode(fields.status) ?? cause.status, elapsedMs: fields.elapsedMs }, cause.category);
}

export function logRequestFailure(event: RequestEvent, status: number, elapsedMs?: number) {
	// Only use SvelteKit's route template. A missing match must never fall back to a raw URL.
	const route = event.route.id ?? 'unmatched';
	if (route === '/api/diagnostics') return;
	if (status < 500 && status !== 429 && !(reviews.has(route) && [400, 404, 415, 422].includes(status))) return;
	const method = event.request.method;
	write('request', { status, elapsedMs }, undefined, route, methods.has(method) ? method : 'OTHER');
}
