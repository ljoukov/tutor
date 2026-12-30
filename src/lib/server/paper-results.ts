import { logFailure } from './failure-log.js';
import { paperActive, type PaperSitting } from '#lib/papers/sitting.js';
import type { RoundOnePaperEvidence } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { paperNavigation } from './paper-navigation.js';

type SectionScore = Pick<RoundOnePaperEvidence, 'score' | 'maximum'>;
type SavedMarks = Pick<PaperSitting, 'year' | 'marks' | 'finishedAt' | 'deadline' | 'pausedAt' | 'clockVersion' | 'exposure'>;

function combineSections(sections: SectionScore[]): SectionScore {
	const maximum = sections.reduce((total, section) => total + section.maximum, 0);
	const score = sections.reduce<number | null>((total, section) =>
		total === null || section.score === null ? null : total + section.score, 0);
	return { score, maximum };
}

export function paperResult(id: string, sitting: SavedMarks, now: number) {
	const { year, marks, finishedAt, clockVersion, exposure } = sitting;
	const endedAt = finishedAt ?? (paperActive(sitting, now) ? null : sitting.deadline);
	if (!endedAt || !paperNavigation[year]) return;
	const questions = paperNavigation[year].map(({ number, parts: breakdown }) => {
		const parts = breakdown.map(({ part, marks: maximum }) => {
			const value = marks?.['q' + number + (part === 'a' ? '' : part)];
			const score = value !== undefined && Number.isInteger(value) && value >= 0 && value <= maximum ? value : null;
			return { part, score, maximum };
		});
		return { number, parts, coding: combineSections(parts.filter(p => p.part === 'a')),
			written: combineSections(parts.filter(p => p.part !== 'a')) };
	});
	return { id, year, endedAt, paused: (clockVersion ?? 0) > 0, exposure: exposure ?? 'unknown' as const,
		...combineSections(questions.flatMap(q => q.parts)), questions };
}

export type PaperResult = NonNullable<ReturnType<typeof paperResult>>;

export async function readPaperResults(learnerId: string, limit = 3): Promise<PaperResult[] | null> {
	try {
		const sittings = await learnerDocument(getFirestore(), learnerId).collection('paperSittings')
			.orderBy('startedAt', 'desc').limit(limit + 1)
			.select('year', 'deadline', 'pausedAt', 'finishedAt', 'marks', 'clockVersion', 'exposure').get();
		const now = Date.now();
		return sittings.docs.flatMap(doc => paperResult(doc.id, doc.data() as SavedMarks, now) ?? []).slice(0, limit);
	} catch (error) {
		logFailure('papers.results', error);
		return null;
	}
}
