import type { DocumentReference, Transaction } from '@google-cloud/firestore';
import { logFailure } from './failure-log.js';
import { writtenActions } from '#lib/curriculum/round-one/written-practice.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import type { TextCompletion, WrittenResult } from '#lib/progress/text-completion.js';
import { getFirestore, learnerDocument } from './firestore.js';

type CorrectDates = Record<string, string>;

function credit(dates: CorrectDates, id: string, at: string) {
	if (!dates[id] || at < dates[id]) dates[id] = at;
}

// One small map per learner, separate from both the editable draft and the
// immutable attempt receipts. For older accounts project only successful
// receipts until the next grade saves the map. Reading Progress never writes.
async function correctDates(learner: DocumentReference, tx?: Transaction) {
	const ref = learner.collection('textGradingStatus').doc('firstCorrect');
	const saved = tx ? await tx.get(ref) : await ref.get();
	const dates = (saved.data() ?? {}) as CorrectDates;
	if (!saved.exists) {
		const query = learner.collection('textAttempts').where('grade.verdict', '==', 'correct')
			.select('questionId', 'recordedAt');
		const history = tx ? await tx.get(query) : await query.get();
		for (const doc of history.docs) credit(dates, doc.get('questionId'), doc.get('recordedAt'));
	}
	return { dates, saved };
}

// Read before enqueuePracticeAnalysis starts writing, then commit alongside
// the receipt. A late offline success can predate the latest draft.
export async function prepareWrittenCredit(tx: Transaction, learner: DocumentReference,
	completion: TextCompletion, previous?: TextCompletion) {
	const { dates, saved } = await correctDates(learner, tx);
	const id = completion.questionId;
	const before = dates[id];
	if (previous?.grade?.verdict === 'correct') credit(dates, id, previous.recordedAt);
	if (completion.grade?.verdict === 'correct') credit(dates, id, completion.recordedAt);
	return () => {
		if (!saved.exists || before !== dates[id]) tx.set(saved.ref, dates);
	};
}

// Grade one answer once. A correct written answer does not prove an implementation
// or that the method was chosen unprompted.
export async function readWrittenResults(uid: string): Promise<WrittenResult[] | null> {
	try {
		const learner = learnerDocument(getFirestore(), uid);
		const docs = await learner.collection('textCompletions').select('recordedAt', 'grade.verdict').get();
		if (docs.empty) return [];
		const { dates } = await correctDates(learner);
		const results: WrittenResult[] = [];
		for (const doc of docs.docs) {
			const subject = findWrittenSubject(doc.id);
			if (!subject) continue;
			const ids = writtenActions(doc.id);
			const techniques = roundTopics.flatMap(t => t.techniques.filter(item => ids.includes(item.id)).map(item => item.title));
			const verdict = doc.get('grade.verdict') ?? 'unmarked';
			const at = doc.get('recordedAt');
			// A legacy latest grade may predate the attempt collection.
			if (verdict === 'correct') credit(dates, doc.id, at);
			results.push({ id: doc.id, title: subject.title, at: dates[doc.id] ?? at,
				ids, verdict: dates[doc.id] ? 'correct' : verdict, techniques });
		}
		return results.sort((a, b) => b.at.localeCompare(a.at));
	} catch (error) {
		logFailure('progress.written', error);
		return null;
	}
}
