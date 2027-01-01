import { SvelteSet } from 'svelte/reactivity';

// Only mounted workspaces register. Check and save synchronously in the same
// click as reload, so typing can't race a network request or a version probe.
type ReloadGuard = { blocked?: () => string | undefined; save?: () => boolean };
const guards = new SvelteSet<ReloadGuard>();

export function guardReload(guard: ReloadGuard) {
	guards.add(guard);
	return () => { guards.delete(guard); };
}

export function reloadBlocker() {
	for (const guard of guards) {
		const reason = guard.blocked?.();
		if (reason) return reason;
	}
}

export function saveForReload() {
	try {
		for (const guard of guards) if (guard.save && !guard.save()) return false;
		return true;
	} catch {
		// Storage may be full, disabled or inaccessible in this browsing mode.
		return false;
	}
}

const savedWork = 'bio:work-saved';

// Send no submission, account or draft data to the release watcher.
export function noteSavedWork(kind: 'submission' | 'draft') {
	window.dispatchEvent(new CustomEvent(savedWork, { detail: kind }));
}

function parts(value: unknown) {
	if (typeof value !== 'string' || value.length > 50) return;
	const fields = value.split('.');
	if (fields.length !== 3 || fields.some(field => !/^(0|[1-9]\d*)$/.test(field))) return;
	const numbers = fields.map(Number);
	if (numbers.every(Number.isSafeInteger)) return numbers;
}

// Releases are stable major.minor.patch versions. Older builds used a timestamp.
// Neither a changed SHA nor SvelteKit's updated.current establishes direction.
function newer(current: string, candidate: unknown): candidate is string {
	const local = parts(current);
	const remote = parts(candidate);
	if (!local || !remote) return false;
	const first = remote.findIndex((number, i) => number !== local[i]);
	return first !== -1 && remote[first] > local[first];
}

export function watchRelease(current: string, notify: (version: string | null) => void) {
	const lifecycle = new AbortController();
	const { signal } = lifecycle;
	let checking: Promise<string | null> | undefined;
	let lastCheck = -Infinity;
	const visible = () => !document.hidden && navigator.onLine !== false;

	async function readVersion() {
		try {
			// The Vercel adapter exempts this exact path from deployment pinning.
			// Keep same-origin cookies so a rolling release respects its cohort.
			const response = await fetch('/_app/version.json', {
				mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
				referrerPolicy: 'no-referrer', signal: AbortSignal.any([signal, AbortSignal.timeout(8000)])
			});
			if (!response.ok) return null;
			const value: unknown = (await response.json())?.version;
			return newer(current, value) ? value : null;
		} catch {
			return null;
		}
	}

	// A deliberate update can always recheck. Background checks share this
	// request, including during a burst of queued submissions after reconnect.
	function check(): Promise<string | null> {
		if (signal.aborted || !visible() || (import.meta.env?.DEV && import.meta.env.MODE !== 'test')) {
			return Promise.resolve(null);
		}
		if (checking) return checking;
		lastCheck = Date.now();
		checking = readVersion().then(version => {
			if (signal.aborted) return null;
			const result = visible() ? version : null;
			notify(result);
			return result;
		}).finally(() => { checking = undefined; });
		return checking;
	}

	function background(interval = 10_000) {
		const age = Date.now() - lastCheck;
		if (age < 0 || age >= interval) void check();
	}
	const resume = () => background();
	window.addEventListener(savedWork, event => {
		background((event as CustomEvent).detail === 'draft' ? 90_000 : 10_000);
	}, { signal });
	window.addEventListener('focus', resume, { signal });
	document.addEventListener('visibilitychange', resume, { signal });
	window.addEventListener('pageshow', event => { if (event.persisted) resume(); }, { signal });
	window.addEventListener('offline', () => {
		lastCheck = -Infinity;
		notify(null);
	}, { signal });
	window.addEventListener('online', resume, { signal });
	const timer = window.setInterval(resume, 5 * 60_000);
	return {
		check,
		destroy() {
			lifecycle.abort();
			window.clearInterval(timer);
		}
	};
}
