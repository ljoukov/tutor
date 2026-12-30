import { randomUUID } from 'node:crypto';
import { paperActive, type PaperSitting } from '#lib/papers/sitting.js';
import type { TextGrade } from '#lib/progress/text-completion.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { PaperStoreError } from './paper-sittings.js';
import { gradeTextAnswer } from './text-grader.js';
import { gradeSlots } from './text-completions.js';

export async function paperFeedback(
	account: string, sittingId: string, part: string, check: boolean, grade = gradeTextAnswer
): Promise<TextGrade | null> {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const sittingRef = learner.collection('paperSittings').doc(sittingId);
	const feedback = sittingRef.collection('writtenFeedback').doc(part);
	const active = learner.collection('paperStatus').doc('active');
	const lease = randomUUID();
	const work = await db.runTransaction(async (tx) => {
		const [sitting, lock, record] = await tx.getAll(sittingRef, active, feedback);
		const saved = sitting.data() as PaperSitting | undefined;
		const now = Date.now();
		if (!saved) throw new PaperStoreError(404, 'Paper sitting not found.');
		if (paperActive(lock.data(), now) || (!saved.finishedAt && paperActive(saved, now))) {
			throw new PaperStoreError(423, 'Answer checks open after hand-in.');
		}
		const subject = findWrittenSubject(`paper-${saved.year}-${part}`);
		if (!subject || subject.kind !== 'paper') throw new PaperStoreError(404, 'Written question not found.');
		const result = record.get('grade') as TextGrade | undefined;
		if (result || !check) return { result: result ?? null };
		const answer = saved.answers[part]?.trim();
		if (!answer) throw new PaperStoreError(422, 'No answer submitted.');
		if (record.get('leaseUntil') > now) throw new PaperStoreError(409, 'An answer check is already in progress.');
		const quota = learner.collection('textGradingStatus').doc('usage');
		const usage = await tx.get(quota);
		tx.set(quota, { calls: gradeSlots(usage.get('calls') ?? [], now) });
		tx.set(feedback, { lease, leaseUntil: now + 120_000 });
		return { subject, answer };
	});
	if (!work.subject) return work.result;

	try {
		const result = await grade(work.subject, work.answer);
		const blocked = await db.runTransaction(async (tx) => {
			const [record, lock] = await tx.getAll(feedback, active);
			if (record.get('lease') !== lease) throw new PaperStoreError(409, 'Another check has started. Try again.');
			tx.set(feedback, { grade: result });
			return paperActive(lock.data());
		});
		if (blocked) throw new PaperStoreError(423, 'Answer checks open after hand-in.');
		return result;
	} catch (error) {
		// A failed provider call is retryable. Never discard another request's result.
		await db.runTransaction(async (tx) => {
			if ((await tx.get(feedback)).get('lease') === lease) tx.delete(feedback);
		});
		throw error;
	}
}
