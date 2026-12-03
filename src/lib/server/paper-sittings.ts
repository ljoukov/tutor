import { getFirestore, learnerDocument } from './firestore.js';
import { newPaperSitting, paperMarks, type ActivePaper, type PaperSitting } from '#lib/papers/sitting.js';

export class PaperStoreError extends Error {
	readonly status: number;
	constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function activePaperSitting(account: string): Promise<ActivePaper | null> {
	const learner = learnerDocument(getFirestore(), account);
	const record = (await learner.collection('paperStatus').doc('active').get()).data() as ActivePaper | undefined;
	return record && record.deadline > Date.now() ? record : null;
}

export async function readPaperSitting(account: string, year: number, id?: string) {
	const learner = learnerDocument(getFirestore(), account);
	const selected = id ?? (await learner.collection('paperYears').doc(String(year)).get()).get('latest') as string | undefined;
	if (!selected) return null;
	const sitting = (await learner.collection('paperSittings').doc(selected).get()).data() as PaperSitting | undefined;
	if (!sitting || sitting.year !== year) return null;
	// The recorded deadline remains authoritative while the student's browser is closed.
	if (!sitting.finishedAt && sitting.deadline <= Date.now()) sitting.finishedAt = sitting.deadline;
	return sitting;
}

export async function startPaperSitting(account: string, year: number, id: string) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const active = learner.collection('paperStatus').doc('active');
	const selected = learner.collection('paperYears').doc(String(year));
	const ref = learner.collection('paperSittings').doc(id);
	return db.runTransaction(async (tx) => {
		const [lock, prior] = await tx.getAll(active, ref);
		if (prior.exists) {
			const saved = prior.data() as PaperSitting;
			if (saved.year !== year) throw new PaperStoreError(409, 'This sitting belongs to another paper.');
			if (!saved.finishedAt && saved.deadline <= Date.now()) saved.finishedAt = saved.deadline;
			return saved;
		}
		const now = Date.now();
		if (lock.exists && lock.get('deadline') > now) {
			const sameYear = lock.get('year') === year;
			if (!sameYear) throw new PaperStoreError(409, `Finish the ${lock.get('year')} paper before starting another.`);
			const existing = await tx.get(learner.collection('paperSittings').doc(lock.get('id')));
			return existing.data() as PaperSitting;
		}
		const sitting = newPaperSitting(id, year, now);
		tx.create(ref, sitting);
		tx.set(active, { id, year, deadline: sitting.deadline });
		tx.set(selected, { latest: id });
		return sitting;
	});
}

export async function updatePaperSitting(
	account: string, year: number, id: string, action: 'save' | 'finish' | 'mark',
	answers: Record<string, string>, marks: Record<string, number | null>
) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const active = learner.collection('paperStatus').doc('active');
	const ref = learner.collection('paperSittings').doc(id);
	return db.runTransaction(async (tx) => {
		const [record, lock] = await tx.getAll(ref, active);
		const saved = record.data() as PaperSitting | undefined;
		if (!saved || saved.year !== year) throw new PaperStoreError(404, 'Paper sitting not found.');
		const now = Date.now();
		const closed = saved.finishedAt ?? (now >= saved.deadline ? saved.deadline : null);
		if (action === 'mark' && !closed) throw new PaperStoreError(409, 'Hand in your paper before marking.');
		const next = { ...saved, finishedAt: closed ?? (action === 'finish' ? now : null) };
		if (!closed && action !== 'mark') next.answers = { ...saved.answers, ...answers };
		// Firestore documents have a 1 MiB limit; report an actionable error before committing.
		if (Buffer.byteLength(JSON.stringify(next.answers)) > 760_000) throw new PaperStoreError(413, 'Your paper is too large to save. Shorten an answer and try again.');
		if (action === 'mark') next.marks = paperMarks(saved.marks, marks);
		tx.set(ref, next);
		if (next.finishedAt && lock.get('id') === id) tx.delete(active);
		return next;
	});
}

export function readGuestPaperCookie(value?: string): ActivePaper | null {
	if (!value) return null;
	try {
		const s = JSON.parse(value) as ActivePaper;
		if (typeof s.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(s.id) || !Number.isInteger(s.year) || s.year < 2007 || s.year > 2026 ||
			!Number.isSafeInteger(s.deadline) || s.deadline <= Date.now() || s.deadline > Date.now() + 3 * 3600_000 + 60_000) return null;
		return { id: s.id, year: s.year, deadline: s.deadline };
	} catch { return null; }
}
