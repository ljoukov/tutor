import { paperActive, type PaperSitting } from '#lib/papers/sitting.js';
import type { RoundOnePaperEvidence } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { paperQuestions } from './paper-questions.js';

type SectionScore = Pick<RoundOnePaperEvidence, 'score' | 'maximum'>;
type PaperResult = RoundOnePaperEvidence & { id: string };

function combineSections(sections: SectionScore[]): SectionScore {
	const maximum = sections.reduce((total, section) => total + section.maximum, 0);
	const score = sections.reduce<number | null>((total, section) =>
		total === null || section.score === null ? null : total + section.score, 0);
	return { score, maximum };
}

function sectionScore(parts: { id: string; maximum: number }[], marks: PaperSitting['marks'] | undefined) {
	return combineSections(parts.map(({ id, maximum }) => {
		const mark = marks?.[id];
		return { score: mark !== undefined && Number.isInteger(mark) && mark >= 0 && mark <= maximum ? mark : null, maximum };
	}));
}

export async function readPaperResults(learnerId: string): Promise<PaperResult[] | null> {
	try {
		const sittings = await learnerDocument(getFirestore(), learnerId).collection('paperSittings')
			.orderBy('startedAt', 'desc').limit(4).select('year', 'deadline', 'pausedAt', 'finishedAt', 'marks').get();
		const now = Date.now();
		return sittings.docs.flatMap((doc) => {
			const { year, marks, finishedAt, ...clock } = doc.data() as Pick<PaperSitting, 'year' | 'marks' | 'finishedAt' | 'deadline' | 'pausedAt'>;
			const endedAt = finishedAt ?? (paperActive(clock, now) ? null : clock.deadline);
			if (!endedAt) return [];
			const questions = paperQuestions(year).map(({ number, codeMarks, parts }) => ({
				number,
				coding: sectionScore([{ id: 'q' + number, maximum: codeMarks }], marks),
				written: sectionScore(parts.map(({ id, marks: maximum }) => ({ id, maximum })), marks)
			}));
			if (!questions.length) return [];
			return [{ id: doc.id, year, endedAt, ...combineSections(questions.flatMap(({ coding, written }) => [coding, written])), questions }];
		}).slice(0, 3);
	} catch {
		return null;
	}
}
