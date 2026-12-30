import { reportFailure } from '#lib/diagnostics.js';
import { resolve } from '$app/paths';
import { version } from 'pyodide/package.json';
import { pythonCaseTimeoutMs } from '#lib/python/limits.js';
import { normalizePythonOutput } from '#lib/python/output.js';
import { pythonAccountHeader, type PythonRuntime } from '#lib/python/preferences.js';
import { estimateCloudNetworkMs, type PythonRunTiming } from './run-timing.js';

export interface PythonCase {
	input: string;
	output: string;
}

export interface PythonCaseResult {
	input: string;
	expected: string;
	stdout: string;
	stderr: string;
	status: 'passed' | 'wrong-answer' | 'error' | 'timeout';
	durationMs: number;
}

export interface PythonProgress {
	phase: 'loading' | 'running' | 'remote';
	done: number;
	passed?: number;
	total: number;
}

type WorkerResponse =
	| { type: 'ready' }
	| { type: 'failed' }
	| { type: 'result'; stdout: string; stderr: string; failed: boolean; durationMs: number };

type RunnerSettings = {
	readonly accountId: string | null;
	resolveRuntime(signal?: AbortSignal): Promise<PythonRuntime>;
};

type RemoteCaseResult = Omit<PythonCaseResult, 'input' | 'expected'>;

// A cold worker fetches the interpreter and standard library before it can run.
const startupTimeoutMs = 120_000;

export class PythonRunner {
	#currentRun: AbortController | undefined;
	readonly #settings?: RunnerSettings;

	constructor(settings?: RunnerSettings) {
		this.#settings = settings;
	}

	async run(
		code: string,
		cases: readonly PythonCase[],
		onProgress?: (progress: PythonProgress) => void,
		onTiming?: (timing: PythonRunTiming) => void,
	): Promise<PythonCaseResult[]> {
		this.cancel();
		const run = new AbortController();
		this.#currentRun = run;
		let results: PythonCaseResult[] = [];
		let startupMs: number | undefined;
		let networkMs: number | undefined;

		try {
			onProgress?.({ phase: 'loading', done: 0, total: cases.length });
			const settings = this.#settings;
			const account = settings?.accountId;
			const runtime = await settings?.resolveRuntime(run.signal);
			run.signal.throwIfAborted();
			if (settings?.accountId !== account) throw new Error('Your account changed. Try again.');
			if (runtime === 'daytona' && account && cases.length) {
				onProgress?.({ phase: 'remote', done: 0, total: cases.length });
				({ results, startupMs, networkMs } = await runRemote(code, cases, account, run.signal));
			} else {
				let passed = 0;
				for (const test of cases) {
					run.signal.throwIfAborted();
					const result = await runCase(code, test, run.signal, (elapsedMs) => {
						startupMs = (startupMs ?? 0) + elapsedMs;
						onProgress?.({ phase: 'running', done: results.length, passed, total: cases.length });
					});
					results.push(result);
					if (result.status === 'passed') passed++;
					onProgress?.({ phase: 'running', done: results.length, passed, total: cases.length });
				}
			}
			run.signal.throwIfAborted();
			if (settings?.accountId !== account) throw new Error('Your account changed. Try again.');
			onTiming?.({ networkMs, startupMs, runMs: results.reduce((total, result) => total + result.durationMs, 0) });
			return results;
		} catch (error) {
			if (!run.signal.aborted && this.#settings) reportFailure('python.runtime');
			throw error;
		} finally {
			if (this.#currentRun === run) this.#currentRun = undefined;
		}
	}

	cancel(): void {
		this.#currentRun?.abort();
	}

	dispose(): void {
		this.cancel();
	}
}

async function runRemote(code: string, cases: readonly PythonCase[], account: string, signal: AbortSignal) {
	const unavailable = 'Cloud Python is unavailable. Try again or switch to This browser in Settings.';
	const body = JSON.stringify({ code, cases });
	const started = performance.now();
	let response: Response;
	try {
		response = await fetch(resolve('/api/python/run'), {
			method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(165_000)]),
			headers: { 'content-type': 'application/json', [pythonAccountHeader]: account },
			body
		});
	} catch {
		signal.throwIfAborted();
		throw new Error(unavailable);
	}
	const text = await response.text().catch(() => '');
	const networkMs = estimateCloudNetworkMs(performance.now() - started, response.headers.get('server-timing'));
	let payload: {
		message?: unknown;
		results?: RemoteCaseResult[];
		startupMs?: unknown;
	} | null = null;
	try { payload = JSON.parse(text); } catch { /* An invalid response is handled below. */ }
	signal.throwIfAborted();
	if (!response.ok) throw new Error(typeof payload?.message === 'string' ? payload.message : unavailable);
	const results = payload?.results;
	if (!Array.isArray(results) || results.length !== cases.length) throw new Error(unavailable);
	const startupMs = payload?.startupMs;
	return {
		results: results.map((result, index) => ({ ...result, input: cases[index].input, expected: cases[index].output })),
		startupMs: typeof startupMs === 'number' && Number.isFinite(startupMs) && startupMs >= 0 ? startupMs : undefined,
		networkMs
	};
}

function runCase(
	code: string,
	test: PythonCase,
	signal: AbortSignal,
	onReady: (startupMs: number) => void,
): Promise<PythonCaseResult> {
	return new Promise((resolveResult, rejectResult) => {
		const started = performance.now();
		const worker = new Worker(resolve('/runtime/python-worker/[version]/[asset]', { version, asset: 'runner.js' }), {
			type: 'module',
			name: 'bio-tutor-python',
		});
		let ready = false;
		let timer = setTimeout(() => startupFailure('Python took too long to start. Try again.'), startupTimeoutMs);

		function cleanup() {
			clearTimeout(timer);
			signal.removeEventListener('abort', abort);
			worker.terminate();
		}

		function finish(result: Omit<PythonCaseResult, 'input' | 'expected'>) {
			cleanup();
			resolveResult({ ...result, input: test.input, expected: test.output });
		}

		function startupFailure(message = 'Python could not start. Try again.') {
			cleanup();
			rejectResult(new Error(message));
		}

		function abort() {
			cleanup();
			rejectResult(signal.reason);
		}

		signal.addEventListener('abort', abort, { once: true });
		worker.onerror = (event) => {
			event.preventDefault();
			if (ready) {
				finish({ status: 'error', stdout: '', stderr: 'Python stopped unexpectedly.', durationMs: 0 });
			} else {
				startupFailure();
			}
		};
		worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
			if (data.type === 'failed') {
				startupFailure();
				return;
			}
			if (data.type === 'ready') {
				if (ready) return;
				ready = true;
				clearTimeout(timer);
				onReady(performance.now() - started);
				try {
					worker.postMessage({ code, input: test.input });
				} catch (error) {
					cleanup();
					rejectResult(error);
					return;
				}
				timer = setTimeout(() => {
					finish({
						status: 'timeout',
						stdout: '',
						stderr: `Time limit exceeded (${pythonCaseTimeoutMs / 1000} seconds).`,
						durationMs: pythonCaseTimeoutMs,
					});
				}, pythonCaseTimeoutMs);
				return;
			}
			if (ready && data.type === 'result') {
				const { stdout, stderr, failed, durationMs } = data;
				const correct = normalizePythonOutput(stdout) === normalizePythonOutput(test.output);
				finish({ stdout, stderr, durationMs, status: failed ? 'error' : correct ? 'passed' : 'wrong-answer' });
			}
		};
	});
}
