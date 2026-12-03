import { error, redirect } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { version } from 'pyodide/package.json';
import loader from 'pyodide/pyodide.mjs?url&no-inline';
import runtimeModule from 'pyodide/pyodide.asm.mjs?url&no-inline';
import wasm from 'pyodide/pyodide.asm.wasm?url&no-inline';
import stdlib from 'pyodide/python_stdlib.zip?url&no-inline';
import lockfile from 'pyodide/pyodide-lock.json?url&no-inline';
import source from '#lib/components/workbench/python/runner.worker.js?raw';
import type { RequestHandler } from './$types';

const assets = new Map([
	['pyodide.mjs', loader],
	['pyodide.asm.mjs', runtimeModule],
	['pyodide.asm.wasm', wasm],
	['python_stdlib.zip', stdlib],
	['pyodide-lock.json', lockfile],
]);

export const GET: RequestHandler = async ({ params, url }) => {
	if (params.version !== version) error(404);
	if (params.asset === 'runner.js') {
		const assetUrl = (asset: string) => new URL(asset, url).href;
		const scripts = [assetUrl('pyodide.mjs'), assetUrl('pyodide.asm.mjs')];
		const resources = ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map(assetUrl);
		return new Response(source, {
			headers: {
				'content-type': 'text/javascript; charset=utf-8',
				'cache-control': 'no-cache',
				'content-security-policy': [
					"default-src 'none'",
					`script-src 'wasm-unsafe-eval' ${scripts.join(' ')}`,
					`connect-src ${resources.join(' ')}`,
					"worker-src 'none'",
				].join('; '),
				'x-content-type-options': 'nosniff',
			},
		});
	}

	const asset = assets.get(params.asset);
	if (!asset) error(404);

	// Vite's development server transforms .mjs requests made into node_modules.
	// Pyodide's loader relies on the original ESM and its own dynamic imports.
	if (import.meta.env.DEV && params.asset.endsWith('.mjs')) {
		const runtimePath = createRequire(import.meta.url).resolve(`pyodide/${params.asset}`);
		return new Response(await readFile(runtimePath), {
			headers: {
				'content-type': 'text/javascript; charset=utf-8',
				'cache-control': 'public, max-age=86400, immutable',
				'x-content-type-options': 'nosniff',
			},
		});
	}

	redirect(307, asset);
};
