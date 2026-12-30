export const paperDuration = 3 * 60 * 60 * 1000;
export const maxAnswerLength = 32000;

export interface PaperQuestion {
	number: 1 | 2 | 3;
	title: string;
	codeMarks: number;
	rules?: string;
	diagram?: string;
	parts: { id: string; part: string; marks: number; prompt: string; setup?: string }[];
}

export interface PaperSitting extends ActivePaper {
	startedAt: number;
	/** Exposure at the start of this sitting, independent of later practice. */
	exposure?: 'reserved' | 'practice' | 'repeat';
	finishedAt: number | null;
	answers: Record<string, string>;
	marks: Record<string, number>;
}

export interface ActivePaper {
	id: string;
	year: number;
	deadline: number;
	// A paused sitting holds the paper lock even after its original deadline.
	pausedAt?: number | null;
	clockVersion?: number;
}

export function paperActive(clock: { deadline?: number; pausedAt?: number | null } | null | undefined, now = Date.now()) {
	return clock?.pausedAt != null || (clock?.deadline ?? 0) > now;
}

export function paperLock({ id, year, deadline, pausedAt = null, clockVersion = 0 }: ActivePaper): ActivePaper {
	return { id, year, deadline, pausedAt, clockVersion };
}

export function changePaperClock(saved: PaperSitting, action: 'pause' | 'resume', now: number): PaperSitting {
	if (saved.finishedAt || !paperActive(saved, now) || (action === 'pause') === (saved.pausedAt != null)) return saved;
	const deadline = saved.deadline + Math.max(0, now - (saved.pausedAt ?? now));
	return { ...saved, deadline, pausedAt: action === 'pause' ? now : null, clockVersion: (saved.clockVersion ?? 0) + 1 };
}

export interface PaperStatus {
	activePaper: ActivePaper | null;
	paperStatusUnavailable: boolean;
	openedYears?: number[];
}

export function newPaperSitting(id: string, year: number, now: number): PaperSitting {
	return { id, year, startedAt: now, deadline: now + paperDuration, finishedAt: null, answers: {}, marks: {} };
}
export function paperOwner(account: string | null) {
	return encodeURIComponent(account ?? 'guest');
}
export function activePaperKey(account: string | null) {
	return 'bio:paper:active:' + paperOwner(account);
}
export function parseLocal<T>(key: string): T | null {
	try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
export function writeLocal(key: string, value: unknown) {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
		return true;
	} catch { return false; }
}

export function paperMarks(saved: Record<string, number>, changes: Record<string, number | null>) {
	const merged = { ...saved };
	for (const [key, value] of Object.entries(changes)) {
		if (value === null) delete merged[key];
		else merged[key] = value;
	}
	return merged;
}
