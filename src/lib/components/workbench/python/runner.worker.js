/// <reference lib="webworker" />

const worker = /** @type {DedicatedWorkerGlobalScope} */ (/** @type {unknown} */ (globalThis));
const send = worker.postMessage.bind(worker);
const encoder = new TextEncoder();
const maxOutputKiB = 64;
const maxErrorKiB = 16;

const runSubmission = `
import sys
import traceback
import types

def run_submission(source):
    output, errors = sys.stdout, sys.stderr
    previous_main = sys.modules['__main__']
    submission = types.ModuleType('__main__')
    submission.__file__ = 'solution.py'
    sys.modules['__main__'] = submission
    try:
        exec(compile(source, 'solution.py', 'exec'), submission.__dict__)
    except SystemExit as error:
        if error.code not in (None, 0):
            print('SystemExit:', error.code, file=errors)
            return False
    except BaseException as error:
        errors.write(''.join(traceback.format_exception(type(error), error, error.__traceback__.tb_next)))
        return False
    finally:
        sys.modules['__main__'] = previous_main
        for stream in (output, errors):
            if not stream.closed:
                stream.flush()
    return True

run_submission(submission_source)
`;

/** @param {number} maxKiB */
function captureOutput(maxKiB) {
	const output = new Uint8Array(maxKiB * 1024);
	let length = 0;
	let truncated = false;

	return {
		/** @param {Uint8Array} buffer */
		write(buffer) {
			const captured = buffer.subarray(0, output.length - length);
			output.set(captured, length);
			length += captured.length;
			truncated ||= captured.length < buffer.length;
			return buffer.length;
		},
		get exceededLimit() {
			return truncated;
		},
		text() {
			return new TextDecoder().decode(output.subarray(0, length));
		},
	};
}

async function start() {
	const runtimeUrl = new URL('pyodide.mjs', worker.location.href).href;
	const { loadPyodide } = /** @type {typeof import('pyodide')} */ (await import(runtimeUrl));
	const python = await loadPyodide({
		indexURL: new URL('.', worker.location.href).href,
		jsglobals: Object.freeze(Object.create(null)),
	});

	// The worker response CSP limits requests to its own runtime assets. Remove
	// network and storage APIs as well before passing any source to the interpreter.
	for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'indexedDB', 'caches']) {
		Object.defineProperty(worker, name, { value: undefined, configurable: false, writable: false });
	}
	for (const name of ['storage', 'locks', 'serviceWorker']) {
		Object.defineProperty(worker.navigator, name, { value: undefined, configurable: false, writable: false });
	}

	worker.addEventListener('message', ({ data }) => {
		const stdout = captureOutput(maxOutputKiB);
		const stderr = captureOutput(maxErrorKiB);
		const input = encoder.encode(data.input);
		let inputOffset = 0;
		python.setStdin({
			read(buffer) {
				const chunk = input.subarray(inputOffset, inputOffset + buffer.length);
				buffer.set(chunk);
				inputOffset += chunk.length;
				return chunk.length;
			},
			isatty: false,
		});
		python.setStdout(stdout);
		python.setStderr(stderr);
		python.globals.set('submission_source', data.code);

		const started = performance.now();
		let failed = false;
		try {
			failed = python.runPython(runSubmission) !== true;
		} catch {
			failed = true;
			stderr.write(encoder.encode('\nPython stopped unexpectedly.'));
		}
		const durationMs = performance.now() - started;

		const limits = [];
		if (stdout.exceededLimit) limits.push(`Output exceeded the ${maxOutputKiB} KiB limit.`);
		if (stderr.exceededLimit) limits.push(`Error output exceeded the ${maxErrorKiB} KiB limit.`);
		send({
			type: 'result',
			stdout: stdout.text(),
			stderr: limits.length ? [stderr.text(), ...limits].filter(Boolean).join('\n') : stderr.text(),
			failed: failed || limits.length > 0,
			durationMs,
		});
	}, { once: true });

	send({ type: 'ready' });
}

start().catch((error) => {
	console.error('Python runtime initialization failed.', error);
	send({ type: 'failed' });
});
