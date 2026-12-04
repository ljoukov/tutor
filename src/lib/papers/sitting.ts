export const paperDuration = 3 * 60 * 60 * 1000;

export interface PaperQuestion {
	number: 1 | 2 | 3;
	title: string;
	url: string;
	codeMarks: number;
	rules?: string;
	diagram?: string;
	parts: { id: string; part: string; marks: number; prompt: string; setup?: string }[];
}

export interface PaperSitting {
	id: string;
	year: number;
	startedAt: number;
	deadline: number;
	finishedAt: number | null;
	answers: Record<string, string>;
	marks: Record<string, number>;
}

export interface ActivePaper {
	id: string;
	year: number;
	deadline: number;
}

export interface PaperStatus {
	activePaper: ActivePaper | null;
	paperStatusUnavailable: boolean;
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
