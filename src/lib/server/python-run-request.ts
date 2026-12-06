import { json, type RequestEvent } from '@sveltejs/kit';
import { waitUntil } from '@vercel/functions';
import { z } from 'zod';
import { pythonAccountHeader } from '#lib/python/preferences.js';
import { DaytonaPythonError, daytonaPythonConfigured, runDaytonaPython } from './daytona-python.js';
import { isFirestoreConfigured } from './firestore.js';
import { readJson } from './json-body.js';
import { PythonAdmissionError, reservePythonRun } from './python-run-admission.js';

const maxPayload = 768 * 1024;
const maxInput = 384 * 1024;
const maxCode = 64 * 1024;
const maxOutput = 64 * 1024;
const deadlineMs = 150_000;
const headers = { 'cache-control': 'private, no-store' };
const caseSchema = z.object({
	input: z.string().max(maxInput),
	output: z.string().max(maxOutput)
});
const runSchema = z.strictObject({
	code: z.string().min(1).max(maxCode),
	cases: z.array(caseSchema).min(1).max(32)
});

const services = {
	configured: () => daytonaPythonConfigured() && isFirestoreConfigured(),
	reserve: reservePythonRun,
	run: runDaytonaPython,
	waitUntil
};

function problem(error: string, message: string, status: number, retryAfter?: number) {
	return json({ error, message }, {
		status,
		headers: retryAfter ? { ...headers, 'retry-after': String(retryAfter) } : headers
	});
}

export async function handlePythonRun(
	{ request, url, locals }: Pick<RequestEvent, 'request' | 'url' | 'locals'>,
	{ configured, reserve, run, waitUntil }: typeof services = services
) {
	const account = locals.user?.id;
	if (!account) return problem('signed_out', 'Your session has ended.', 401);
	if (request.headers.get('origin') !== url.origin) return problem('origin', 'Open BIO and try again.', 403);
	if (request.headers.get(pythonAccountHeader) !== account) {
		return problem('account_changed', 'Your account changed. Reload and try again.', 409);
	}
	if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
		return problem('content_type', 'Expected a Python run in JSON.', 415);
	}
	if (Number(request.headers.get('content-length')) > maxPayload) {
		return problem('request_size', 'The Python run is too large.', 413);
	}
	const input = runSchema.safeParse(await readJson(request, maxPayload));
	if (!input.success || !input.data.code.trim()) return problem('bad_request', 'The Python run request is invalid.', 400);
	const { code, cases } = input.data;
	if (Buffer.byteLength(code) > maxCode || cases.some((item) => Buffer.byteLength(item.input) > maxInput || Buffer.byteLength(item.output) > maxOutput)) {
		return problem('request_size', 'The Python run is too large.', 413);
	}
	if (!configured()) return problem('runner_unavailable', 'Cloud Python is unavailable right now.', 503);

	const deadline = AbortSignal.timeout(deadlineMs);
	const signal = AbortSignal.any([request.signal, deadline]);
	let startupMs: number | undefined;
	try {
		signal.throwIfAborted();
		const execution = (async () => {
			const release = await reserve(account);
			try {
				signal.throwIfAborted();
				return await run(code, cases, signal, (elapsedMs) => { startupMs = elapsedMs; });
			} finally {
				try { await release(); }
				catch { console.warn('Python run slot release failed. The reservation will expire.'); }
			}
		})();
		waitUntil(execution.then(() => undefined, () => undefined));
		const results = await execution;
		if (results.length !== cases.length) throw new Error('Incomplete Python results.');
		return json({
			startupMs,
			results: results.map(({ status, stdout, stderr, durationMs }) => ({ status, stdout, stderr, durationMs }))
		}, { headers });
	} catch (error) {
		if (request.signal.aborted) return problem('cancelled', 'Run stopped.', 499);
		if (deadline.aborted) return problem('runner_timeout', 'This cloud run took too long. Try again.', 504);
		if (error instanceof PythonAdmissionError) {
			return problem(error.code, error.message, 429, error.code === 'busy' ? 3 : undefined);
		}
		if (error instanceof DaytonaPythonError && error.kind === 'busy') {
			return problem('busy', 'Cloud Python is busy. Try again shortly.', 429, 3);
		}
		if (!(error instanceof DaytonaPythonError)) console.warn('Daytona Python run failed.');
		return problem('runner_unavailable', 'Cloud Python could not complete this run. Try again.', 503);
	}
}
