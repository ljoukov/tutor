import { error, json, redirect } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { version } from 'pyodide/package.json';
import loader from 'pyodide/pyodide.mjs?url&no-inline';
import runtimeModule from 'pyodide/pyodide.asm.mjs?url&no-inline';
import wasm from 'pyodide/pyodide.asm.wasm?url&no-inline';
import stdlib from 'pyodide/python_stdlib.zip?url&no-inline';
import lockfile from 'pyodide/pyodide-lock.json?url&no-inline';
import source from '#lib/components/workbench/python/runner.worker.js?raw';
import { pythonRuntimeAssets, type PythonRuntimeAsset } from '#lib/python/runtime-assets.js';
import type { RequestHandler } from './$types';

const assets: Record<PythonRuntimeAsset, string> = {
	'pyodide.mjs': loader,
	'pyodide.asm.mjs': runtimeModule,
	'pyodide.asm.wasm': wasm,
	'python_stdlib.zip': stdlib,
	'pyodide-lock.json': lockfile
};

declare const __BIO_PYTHON_BYTES__: Record<PythonRuntimeAsset, number>;

// Vite transforms module requests in development. The worker and downloader
// both use the versioned raw script routes there.
const serveRawScript = (asset: string) => import.meta.env.DEV && asset.endsWith('.mjs');

export const GET: RequestHandler = async ({ params, url }) => {
	if (params.version !== version) error(404);
	if (params.asset === 'manifest.json') {
		return json({ assets: pythonRuntimeAssets.map((name) => ({
			url: serveRawScript(name) ? new URL(name, url).pathname : assets[name],
			bytes: __BIO_PYTHON_BYTES__[name]
		})) }, { headers: { 'cache-control': 'no-cache' } });
	}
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

	if (!Object.hasOwn(assets, params.asset)) error(404);
	const asset = assets[params.asset as PythonRuntimeAsset];

	if (serveRawScript(params.asset)) {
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
