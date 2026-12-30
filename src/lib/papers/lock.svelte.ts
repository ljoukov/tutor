import { createContext, untrack } from 'svelte';
import { page } from '$app/state';
import { exerciseYears } from './reserve.js';
import { resolve } from '$app/paths';
import { invalidate } from '$app/navigation';
import { activePaperKey, paperActive, parseLocal, writeLocal, type ActivePaper, type PaperStatus } from './sitting.js';

type IncomingStatus = PaperStatus | Promise<PaperStatus>;

function currentPaper(saved: ActivePaper | null) {
	return saved && paperActive(saved) ? saved : null;
}

class PaperLock {
	active = $state<ActivePaper | null>(null);
	status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	openedYears = $state.raw<number[]>([]);
	private account: string | null | undefined;
	private pending = new Map<number, Promise<boolean>>();

	release(year: number) {
		const account = this.account;
		if (!this.allowsAssistance || !account) return Promise.resolve(false);
		if (this.openedYears.includes(year)) return Promise.resolve(true);
		const running = this.pending.get(year);
		if (running) return running;
		const request = fetch('/curriculum/papers/opened?year=' + year, {
			method: 'POST', headers: { 'x-paper-account': account }, keepalive: true
		}).then(response => {
			if (!response.ok || this.account !== account) return false;
			this.openedYears = [...new Set([...this.openedYears, year])];
			writeLocal('bio:papers:opened:' + account, this.openedYears);
			return true;
		}, () => false).finally(() => this.pending.delete(year));
		this.pending.set(year, request);
		return request;
	}

	constructor(initial: IncomingStatus) {
		if ('activePaper' in initial) {
			this.active = currentPaper(initial.activePaper);
			this.openedYears = initial.openedYears ?? [];
			this.status = initial.paperStatusUnavailable ? 'unavailable' : 'ready';
		}
	}

	get allowsAssistance() { return this.status === 'ready' && !this.active; }

	bind(account: string | null, initial: IncomingStatus) {
		const key = activePaperKey(account);
		const previousAccount = this.account;
		this.account = account;
		if (previousAccount !== account) {
			this.active = currentPaper(parseLocal<ActivePaper>(key));
			const cached = parseLocal<number[]>('bio:papers:opened:' + account);
			this.openedYears = Array.isArray(cached) ? cached.filter(Number.isInteger) : [];
			this.pending.clear();
		}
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
			if (result.openedYears) {
				this.openedYears = [...new Set([...untrack(() => this.openedYears), ...result.openedYears])];
			}
			this.active = currentPaper(account ? result.activePaper : parseLocal<ActivePaper>(key));
			this.status = 'ready';
		};
		const localChange = (e: Event) => {
			if (e instanceof StorageEvent && e.key !== key && e.key !== null) return;
			const active = currentPaper(parseLocal<ActivePaper>(key));
			if (active?.id === this.active?.id && active?.deadline === this.active?.deadline &&
				active?.clockVersion === this.active?.clockVersion) return;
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
			if (this.active && !paperActive(this.active)) {
				if (account) void checkServer();
				else this.active = null;
			}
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
export function providePaperLock(initial: IncomingStatus) {
	const lock = setLock(new PaperLock(initial));
	// A direct link, including a saved bookmark, can bypass the archive. Only
	// count actual navigation. Server preloads must never record an exposure.
	$effect(() => {
		if (!lock.allowsAssistance) return;
		const path = page.url.pathname;
		const paper = /^\/curriculum\/papers\/(\d{4})\/q[123]$/.exec(path);
		const exercise = /^\/(?:text|practice)\/([^/]+)/.exec(path);
		const years = paper ? [Number(paper[1])] : exercise ? exerciseYears(exercise[1]) : [];
		for (const year of years) untrack(() => { void lock.release(year); });
	});
	return lock;
}

export function updatePaperLock(account: string | null, active: ActivePaper | null) {
	const previous = parseLocal<ActivePaper>(activePaperKey(account));
	writeLocal(activePaperKey(account), active);
	window.dispatchEvent(new Event('bio-paper-change'));
	if (previous?.id !== active?.id) void invalidate('bio:paper-status');
}
