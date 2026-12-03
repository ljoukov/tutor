const signOutSignal = 'bio:signed-out';

export function announceSignOut() {
	try { localStorage.setItem(signOutSignal, String(Date.now())); } catch { /* Private storage can be unavailable. */ }
}

export function watchLearnerSession(account: string) {
	const controller = new AbortController();
	let checking = false;

	async function check() {
		if (checking) return;
		checking = true;
		try {
			const response = await fetch('/api/session', { cache: 'no-store', signal: controller.signal });
			if (response.status === 401 || (response.ok && (await response.json()).id !== account)) {
				// A full document load rechecks the cookie and discards cached account data.
				location.reload();
			}
		} catch { /* The active editor stays available through a network interruption. */ }
		finally { checking = false; }
	}
	const options = { signal: controller.signal };
	window.addEventListener('storage', (event) => { if (event.key === signOutSignal) void check(); }, options);
	window.addEventListener('pageshow', (event) => { if (event.persisted) void check(); }, options);
	document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check(); }, options);
	return () => controller.abort();
}
