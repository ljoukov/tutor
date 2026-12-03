import type { ExamQuestionCoverage } from '../coverage-types';
import { examDrillIds } from './archive-drills';
import { coverage2011To2015 } from './early.server';
import { coverage2016To2021 } from './middle.server';
import { coverage2007To2010 } from './old.server';
import { coverage2022To2026 } from './recent.server';

const archive = [
	...coverage2007To2010,
	...coverage2011To2015,
	...coverage2016To2021,
	...coverage2022To2026
];

export const paperCoverage: ExamQuestionCoverage[] = archive.map((question) => ({
	...question,
	parts: question.parts.map((part) => {
		const recommended = part.kind === 'code' ? examDrillIds(question.year, question.track) : [];
		const drillIds = [...new Set([...(part.drillIds ?? []), ...recommended])];
		return { ...part, drillIds };
	})
}));

export function getPaperCoverage(year: number): ExamQuestionCoverage[] {
	return paperCoverage.filter((question) => question.year === year);
}
