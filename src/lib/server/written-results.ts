import { logFailure } from './failure-log.js';
import { writtenActions } from '#lib/curriculum/round-one/written-practice.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import type { WrittenResult } from '#lib/progress/text-completion.js';
import { getFirestore, learnerDocument } from './firestore.js';

// Grade one answer once. A correct written answer does not prove an implementation
// or that the method was chosen unprompted.
export async function readWrittenResults(uid: string): Promise<WrittenResult[] | null> {
	try {
		const learner = learnerDocument(getFirestore(), uid);
		const docs = await learner.collection('textCompletions').select('recordedAt', 'grade.verdict').get();
		const results: WrittenResult[] = [];
		for (const doc of docs.docs) {
			const subject = findWrittenSubject(doc.id);
			if (!subject) continue;
			const ids = writtenActions(doc.id);
			const techniques = roundTopics.flatMap(t => t.techniques.filter(item => ids.includes(item.id)).map(item => item.title));
			results.push({ id: doc.id, title: subject.title, at: doc.get('recordedAt'),
				ids, verdict: doc.get('grade.verdict') ?? 'unmarked', techniques });
		}
		// The editor needs the latest draft, but a later revision must not erase
		// earned credit. Only look back for questions without a current success.
		const retry = results.filter(item => item.verdict !== 'correct');
		for (let i = 0; i < retry.length; i += 30) {
			const group = new Map(retry.slice(i, i + 30).map(item => [item.id, item]));
			const history = await learner.collection('textAttempts').where('questionId', 'in', [...group.keys()])
				.select('questionId', 'recordedAt', 'grade.verdict').get();
			for (const doc of history.docs) {
				const item = group.get(doc.get('questionId'));
				if (!item || doc.get('grade.verdict') !== 'correct') continue;
				const at = doc.get('recordedAt');
				if (item.verdict !== 'correct' || at > item.at) {
					item.verdict = 'correct';
					item.at = at;
				}
			}
		}
		return results.sort((a, b) => b.at.localeCompare(a.at));
	} catch (error) {
		logFailure('progress.written', error);
		return null;
	}
}
