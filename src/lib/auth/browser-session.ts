const signOutSignal = 'bio:signed-out';

export function announceSignOut() {
	try { localStorage.setItem(signOutSignal, String(Date.now())); } catch { /* Private storage can be unavailable. */ }
}

export function watchLearnerSession(account: string) {
	const controller = new AbortController();
	let checking: AbortController | undefined;

	async function check() {
		// A request suspended with the tab must not block a fresh session check.
		checking?.abort();
		const read = new AbortController();
		checking = read;
		const timeout = window.setTimeout(() => read.abort(), 10_000);
		try {
			const response = await fetch('/api/session', { cache: 'no-store', signal: read.signal });
			const id = response.ok ? (await response.json()).id : undefined;
			const changed = typeof id === 'string' && id.length > 0 && id !== account;
			if (!read.signal.aborted && (response.status === 401 || changed)) {
				// A full document load rechecks the cookie and discards cached account data.
				location.reload();
			}
		} catch { /* The active editor stays available through a network interruption. */ }
		finally {
			clearTimeout(timeout);
			if (checking === read) checking = undefined;
		}
	}
	const options = { signal: controller.signal };
	window.addEventListener('storage', (event) => { if (event.key === signOutSignal) void check(); }, options);
	window.addEventListener('online', check, options);
	window.addEventListener('pageshow', (event) => { if (event.persisted) void check(); }, options);
	document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check(); }, options);
	return () => { controller.abort(); checking?.abort(); };
}
