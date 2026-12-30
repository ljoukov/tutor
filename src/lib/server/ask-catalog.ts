import { reservedExercise } from '#lib/papers/reserve.js';
import { codingDifficulty, writtenDifficulty } from '#lib/curriculum/difficulty.js';
import { findQuestion, questions } from '#lib/curriculum/index.js';
import { textProblemContext } from '#lib/curriculum/text-problems.js';
import { findWrittenSubject, writtenSubjects } from '#lib/curriculum/written.js';
import { studentTextProblem } from './selected-written.js';

export function publicProblem(id: string) {
	const coding = findQuestion(id);
	if (coding) {
		const { id, title, skill, prompt, input, output, constraints, examples, figure } = coding;
		return { id, title, skill, kind: 'python' as const, url: `/practice/${id}`, prompt, input, output, constraints, examples, figure };
	}
	const written = findWrittenSubject(id);
	if (written) return {
		...studentTextProblem(written), kind: 'written' as const, format: written.kind,
		url: `/text/${id}`, context: textProblemContext(written)
	};
}

const catalog = [
	...questions.map(({ id, title, skill }) => ({
		id, title, skill, kind: 'python' as const, url: `/practice/${id}`, difficulty: codingDifficulty(id)
	})),
	...writtenSubjects().map(({ id, title, skill }) => ({
		id, title, skill, kind: 'written' as const, url: `/text/${id}`, difficulty: writtenDifficulty(id)
	}))
];

const normalized = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function listProblems(query: string, kind: 'all' | 'python' | 'written', offset: number, reserved: ReadonlySet<number> = new Set()) {
	const term = normalized(query);
	const words = term.split(' ').filter(Boolean);
	const matches = catalog.filter((item) => (kind === 'all' || kind === item.kind) && !reservedExercise(item.id, reserved))
		.map((item) => {
			const title = normalized(item.title);
			const slug = normalized(item.id);
			const metadata = title + ' ' + slug + ' ' + normalized(item.skill);
			const rank = !term || title === term || slug === term ? 3
				: title.includes(term) || slug.includes(term) ? 2
				: words.every((word) => metadata.includes(word)) ? 1 : 0;
			return { item, rank };
		})
		.filter(({ rank }) => rank > 0)
		.sort((a, b) => b.rank - a.rank || a.item.title.localeCompare(b.item.title) || a.item.id.localeCompare(b.item.id));
	const pageSize = 24;
	return {
		problems: matches.slice(offset, offset + pageSize).map(({ item }) => item),
		total: matches.length,
		nextOffset: offset + pageSize < matches.length ? offset + pageSize : null
	};
}
