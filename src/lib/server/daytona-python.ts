import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { DAYTONA_API_KEY, DAYTONA_TARGET } from '$app/env/private';
import type { PythonCase, PythonCaseResult } from '#lib/components/workbench/python/runner.js';
import { cloudPythonAddressSpaceMiB, pythonCaseTimeoutMs } from '#lib/python/limits.js';
import { normalizePythonOutput } from '#lib/python/output.js';
import launcher from './daytona-python-runner.py?raw';

const control = 'https://app.daytona.io/api/sandbox';
const toolbox = 'https://proxy.app.daytona.io/toolbox';
const requestPath = '/tmp/bio-python-request.json';
const launcherPath = '/tmp/bio-python-runner.py';
const responsePath = '/tmp/bio-python-response.json';
const launcherCommand = `if [ "$(id -u)" = 0 ]; then exec python3 -I -B ${launcherPath}; else exec sudo -n -- python3 -I -B ${launcherPath}; fi`;
const executionSeconds = 75;
const maxCases = 32;
const maxProviderResultBytes = 3_600_000;
const maxDisplayBytes = 512 * 1024;

const sandboxData = z.object({
	id: z.uuid(),
	state: z.string(),
	public: z.boolean().optional(),
	networkBlockAll: z.boolean().optional(),
	networkPolicyError: z.string().nullish()
});
const executedCases = z.array(z.object({
	status: z.enum(['complete', 'error', 'timeout']),
	stdout: z.base64(),
	stderr: z.base64(),
	durationMs: z.number().int().nonnegative()
})).max(maxCases);

export class DaytonaPythonError extends Error {
	constructor(readonly kind: 'unavailable' | 'busy' | 'failed') {
		super('Daytona Python ' + kind);
		this.name = 'DaytonaPythonError';
	}
}

export function daytonaPythonConfigured() {
	return Boolean(daytonaApiKey());
}

function daytonaApiKey() {
	return (process.env.DAYTONA_API_KEY ?? DAYTONA_API_KEY)?.trim();
}

async function providerRequest(url: string, signal: AbortSignal, request: RequestInit = {}, allowMissing = false) {
	const headers = new Headers(request.headers);
	headers.set('authorization', 'Bearer ' + daytonaApiKey());
	const response = await fetch(url, { ...request, signal, headers, redirect: 'error' });
	if (response.ok || (response.status === 404 && allowMissing)) return response;
	await response.body?.cancel().catch(() => {});
	if (response.status === 429) throw new DaytonaPythonError('busy');
	if ([400, 401, 403, 402, 503].includes(response.status)) throw new DaytonaPythonError('unavailable');
	throw new DaytonaPythonError('failed');
}

const jsonBody = (data: unknown): RequestInit => ({
	method: 'POST',
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify(data)
});

async function startedSandbox(name: string, signal: AbortSignal) {
	const startup = AbortSignal.any([signal, AbortSignal.timeout(55_000)]);
	const target = (process.env.DAYTONA_TARGET ?? DAYTONA_TARGET)?.trim();
	const response = await providerRequest(control, startup, jsonBody({
		name, snapshot: 'daytona-small', user: 'root',
		...(target && { target }),
		labels: { service: 'bio-python' },
		networkBlockAll: true, public: false,
		autoDeleteInterval: 0, autoStopInterval: 3, ttlMinutes: 3
	}));
	let sandbox = sandboxData.parse(await response.json());
	while (sandbox.state !== 'started') {
		if (['error', 'build_failed', 'destroying', 'destroyed', 'stopped', 'paused'].includes(sandbox.state)) {
			throw new DaytonaPythonError('unavailable');
		}
		await delay(600, undefined, { signal: startup });
		const detail = await providerRequest(control + '/' + sandbox.id, startup);
		sandbox = sandboxData.parse(await detail.json());
	}
	// Confirm the persisted firewall and privacy settings before sending student data.
	const ready = sandboxData.parse(await (await providerRequest(control + '/' + sandbox.id, startup)).json());
	if (ready.state !== 'started' || ready.networkBlockAll !== true || ready.public !== false || ready.networkPolicyError) {
		throw new DaytonaPythonError('unavailable');
	}
	return toolbox + '/' + ready.id;
}

async function upload(sandbox: string, path: string, contents: string, signal: AbortSignal) {
	const body = new FormData();
	body.append('file', new Blob([contents]), path.split('/').at(-1));
	const response = await providerRequest(sandbox + '/files/upload-v2?path=' + encodeURIComponent(path), signal, { method: 'POST', body });
	await response.body?.cancel();
}

async function boundedJson(response: Response) {
	const reader = response.body?.getReader();
	if (!reader) throw new DaytonaPythonError('failed');
	const pieces: Buffer[] = [];
	let length = 0;
	try {
		while (true) {
			const { value, done } = await reader.read();
			if (done) break;
			length += value.length;
			if (length > maxProviderResultBytes) throw new DaytonaPythonError('failed');
			pieces.push(Buffer.from(value));
		}
		return JSON.parse(Buffer.concat(pieces, length).toString('utf8')) as unknown;
	} finally {
		await reader.cancel().catch(() => {});
		reader.releaseLock();
	}
}

function caseResults(cases: readonly PythonCase[], provider: unknown): PythonCaseResult[] {
	const executed = executedCases.parse(provider);
	if (executed.length !== cases.length) throw new DaytonaPythonError('failed');
	let displayBytes = maxDisplayBytes;
	function display(value: Buffer) {
		const kept = value.subarray(0, displayBytes);
		displayBytes -= kept.length;
		return kept.toString('utf8') + (kept.length < value.length ? '\n…' : '');
	}
	return cases.map((item, index) => {
		const outcome = executed[index];
		const output = Buffer.from(outcome.stdout, 'base64');
		const errors = Buffer.from(outcome.stderr, 'base64');
		const status = outcome.status === 'complete'
			? normalizePythonOutput(output.toString('utf8')) === normalizePythonOutput(item.output) ? 'passed' : 'wrong-answer'
			: outcome.status;
		return { input: item.input, expected: item.output, stdout: display(output), stderr: display(errors), status, durationMs: outcome.durationMs };
	});
}

async function removeSandbox(name: string) {
	try {
		const response = await providerRequest(control + '/' + name, AbortSignal.timeout(6_000), { method: 'DELETE' }, true);
		await response.body?.cancel();
	} catch {
		// The creation request set a wall-clock expiry even if cleanup is interrupted.
		console.warn('Daytona Python sandbox cleanup deferred to expiry.');
	}
}

export async function runDaytonaPython(
	code: string,
	cases: readonly PythonCase[],
	signal: AbortSignal,
	onStartup?: (startupMs: number) => void
): Promise<PythonCaseResult[]> {
	if (!daytonaPythonConfigured()) throw new DaytonaPythonError('unavailable');
	if (cases.length < 1 || cases.length > maxCases) throw new DaytonaPythonError('failed');
	signal.throwIfAborted();
	const run = AbortSignal.any([signal, AbortSignal.timeout(140_000)]);
	const name = 'bio-python-' + randomUUID();
	try {
		const started = performance.now();
		const sandbox = await startedSandbox(name, run);
		await Promise.all([
			upload(sandbox, launcherPath, launcher, run),
			upload(sandbox, requestPath, JSON.stringify({
				code: code.toWellFormed(), inputs: cases.map(item => item.input.toWellFormed()),
				limits: { caseTimeoutMs: pythonCaseTimeoutMs, addressSpaceMiB: cloudPythonAddressSpaceMiB }
			}), run)
		]);
		onStartup?.(performance.now() - started);
		const response = await providerRequest(sandbox + '/process/execute', run, jsonBody({
			command: launcherCommand, timeout: executionSeconds
		}));
		const { exitCode } = z.object({ exitCode: z.number() }).parse(await boundedJson(response));
		if (exitCode !== 0) throw new DaytonaPythonError('unavailable');
		const result = await providerRequest(sandbox + '/files/download?path=' + encodeURIComponent(responsePath), run);
		return caseResults(cases, await boundedJson(result));
	} catch (error) {
		signal.throwIfAborted();
		if (error instanceof DaytonaPythonError) throw error;
		throw new DaytonaPythonError(run.aborted ? 'unavailable' : 'failed');
	} finally {
		await removeSandbox(name);
	}
}
