import { createContext } from 'svelte';
import { resolve } from '$app/paths';
import { invalidate } from '$app/navigation';
import { activePaperKey, parseLocal, writeLocal, type ActivePaper, type PaperStatus } from './sitting.js';

type IncomingStatus = PaperStatus | Promise<PaperStatus>;

function currentPaper(saved: ActivePaper | null) {
	return saved && saved.deadline > Date.now() ? saved : null;
}

class PaperLock {
	active = $state<ActivePaper | null>(null);
	status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	private account: string | null | undefined;

	constructor(initial: IncomingStatus) {
		if ('activePaper' in initial) {
			this.active = currentPaper(initial.activePaper);
			this.status = initial.paperStatusUnavailable ? 'unavailable' : 'ready';
		}
	}

	get allowsAssistance() { return this.status === 'ready' && !this.active; }

	bind(account: string | null, initial: IncomingStatus) {
		const key = activePaperKey(account);
		const previousAccount = this.account;
		this.account = account;
		if (previousAccount !== account) this.active = currentPaper(parseLocal<ActivePaper>(key));
		let version = 0;
		let fetching = false;
		let disposed = false;
		let initialPending = !('activePaper' in initial);
		const apply = (result: PaperStatus) => {
			if (result.paperStatusUnavailable) {
				this.status = 'unavailable';
				return;
			}
			if (account) writeLocal(key, result.activePaper);
			this.active = currentPaper(account ? result.activePaper : parseLocal<ActivePaper>(key));
			this.status = 'ready';
		};
		const localChange = (e: Event) => {
			if (e instanceof StorageEvent && e.key !== key && e.key !== null) return;
			const active = currentPaper(parseLocal<ActivePaper>(key));
			if (active?.id === this.active?.id && active?.deadline === this.active?.deadline) return;
			version++;
			this.active = active;
			if (e instanceof StorageEvent) void invalidate('bio:paper-status');
		};
		const checkServer = async () => {
			if (!account || document.visibilityState === 'hidden' || fetching || initialPending) return;
			const at = version;
			fetching = true;
			try {
				const response = await fetch(resolve('/api/papers/sitting'), { headers: { 'x-paper-account': account } });
				if (!response.ok) throw new Error('Paper status unavailable');
				const { active } = await response.json() as { active: ActivePaper | null };
				if (!disposed && version === at) {
					const previous = this.active;
					apply({ activePaper: active, paperStatusUnavailable: false });
					if (previous?.id !== active?.id) void invalidate('bio:paper-status');
				}
			} catch {
				if (!disposed && version === at && this.status === 'loading') this.status = 'unavailable';
			}
			finally {
				fetching = false;
				if (!disposed && version !== at && this.status === 'loading') void checkServer();
			}
		};
		if ('activePaper' in initial) apply(initial);
		else {
			this.status = 'loading';
			void initial.then((result) => {
				if (disposed) return;
				initialPending = false;
				if (version === 0) apply(result);
				else if (this.status === 'loading') void checkServer();
			}, () => {
				if (disposed) return;
				initialPending = false;
				this.status = 'unavailable';
			});
		}
		window.addEventListener('storage', localChange);
		window.addEventListener('bio-paper-change', localChange);
		window.addEventListener('focus', checkServer);
		document.addEventListener('visibilitychange', checkServer);
		const tick = window.setInterval(() => {
			if (this.active && Date.now() >= this.active.deadline) this.active = null;
		}, 1000);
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
export const providePaperLock = (initial: IncomingStatus) => setLock(new PaperLock(initial));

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
