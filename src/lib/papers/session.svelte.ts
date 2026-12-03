import { resolve } from '$app/paths';
import { updatePaperLock } from './lock.svelte';
import { activePaperKey, newPaperSitting, paperMarks, paperOwner, parseLocal, writeLocal, type ActivePaper, type PaperSitting } from './sitting';

export class PaperSession {
	sitting = $state<PaperSitting | null>(null);
	ready = $state(false);
	busy = $state(false);
	syncing = $state(false);
	message = $state('');
	retryFinish = $state(false);
	now = $state(Date.now());
	recovery = $state<Record<string, string>>({});
	private confirmed: Record<string, string> = {};
	private saveBy = 0;
	private finalFlush = '';
	private skew = 0;
	private dirtyAnswers: Record<string, string> = {};
	private dirtyMarks: Record<string, number | null> = {};
	private timer?: ReturnType<typeof setTimeout>;
	private flight: Promise<boolean> | null = null;
	private prefix: string;
	private stopped = false;
	private revision = 0;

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
					const edits = parseLocal<{ answers: Record<string, string>; marks: Record<string, number | null> }>(this.prefix + saved.id + ':edits');
					this.recovery = parseLocal<Record<string, string>>(this.prefix + saved.id + ':recovery') ?? {};
					this.dirtyAnswers = edits?.answers ?? {};
					this.dirtyMarks = edits?.marks ?? {};
					this.confirmed = { ...saved.answers };
					if (saved.finishedAt) { this.keepRecovery(saved); this.persist(); }
					else Object.assign(saved.answers, this.dirtyAnswers);
					saved.marks = paperMarks(saved.marks, this.dirtyMarks);
				}
				this.stamp();
				if (this.hasEdits() && !saved.finishedAt) this.schedule();
				if (saved.finishedAt && Object.keys(this.dirtyMarks).length) this.schedule();
			}
			this.ready = true;
			this.message = '';
			this.tick();
		} catch (e) { this.message = this.explain(e); }
	}

	private async request(query: string, payload?: object, keepalive = false): Promise<PaperSitting | null> {
		const response = await fetch(resolve('/api/papers/sitting') + query, {
			method: payload ? 'POST' : 'GET',
			headers: { 'x-paper-account': this.account!, ...(payload && { 'content-type': 'application/json' }) },
			body: payload ? JSON.stringify(payload) : undefined, keepalive
		});
		const data = await response.json();
		if (!response.ok) throw new Error(data.message || 'Could not save this paper.');
		this.skew = data.now - Date.now();
		this.now = Date.now() + this.skew;
		return data.sitting ?? null;
	}

	private explain(e: unknown) {
		return e instanceof Error && !(e instanceof TypeError) ? e.message : 'Could not reach BIO. Try again.';
	}

	private stamp() {
		const s = this.sitting;
		if (!s || this.stopped) return;
		const current = parseLocal<ActivePaper>(activePaperKey(this.account));
		if (!s.finishedAt && s.deadline > this.now) this.setLock(this.account, { id: s.id, year: s.year, deadline: s.deadline });
		else if (current?.id === s.id) this.setLock(this.account, null);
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
			? writeLocal(this.prefix + s.id + ':edits', this.hasEdits() ? { answers: this.dirtyAnswers, marks: this.dirtyMarks } : null)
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
		if (!this.account || !this.hasEdits() || this.flight || this.busy || this.stopped) return;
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
		if (this.busy) return;
		this.busy = true;
		this.revision++;
		this.message = '';
		if (this.account && this.hasEdits() && !await this.flush()) { this.busy = false; return; }
		const id = crypto.randomUUID();
		try {
			if (this.account) this.sitting = await this.request('', { action: 'start', year: this.year, id });
			else {
				const active = parseLocal<ActivePaper>(activePaperKey(null));
				if (active && active.deadline > Date.now() && active.year !== this.year) throw new Error(`Finish the ${active.year} paper before starting another.`);
				this.sitting = active && active.deadline > Date.now() ? parseLocal<PaperSitting>(this.prefix + active.id) : null;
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
		finally { this.busy = false; }
	}

	answer(key: string, value: string) {
		const s = this.sitting;
		if (!s || s.finishedAt || this.busy || Date.now() + this.skew >= s.deadline) return;
		if (!this.account) {
			const latest = parseLocal<PaperSitting>(this.prefix + s.id);
			if (latest?.finishedAt) { this.sitting = latest; this.stamp(); return; }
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
		this.now = Date.now() + this.skew;
		const s = this.sitting;
		if (s && !s.finishedAt && s.deadline > this.now && s.deadline - this.now <= 1500 &&
			this.account && this.hasEdits() && !this.busy && !this.flight && this.finalFlush !== s.id) {
			this.finalFlush = s.id;
			this.clearSchedule();
			void this.flush();
		}
		if (s && !s.finishedAt && s.deadline <= this.now && !this.busy) {
			s.finishedAt = s.deadline;
			if (this.account) {
				s.answers = { ...this.confirmed };
				// Keep the journal until an authoritative response arrives.
				this.recovery = { ...this.recovery, ...this.dirtyAnswers };
			}
			this.stamp();
			this.persist();
			if (this.account) void this.handIn();
		}
	}

	async flush(): Promise<boolean> {
		if (this.flight) return this.flight;
		const s = this.sitting;
		if (!s || !this.account || !this.hasEdits()) return true;
		this.syncing = true;
		this.revision++;
		const answers = { ...this.dirtyAnswers };
		const marks = { ...this.dirtyMarks };
		const action = s.finishedAt ? Object.keys(marks).length ? 'mark' : 'finish' : 'save';
		this.flight = this.request('', { action, year: s.year, id: s.id, answers, marks })
			.then((result) => {
				if (this.stopped || !result || this.sitting?.id !== result.id) return true;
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
			}).catch((e) => { this.message = this.explain(e); return false; })
			.finally(() => { this.flight = null; this.syncing = false; });
		const ok = await this.flight;
		if (ok && this.hasEdits() && !this.stopped) this.schedule();
		return ok;
	}

	async handIn() {
		const s = this.sitting;
		if (!s || this.busy) return;
		this.busy = true;
		this.revision++;
		this.clearSchedule();
		this.message = '';
		try {
			// The finish transaction freezes the entire outstanding patch. Waiting for a
			// slower autosave first could push an on-time hand-in past the deadline.
			if (this.account) {
				const result = await this.request('', { action: 'finish', year: s.year, id: s.id, answers: this.dirtyAnswers });
				if (!result?.finishedAt) throw new Error('Could not hand in your paper.');
				this.confirmed = { ...result.answers };
				this.keepRecovery(result);
				result.marks = paperMarks(result.marks, this.dirtyMarks);
				this.sitting = result;
			} else {
				this.sitting = parseLocal<PaperSitting>(this.prefix + s.id) ?? s;
				this.sitting.finishedAt ??= Math.min(Date.now(), s.deadline);
			}
			this.persist();
			this.stamp();
		} catch (e) {
			this.retryFinish = true;
			this.message = this.explain(e);
		} finally { this.busy = false; }
	}

	async refresh() {
		const s = this.sitting;
		if (!s || this.busy || this.syncing || this.stopped) return;
		const revision = this.revision;
		const next = this.account
			? await this.request('?' + new URLSearchParams({ year: String(this.year), id: s.id })).catch(() => null)
			: parseLocal<PaperSitting>(this.prefix + s.id);
		if (!next || this.stopped || revision !== this.revision || this.sitting?.id !== next.id || this.busy || this.syncing) return;
		if (s.finishedAt && !next.finishedAt) return;
		if (this.account) {
			this.confirmed = { ...next.answers };
			if (next.finishedAt) this.keepRecovery(next);
			else Object.assign(next.answers, this.dirtyAnswers);
			next.marks = paperMarks(next.marks, this.dirtyMarks);
		}
		this.sitting = next;
		if (this.account && next.finishedAt) this.persist();
		this.tick();
	}
	readonly leaveBound = () => this.leave();
	leave() {
		const s = this.sitting;
		if (!this.account || !s || !this.hasEdits()) return;
		const body = { action: s.finishedAt ? Object.keys(this.dirtyMarks).length ? 'mark' : 'finish' : 'save', year: s.year, id: s.id, answers: this.dirtyAnswers, marks: this.dirtyMarks };
		// Local pending edits are also restored if the browser drops its final request.
		if (new Blob([JSON.stringify(body)]).size < 60000) void this.request('', body, true).catch(() => {});
	}
	dispose() { this.stopped = true; clearTimeout(this.timer); this.leave(); }
}
