import { createContext } from 'svelte';
import { resolve } from '$app/paths';
import { invalidate } from '$app/navigation';
import { activePaperKey, parseLocal, writeLocal, type ActivePaper } from './sitting.js';

class PaperLock {
	active = $state<ActivePaper | null>(null);
	constructor(initial: ActivePaper | null) { this.active = initial; }

	bind(account: string | null, initial: ActivePaper | null) {
		const key = activePaperKey(account);
		const refresh = () => {
			const saved = parseLocal<ActivePaper>(key);
			this.active = saved && saved.deadline > Date.now() ? saved : null;
		};
		if (account) writeLocal(key, initial);
		refresh();
		let version = 0;
		let fetching = false;
		let disposed = false;
		const localChange = (e: Event) => {
			if (e instanceof StorageEvent && e.key !== key && e.key !== null) return;
			version++;
			refresh();
			if (e instanceof StorageEvent) void invalidate('bio:paper-status');
		};
		const checkServer = async () => {
			if (!account || document.visibilityState === 'hidden' || fetching) return;
			const at = version;
			fetching = true;
			try {
				const response = await fetch(resolve('/api/papers/sitting'), { headers: { 'x-paper-account': account } });
				if (!response.ok) return;
				const { active } = await response.json();
				if (!disposed && version === at) {
					const previous = parseLocal<ActivePaper>(key);
					writeLocal(key, active);
					refresh();
					if (previous?.id !== active?.id) void invalidate('bio:paper-status');
				}
			} catch { /* Keep the last known deadline if this device is offline. */ }
			finally { fetching = false; }
		};
		window.addEventListener('storage', localChange);
		window.addEventListener('bio-paper-change', localChange);
		window.addEventListener('focus', checkServer);
		document.addEventListener('visibilitychange', checkServer);
		const tick = window.setInterval(() => { if (this.active && Date.now() >= this.active.deadline) refresh(); }, 1000);
		return () => {
			disposed = true;
			clearInterval(tick);
			window.removeEventListener('storage', localChange);
			window.removeEventListener('bio-paper-change', localChange);
			window.removeEventListener('focus', checkServer);
			document.removeEventListener('visibilitychange', checkServer);
		};
	}
}

const [getLock, setLock] = createContext<PaperLock>();
export const getPaperLock = getLock;
export const providePaperLock = (initial: ActivePaper | null) => setLock(new PaperLock(initial));

export function updatePaperLock(account: string | null, active: ActivePaper | null) {
	const previous = parseLocal<ActivePaper>(activePaperKey(account));
	writeLocal(activePaperKey(account), active);
	if (!account) {
		const maxAge = active ? Math.max(0, Math.ceil((active.deadline - Date.now()) / 1000)) : 0;
		document.cookie = `bio_guest_paper=${active ? encodeURIComponent(JSON.stringify(active)) : ''}; Path=/; Max-Age=${maxAge}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
	}
	window.dispatchEvent(new Event('bio-paper-change'));
	if (previous?.id !== active?.id) void invalidate('bio:paper-status');
}
