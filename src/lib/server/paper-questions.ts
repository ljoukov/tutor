import { getPaperCoverage } from '#lib/curriculum/coverage/index.js';
import { papers, paperReference } from '#lib/curriculum/papers.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { textProblemContext } from '#lib/curriculum/text-problems.js';
import type { PaperQuestion } from '#lib/papers/sitting.js';

export function paperQuestions(year: number): PaperQuestion[] {
	const paper = papers.find((entry) => entry.year === year);
	if (!paper) return [];
	const coverage = getPaperCoverage(year);
	return paper.questions.map(({ number, title, showTitle }) => {
		const parts = coverage.find((entry) => entry.track === number)!.parts;
		const written = parts.filter((p) => p.kind === 'written').map((p) => {
			const subject = findWrittenSubject(`paper-${year}-q${number}${p.part}`)!;
			return { p, subject, context:textProblemContext(subject) };
		});
		const setup = written[0]?.context;
		return {
			number, title: showTitle === false ? `Question ${number}` : title, url: paperReference(year, 'Q' + number).url,
			rules:setup?.rules, diagram:setup?.diagram,
			codeMarks: parts.filter((p) => p.kind === 'code').reduce((sum, p) => sum + p.marks, 0),
			parts: written.map(({ p, subject, context }) => ({
				id: `q${number}${p.part}`, part: p.part, marks: p.marks, prompt: subject.prompt, setup:context?.partContext
			}))
		};
	});
}
