import { resolve } from '$app/paths';
import { version } from 'pyodide/package.json';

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
	phase: 'loading' | 'running';
	done: number;
	total: number;
}

type WorkerResponse =
	| { type: 'ready' }
	| { type: 'failed' }
	| { type: 'result'; stdout: string; stderr: string; failed: boolean; durationMs: number };

// A cold worker fetches the interpreter and standard library before it can run.
const startupTimeoutMs = 120_000;
const executionTimeoutMs = 2_000;

function normaliseOutput(output: string): string {
	// Permit spacing between values while keeping line breaks and token order meaningful.
	return output.replace(/\r\n/g, '\n').replace(/^[\t ]+|[\t ]+$/gm, '').replace(/[\t ]+/g, ' ').replace(/\n+$/, '');
}

export class PythonRunner {
	#currentRun: AbortController | undefined;

	async run(
		code: string,
		cases: readonly PythonCase[],
		onProgress?: (progress: PythonProgress) => void,
	): Promise<PythonCaseResult[]> {
		this.cancel();
		const run = new AbortController();
		this.#currentRun = run;
		const results: PythonCaseResult[] = [];

		try {
			onProgress?.({ phase: 'loading', done: 0, total: cases.length });
			for (const test of cases) {
				run.signal.throwIfAborted();
				const result = await runCase(code, test, run.signal, () => {
					onProgress?.({ phase: 'running', done: results.length, total: cases.length });
				});
				results.push(result);
				onProgress?.({ phase: 'running', done: results.length, total: cases.length });
			}
			return results;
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

function runCase(
	code: string,
	test: PythonCase,
	signal: AbortSignal,
	onReady: () => void,
): Promise<PythonCaseResult> {
	return new Promise((resolveResult, rejectResult) => {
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
				onReady();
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
						stderr: 'Time limit exceeded (2 seconds).',
						durationMs: executionTimeoutMs,
					});
				}, executionTimeoutMs);
				return;
			}
			if (ready && data.type === 'result') {
				const { stdout, stderr, failed, durationMs } = data;
				const correct = normaliseOutput(stdout) === normaliseOutput(test.output);
				finish({ stdout, stderr, durationMs, status: failed ? 'error' : correct ? 'passed' : 'wrong-answer' });
			}
		};
	});
}
