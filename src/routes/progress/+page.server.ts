import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import { paperQuestions } from '#lib/server/paper-questions.js';
import type { PaperSitting } from '#lib/papers/sitting.js';
import type { PageServerLoad } from './$types';

async function readPaperResults(learnerId: string) {
	try {
		const sittings = await learnerDocument(getFirestore(), learnerId).collection('paperSittings')
			.orderBy('startedAt', 'desc').limit(4).select('year', 'deadline', 'finishedAt', 'marks').get();
		const now = Date.now();
		const papers = sittings.docs.flatMap((doc) => {
			const { year, marks, finishedAt, deadline } = doc.data() as Pick<PaperSitting, 'year' | 'marks' | 'finishedAt' | 'deadline'>;
			const endedAt = finishedAt ?? (deadline <= now ? deadline : null);
			if (!endedAt) return [];
			const questions = paperQuestions(year);
			const parts = questions.flatMap((question) => [
				{ id: 'q' + question.number, max: question.codeMarks },
				...question.parts.map((part) => ({ id: part.id, max: part.marks }))
			]);
			if (!parts.length) return [];
			const marked = parts.filter(({ id, max }) => Number.isInteger(marks?.[id]) && marks[id] >= 0 && marks[id] <= max);
			const complete = marked.length === parts.length;
			return [{
				id: doc.id, year, endedAt,
				score: complete ? marked.reduce((sum, { id }) => sum + marks[id], 0) : null,
				maximum: parts.reduce((sum, { max }) => sum + max, 0)
			}];
		}).slice(0, 3);
		return { papers, paperResultsUnavailable: false };
	} catch {
		return { papers: [], paperResultsUnavailable: true };
	}
}

export const load: PageServerLoad = ({ locals, depends }) => {
	depends('bio:paper-status');
	return {
		paperResults: locals.user && isFirestoreConfigured()
			? readPaperResults(locals.user.id)
			: { papers: [], paperResultsUnavailable: false }
	};
};
