import { getPaperCoverage } from '#lib/curriculum/coverage/index.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { papers } from '#lib/curriculum/papers.js';
import type { PaperQuestionLinks } from '#lib/papers/navigation.js';

// Only public labels and marks cross the server boundary. An exercise that
// teaches a similar technique may actually be based on a different paper.
export const paperNavigation: Record<number, PaperQuestionLinks[]> = Object.fromEntries(
	papers.map(({ year, questions }) => {
		const coverage = getPaperCoverage(year);
		return [year, questions.map(({ number, title, showTitle }) => {
			const parts = coverage.find((row) => row.track === number)!.parts;
			const code = parts.find((p) => p.kind === 'code');
			const practice = (code?.practiceIds ?? []).flatMap((id) => {
				const exercise = findQuestion(id);
				return exercise?.sourceRefs.some((ref) => ref.year === year && ref.question === `Q${number}(a)`)
					? [{ id, title: exercise.title }] : [];
			});
			return {
				number, title: showTitle === false ? `Question ${number}` : title,
				parts: parts.map(({ part, marks }) => ({ part, marks })),
				practice
			};
		})];
	})
);
