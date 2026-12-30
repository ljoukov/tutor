import { resolve } from '$app/paths';
import { updatePaperLock } from './lock.svelte';
import { activePaperKey, changePaperClock, maxAnswerLength, newPaperSitting, paperActive, paperLock, paperMarks, paperOwner, parseLocal, writeLocal, type ActivePaper, type PaperSitting } from './sitting';

class PaperChanged extends Error {}
type DraftJournal = {
	answers: Record<string, string>;
	marks: Record<string, number | null>;
	clockVersion?: number;
};

export class PaperSession {
	sitting = $state<PaperSitting | null>(null);
	ready = $state(false);
	busy = $state(false);
	syncing = $state(false);
	message = $state('');
	retryFinish = $state(false);
	clockSyncing = $state(false);
	clockError = $state('');
	private allowed = $state(true);
	now = $state(Date.now());
	recovery = $state<Record<string, string>>({});
	private confirmed: Record<string, string> = {};
	private saveBy = 0;
	private finalFlush = '';
	private skew = 0;
	private dirtyAnswers: Record<string, string> = {};
	private dirtyMarks: Record<string, number | null> = {};
	private timer?: ReturnType<typeof setTimeout>;
	private pauseRetry?: ReturnType<typeof setTimeout>;
	private flight: Promise<boolean> | null = null;
	private prefix: string;
	private stopped = false;
	private revision = 0;
	private requestNumber = 0;

	get blocked() {
		return !this.allowed || this.clockSyncing || Boolean(this.clockError) || this.sitting?.pausedAt != null;
	}

	constructor(readonly year: number, readonly account: string | null, private readonly setLock = updatePaperLock) {
		this.prefix = `bio:paper:${paperOwner(account)}:${year}:`;
	}

	async open(requested: string | null) {
		try {
			if (this.account) {
				const query = new URLSearchParams({ year: String(this.year) });
				if (requested) query.set('id', requested);
				this.sitting = await this.request('?' + query);
			} else {
				const id = requested || parseLocal<string>(this.prefix + 'latest');
				this.sitting = id ? parseLocal<PaperSitting>(this.prefix + id) : null;
			}
			if (this.stopped) return;
			const saved = this.sitting;
			if (saved) {
				if (this.account) {
					const edits = parseLocal<DraftJournal>(this.prefix + saved.id + ':edits');
					this.recovery = parseLocal<Record<string, string>>(this.prefix + saved.id + ':recovery') ?? {};
					this.dirtyAnswers = edits?.answers ?? {};
					this.dirtyMarks = edits?.marks ?? {};
					this.restore(saved, edits?.clockVersion);
					if (edits) this.persist();
				}
				this.stamp();
				if (this.hasEdits() && !saved.finishedAt) this.schedule();
				if (saved.finishedAt && Object.keys(this.dirtyMarks).length) this.schedule();
			}
			this.ready = true;
			this.message = '';
			await this.syncClock();
			this.tick();
		} catch (e) { this.message = this.explain(e); }
	}

	private async request(query: string, payload?: object, keepalive = false): Promise<PaperSitting | null> {
		const number = ++this.requestNumber;
		const response = await fetch(resolve('/api/papers/sitting') + query, {
			method: payload ? 'POST' : 'GET',
			headers: { 'x-paper-account': this.account!, ...(payload && { 'content-type': 'application/json' }) },
			body: payload ? JSON.stringify(payload) : undefined, keepalive, signal: AbortSignal.timeout(15_000)
		});
		const data = await response.json();
		if (response.status === 409) throw new PaperChanged(data.message);
		if (!response.ok) throw new Error(data.message || 'Could not save this paper.');
		if (number === this.requestNumber) {
			this.skew = data.now - Date.now();
			this.now = data.now;
		}
		return data.sitting ?? null;
	}

	private explain(e: unknown) {
		if (e instanceof DOMException && e.name === 'TimeoutError') return 'Could not reach BIO. Try again.';
		return e instanceof Error && !(e instanceof TypeError) ? e.message : 'Could not reach BIO. Try again.';
	}

	private stamp() {
		const s = this.sitting;
		if (!s || this.stopped) return;
		const current = parseLocal<ActivePaper>(activePaperKey(this.account));
		if (!s.finishedAt && paperActive(s, this.now)) this.setLock(this.account, paperLock(s));
		else if (current?.id === s.id) this.setLock(this.account, null);
	}

	async setAllowed(allowed: boolean) {
		this.allowed = allowed;
		if (allowed) clearTimeout(this.pauseRetry);
		if (this.clockError && allowed) await this.retryClock();
		else await this.syncClock();
	}

	async retryClock() {
		if (this.clockSyncing || this.busy || this.stopped) return;
		if (this.clockError && (this.allowed || this.sitting?.pausedAt != null) && !await this.refresh()) return;
		this.clockError = '';
		await this.syncClock();
	}

	// Serialize rapid exit/re-entry. A pause carries the last edit so an older
	// autosave can neither delay the clock nor overwrite it after a resume.
	private async syncClock() {
		if (this.clockSyncing || this.busy || this.clockError) return;
		while (this.sitting && !this.sitting.finishedAt && this.allowed === (this.sitting.pausedAt != null)) {
			const s: PaperSitting = this.sitting;
			const action = this.allowed ? 'resume' : 'pause';
			this.clockSyncing = true;
			this.clearSchedule();
			this.revision++;
			try {
				let next: PaperSitting | null;
				if (this.account) {
					const body = { action, year: s.year, id: s.id, clockVersion: s.clockVersion, answers: {} as Record<string, string> };
					// Keepalive bodies are limited to 64 KiB. Larger drafts stay in
					// the local journal for the first save after resuming.
					if (action === 'pause') {
						const patch = Object.fromEntries(Object.entries(this.dirtyAnswers).filter(([, answer]) => answer.length <= maxAnswerLength));
						if (new Blob([JSON.stringify(patch)]).size < 59000) body.answers = patch;
					}
					next = await this.request('', body, action === 'pause');
					if (!next || (!next.finishedAt && (next.pausedAt != null) !== (action === 'pause'))) {
						throw new Error('Could not confirm the paper timer. Try again.');
					}
					this.restore(next, (s.clockVersion ?? 0) + 1);
				} else {
					const local = parseLocal<PaperSitting>(this.prefix + s.id) ?? s;
					next = changePaperClock(local, action, Date.now());
					if (!paperActive(next)) next.finishedAt ??= next.deadline;
				}
				this.sitting = next;
				this.message = '';
				if (!this.stopped || !this.account) this.persist();
				this.stamp();
				this.finalFlush = '';
			} catch (e) {
				this.clockError = this.explain(e);
				if (!this.allowed && !this.stopped && !(e instanceof PaperChanged)) {
					clearTimeout(this.pauseRetry);
					this.pauseRetry = setTimeout(() => { if (this.clockError && !this.allowed) void this.retryClock(); }, 5000);
				}
				break;
			} finally {
				this.clockSyncing = false;
			}
		}
		this.schedule();
	}

	private restore(next: PaperSitting, version = 0) {
		this.confirmed = { ...next.answers };
		// A pause can have succeeded on unload without a reply. A subsequent
		// resume, however, may have introduced newer work in another window.
		if (next.finishedAt || (next.clockVersion ?? 0) > version + Number(next.pausedAt != null)) {
			this.keepRecovery(next);
		} else {
			for (const [key, value] of Object.entries(this.dirtyAnswers)) {
				if (next.answers[key] === value) delete this.dirtyAnswers[key];
			}
			Object.assign(next.answers, this.dirtyAnswers);
		}
		next.marks = paperMarks(next.marks, this.dirtyMarks);
	}

	// A deadline or hand-in from another device may reject these local revisions.
	// Only a matching value in a server response acknowledges an answer.
	private keepRecovery(result: PaperSitting) {
		this.retryFinish = false;
		const local = { ...this.recovery, ...this.dirtyAnswers };
		const unmatched = Object.fromEntries(Object.entries(local).filter(([key, value]) => value !== (result.answers[key] ?? '')));
		this.recovery = unmatched;
		const saved = writeLocal(this.prefix + result.id + ':recovery', Object.keys(unmatched).length ? unmatched : null);
		// If storage is full, retain the existing :edits journal for recovery on reload.
		if (saved) this.dirtyAnswers = {};
	}

	private persist() {
		const s = this.sitting;
		if (!s) return;
		const ok = this.account
			? writeLocal(this.prefix + s.id + ':edits', this.hasEdits() ? { answers: this.dirtyAnswers, marks: this.dirtyMarks, clockVersion: s.clockVersion } : null)
			: writeLocal(this.prefix + s.id, s);
		if (!ok) this.message = 'This browser could not keep a local copy of your answers.';
	}
	private hasEdits() { return Boolean(Object.keys(this.dirtyAnswers).length || Object.keys(this.dirtyMarks).length); }
	private clearSchedule() {
		clearTimeout(this.timer);
		this.timer = undefined;
		this.saveBy = 0;
	}

	private schedule() {
		if (!this.account || !this.hasEdits() || this.flight || this.busy || this.stopped || this.blocked) return;
		const now = Date.now();
		this.saveBy ||= now + 1500;
		const deadline = this.sitting?.finishedAt ? Infinity : (this.sitting?.deadline ?? Infinity) - this.skew;
		// Pause briefly for ordinary typing, cap the wait during continuous typing,
		// and leave a network round trip before the deadline.
		const delay = Math.max(0, Math.min(400, this.saveBy - now, deadline - now - 1200));
		clearTimeout(this.timer);
		this.timer = setTimeout(() => { this.clearSchedule(); void this.flush(); }, delay);
	}

	async start() {
		if (this.busy || this.blocked || this.stopped) return;
		this.busy = true;
		this.revision++;
		this.message = '';
		if (this.account && this.hasEdits() && !await this.flush()) { this.busy = false; return; }
		if (!this.allowed || this.stopped) { this.busy = false; return; }
		const id = crypto.randomUUID();
		try {
			if (this.account) this.sitting = await this.request('', { action: 'start', year: this.year, id });
			else {
				const active = parseLocal<ActivePaper>(activePaperKey(null));
				if (active && paperActive(active) && active.year !== this.year) throw new Error(`Finish the ${active.year} paper before starting another.`);
				this.sitting = active && paperActive(active) ? parseLocal<PaperSitting>(this.prefix + active.id) : null;
				this.sitting ??= newPaperSitting(id, this.year, Date.now());
			}
			if (!this.sitting) throw new Error('Could not start this paper.');
			this.dirtyAnswers = {};
			this.dirtyMarks = {};
			this.recovery = {};
			this.confirmed = { ...this.sitting.answers };
			writeLocal(this.prefix + 'latest', this.sitting.id);
			this.persist();
			this.stamp();
			this.tick();
		} catch (e) { this.message = this.explain(e); }
		finally { this.busy = false; await this.syncClock(); }
	}

	answer(key: string, value: string) {
		const s = this.sitting;
		if (!s || s.finishedAt || this.busy || this.blocked || Date.now() + this.skew >= s.deadline) return;
		if (!this.account) {
			const latest = parseLocal<PaperSitting>(this.prefix + s.id);
			if (latest && (latest.finishedAt || latest.clockVersion !== s.clockVersion)) { this.sitting = latest; this.stamp(); return; }
			if (latest) s.answers = latest.answers;
		}
		s.answers[key] = value;
		this.dirtyAnswers[key] = value;
		this.persist();
		this.schedule();
	}

	mark(key: string, value: number | null) {
		const s = this.sitting;
		if (!s?.finishedAt || (value !== null && !Number.isInteger(value))) return;
		if (!this.account) {
			const latest = parseLocal<PaperSitting>(this.prefix + s.id);
			if (latest) s.marks = latest.marks;
		}
		s.marks = paperMarks(s.marks, { [key]: value });
		this.dirtyMarks[key] = value;
		this.persist();
		this.schedule();
	}

	tick() {
		if (this.blocked) return;
		this.now = Date.now() + this.skew;
		const s = this.sitting;
		if (s && !s.finishedAt && s.deadline > this.now && s.deadline - this.now <= 1500 &&
			this.account && this.hasEdits() && !this.busy && !this.flight && this.finalFlush !== s.id) {
			this.finalFlush = s.id;
			this.clearSchedule();
			void this.flush();
		}
		if (s && !s.finishedAt && s.deadline <= this.now && !this.busy && !this.retryFinish) {
			if (this.account) {
				s.answers = { ...this.confirmed };
				// Do not release the lock or show marking until the server confirms
				// expiry. Another window may have paused or extended this deadline.
				this.recovery = { ...this.recovery, ...this.dirtyAnswers };
				void this.handIn();
			} else {
				s.finishedAt = s.deadline;
				this.stamp();
				this.persist();
			}
		}
	}

	async flush(): Promise<boolean> {
		if (this.flight) return this.flight;
		const s = this.sitting;
		if (!s || !this.account || !this.hasEdits()) return true;
		if (this.blocked) return false;
		this.syncing = true;
		const revision = ++this.revision;
		const answers = { ...this.dirtyAnswers };
		const marks = { ...this.dirtyMarks };
		const action = s.finishedAt ? Object.keys(marks).length ? 'mark' : 'finish' : 'save';
		this.flight = this.request('', { action, year: s.year, id: s.id, clockVersion: s.clockVersion, answers, marks })
			.then((result) => {
				if (this.stopped || revision !== this.revision || !result || this.sitting?.id !== result.id) return true;
				if (this.sitting.finishedAt && !result.finishedAt) return true;
				this.confirmed = { ...result.answers };
				if (action === 'mark') {
					for (const [key, value] of Object.entries(marks)) {
						if (this.dirtyMarks[key] === value && (result.marks[key] ?? null) === value) delete this.dirtyMarks[key];
					}
				}
				if (result.finishedAt) {
					this.keepRecovery(result);
					result.marks = paperMarks(result.marks, this.dirtyMarks);
					this.sitting = result;
					this.stamp();
				} else {
					for (const [key, value] of Object.entries(answers)) {
						if (this.dirtyAnswers[key] === value && (result.answers[key] ?? '') === value) delete this.dirtyAnswers[key];
					}
					s.answers = { ...result.answers, ...this.dirtyAnswers };
				}
				this.persist();
				this.message = '';
				return true;
			}).catch((e) => {
				if (revision !== this.revision) return true;
				if (e instanceof PaperChanged) this.clockError = this.explain(e);
				else this.message = this.explain(e);
				return false;
			})
			.finally(() => { this.flight = null; this.syncing = false; });
		const ok = await this.flight;
		if (ok && this.hasEdits() && !this.stopped) this.schedule();
		return ok;
	}

	async handIn() {
		const s = this.sitting;
		if (!s || this.busy || this.blocked || s.finishedAt) return;
		const elapsed = this.now >= s.deadline;
		this.busy = true;
		this.revision++;
		this.clearSchedule();
		this.message = '';
		try {
			// The finish transaction freezes the entire outstanding patch. Waiting for a
			// slower autosave first could push an on-time hand-in past the deadline.
			if (this.account) {
				// On apparent expiry, ask the server to check its deadline without
				// forcing hand-in if the device clock has jumped ahead.
				const result = await this.request('', {
					action: elapsed ? 'save' : 'finish', year: s.year, id: s.id, clockVersion: s.clockVersion,
					answers: elapsed ? {} : this.dirtyAnswers
				});
				if (elapsed && result && !result.finishedAt) {
					this.restore(result, s.clockVersion);
					this.sitting = result;
					this.retryFinish = false;
					return;
				}
				if (!result?.finishedAt) throw new Error('Could not hand in your paper.');
				this.confirmed = { ...result.answers };
				this.keepRecovery(result);
				result.marks = paperMarks(result.marks, this.dirtyMarks);
				this.sitting = result;
			} else {
				this.sitting = parseLocal<PaperSitting>(this.prefix + s.id) ?? s;
				if (this.sitting.clockVersion !== s.clockVersion || this.sitting.pausedAt != null) return;
				this.sitting.finishedAt ??= Math.min(Date.now(), s.deadline);
			}
			this.persist();
			this.stamp();
		} catch (e) {
			if (e instanceof PaperChanged) { this.clockError = this.explain(e); return; }
			this.retryFinish = true;
			this.message = this.explain(e);
		} finally { this.busy = false; await this.syncClock(); }
	}

	async refresh() {
		const s = this.sitting;
		if (!s || this.busy || this.syncing || this.stopped || this.clockSyncing) return false;
		const revision = this.revision;
		const next = this.account
			? await this.request('?' + new URLSearchParams({ year: String(this.year), id: s.id })).catch(() => null)
			: parseLocal<PaperSitting>(this.prefix + s.id);
		if (!next || this.stopped || revision !== this.revision || this.sitting?.id !== next.id || this.busy || this.syncing) return false;
		if (s.finishedAt && !next.finishedAt) return false;
		if (this.account) this.restore(next, s.clockVersion);
		this.sitting = next;
		if (this.account && (next.finishedAt || s.clockVersion !== next.clockVersion)) this.persist();
		this.stamp();
		this.tick();
		return true;
	}
	readonly leaveBound = () => this.leave();
	leave() {
		const s = this.sitting;
		void this.setAllowed(false);
		if (!s?.finishedAt || !this.account || !this.hasEdits()) return;
		const body = { action: Object.keys(this.dirtyMarks).length ? 'mark' : 'finish', year: s.year, id: s.id, clockVersion: s.clockVersion, answers: this.dirtyAnswers, marks: this.dirtyMarks };
		// Local pending edits are also restored if the browser drops its final request.
		if (new Blob([JSON.stringify(body)]).size < 60000) void this.request('', body, true).catch(() => {});
	}
	dispose() { this.leave(); this.stopped = true; clearTimeout(this.timer); clearTimeout(this.pauseRetry); }
}
