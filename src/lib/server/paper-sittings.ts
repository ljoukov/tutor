import { exerciseYears, reserveFromIds } from '#lib/papers/reserve.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { changePaperClock, newPaperSitting, paperActive, paperLock, paperMarks, type ActivePaper, type PaperSitting } from '#lib/papers/sitting.js';

export class PaperStoreError extends Error {
	readonly status: number;
	constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function activePaperSitting(account: string): Promise<ActivePaper | null> {
	const learner = learnerDocument(getFirestore(), account);
	const record = (await learner.collection('paperStatus').doc('active').get()).data() as ActivePaper | undefined;
	return record && paperActive(record) ? record : null;
}

/** Keep the same marker for practice releases and timed attempts. */
export async function openedPaperYears(account: string): Promise<number[]> {
	const learner = learnerDocument(getFirestore(), account);
	const [opened, written] = await Promise.all([
		learner.collection('paperYears').select().get(),
		learner.collection('textCompletions').select().get()
	]);
	return [...new Set([...opened.docs.map(doc => Number(doc.id)), ...written.docs.flatMap(doc => exerciseYears(doc.id))])];
}

export async function releasePaper(account: string, year: number) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const ref = learner.collection('paperYears').doc(String(year));
	await db.runTransaction(async (tx) => {
		const [lock, prior] = await tx.getAll(learner.collection('paperStatus').doc('active'), ref);
		if (paperActive(lock.data())) throw new PaperStoreError(423, 'Finish your paper first.');
		if (!prior.exists) tx.create(ref, { openedAt: Date.now() });
	});
}

export async function readPaperSitting(account: string, year: number, id?: string) {
	const learner = learnerDocument(getFirestore(), account);
	const selected = id ?? (await learner.collection('paperYears').doc(String(year)).get()).get('latest') as string | undefined;
	if (!selected) return null;
	const sitting = (await learner.collection('paperSittings').doc(selected).get()).data() as PaperSitting | undefined;
	if (!sitting || sitting.year !== year) return null;
	if (!sitting.finishedAt && !paperActive(sitting)) sitting.finishedAt = sitting.deadline;
	return sitting;
}

export async function startPaperSitting(account: string, year: number, id: string) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const active = learner.collection('paperStatus').doc('active');
	const selected = learner.collection('paperYears').doc(String(year));
	const ref = learner.collection('paperSittings').doc(id);
	return db.runTransaction(async (tx) => {
		const [lock, prior, previousYear] = await tx.getAll(active, ref, selected);
		const now = Date.now();
		if (paperActive(lock.data(), now)) {
			if (lock.get('year') !== year) throw new PaperStoreError(409, `Finish the ${lock.get('year')} paper before starting another.`);
			const existing = lock.get('id') === id ? prior : await tx.get(learner.collection('paperSittings').doc(lock.get('id')));
			return existing.data() as PaperSitting;
		}
		if (prior.exists) {
			const saved = prior.data() as PaperSitting;
			if (saved.year !== year) throw new PaperStoreError(409, 'This sitting belongs to another paper.');
			if (!saved.finishedAt && !paperActive(saved)) saved.finishedAt = saved.deadline;
			return saved;
		}
		const sitting = newPaperSitting(id, year, now);
		if (previousYear.get('latest')) sitting.exposure = 'repeat';
		else if (previousYear.exists) sitting.exposure = 'practice';
		else {
			// Freeze this at the start. Reviewing material after handing in must
			// never turn an earlier protected sitting into a practice result.
			const [coding, written] = await Promise.all([
				tx.get(learner.collection('questions').select()),
				tx.get(learner.collection('textCompletions').select())
			]);
			const reserved = reserveFromIds(coding.docs.map(doc => doc.id),
				written.docs.flatMap(doc => exerciseYears(doc.id)));
			if (reserved.has(year)) sitting.exposure = 'reserved';
			else if ([...coding.docs, ...written.docs].some(doc => exerciseYears(doc.id).includes(year))) sitting.exposure = 'practice';
		}
		tx.create(ref, sitting);
		tx.set(active, paperLock(sitting));
		tx.set(selected, { latest: id });
		return sitting;
	});
}

export async function updatePaperSitting(
	account: string, year: number, id: string, action: 'save' | 'finish' | 'mark' | 'pause' | 'resume',
	answers: Record<string, string>, marks: Record<string, number | null>, clockVersion = 0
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
		const closed = saved.finishedAt ?? (paperActive(saved, now) ? null : saved.deadline);
		if (paperActive(lock.data(), now) && lock.get('id') !== id) throw new PaperStoreError(423, 'Finish your current paper first.');
		if (action === 'mark' && !closed) throw new PaperStoreError(409, 'Hand in your paper before marking.');
		let next = { ...saved, finishedAt: closed };
		if (!closed) {
			// Retrying a transition after a lost reply must never add time twice.
			if ((action === 'pause' && saved.pausedAt != null) || (action === 'resume' && saved.pausedAt == null)) return saved;
			if (lock.get('id') !== id || clockVersion !== (saved.clockVersion ?? 0) ||
				(saved.pausedAt != null && action !== 'resume')) {
				throw new PaperStoreError(409, 'This paper changed in another window. Reopen it to continue.');
			}
			if (action === 'pause' || action === 'resume') {
				next = changePaperClock(saved, action, now);
				tx.set(active, paperLock(next));
			}
			if (action !== 'resume') next.answers = { ...saved.answers, ...answers };
			if (action === 'finish') next.finishedAt = now;
		}
		// Firestore documents have a 1 MiB limit; report an actionable error before committing.
		if (Buffer.byteLength(JSON.stringify(next.answers)) > 760_000) {
			// The draft journal retains any edits missing from the pause reply.
			if (action === 'pause') next.answers = saved.answers;
			else throw new PaperStoreError(413, 'Your paper is too large to save. Shorten an answer and try again.');
		}
		if (action === 'mark') next.marks = paperMarks(saved.marks, marks);
		tx.set(ref, next);
		if (next.finishedAt && lock.get('id') === id) tx.delete(active);
		return next;
	});
}
