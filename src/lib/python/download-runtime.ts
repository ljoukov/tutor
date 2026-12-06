import { resolve } from '$app/paths';
import { version } from 'pyodide/package.json';
import { pythonRuntimeAssets } from './runtime-assets.js';

interface RuntimeAsset {
	url: string;
	bytes: number;
}

interface RuntimeDownloadProgress {
	loaded: number;
	total: number;
}

async function readManifest(signal?: AbortSignal): Promise<RuntimeAsset[]> {
	const response = await fetch(resolve('/runtime/python-worker/[version]/[asset]', { version, asset: 'manifest.json' }), { signal });
	if (!response.ok) throw new Error('Python download unavailable.');
	const { assets } = await response.json() as { assets?: RuntimeAsset[] };
	if (!Array.isArray(assets) || assets.length !== pythonRuntimeAssets.length || assets.some((asset) =>
		typeof asset?.url !== 'string' || new URL(asset.url, location.href).origin !== location.origin ||
		!Number.isSafeInteger(asset.bytes) || asset.bytes <= 0)) {
		throw new Error('Invalid Python download.');
	}
	return assets;
}

async function isCached(url: string, signal: AbortSignal) {
	try {
		const request = new Request(new URL(url, location.href), { mode: 'same-origin', cache: 'only-if-cached', signal });
		if (request.cache !== 'only-if-cached') return false;
		const response = await fetch(request);
		await response.body?.cancel();
		return response.status === 200;
	} catch {
		return false;
	}
}

export async function checkPythonRuntime(signal?: AbortSignal) {
	const probe = AbortSignal.timeout(8_000);
	const requestSignal = signal ? AbortSignal.any([signal, probe]) : probe;
	try {
		const assets = await readManifest(requestSignal);
		const available = await Promise.all(assets.map(({ url }) => isCached(url, requestSignal)));
		return available.every(Boolean);
	} catch {
		return false;
	}
}

export async function downloadPythonRuntime(onProgress: (progress: RuntimeDownloadProgress) => void, signal: AbortSignal) {
	const stopped = new AbortController();
	const requestSignal = AbortSignal.any([signal, stopped.signal]);
	try {
		const assets = await readManifest(requestSignal);
		const total = assets.reduce((size, asset) => size + asset.bytes, 0);
		const probe = AbortSignal.any([requestSignal, AbortSignal.timeout(3_000)]);
		const available = await Promise.all(assets.map(({ url }) => isCached(url, probe)));
		requestSignal.throwIfAborted();
		const missing = assets.filter((_, index) => !available[index]);
		let loaded = total - missing.reduce((size, asset) => size + asset.bytes, 0);
		let reported = Math.floor(100 * loaded / total);
		onProgress({ loaded, total });
		await Promise.all(missing.map(async ({ url, bytes }) => {
			const response = await fetch(url, { mode: 'same-origin', cache: 'force-cache', signal: requestSignal });
			if (!response.ok || !response.body) throw new Error('Python download unavailable.');
			const reader = response.body.getReader();
			let received = 0;
			try {
				for (;;) {
					const { value, done } = await reader.read();
					if (done) break;
					// Fetch decodes gzip or Brotli. Compare bytes with the original files.
					received += value.byteLength;
					if (received > bytes) throw new Error('Invalid Python download size.');
					loaded += value.byteLength;
					const percent = Math.floor(100 * loaded / total);
					if (percent > reported) {
						reported = percent;
						onProgress({ loaded, total });
					}
				}
			} finally { reader.releaseLock(); }
			if (received !== bytes) throw new Error('Incomplete Python download.');
		}));
		signal.throwIfAborted();
	} finally { stopped.abort(); }
}
