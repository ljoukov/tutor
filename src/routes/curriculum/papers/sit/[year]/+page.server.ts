import { error } from '@sveltejs/kit';
import { papers } from '#lib/curriculum/papers.js';
import { paperQuestions } from '#lib/server/paper-questions.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const year = Number(params.year);
	const paper = papers.find((p) => p.year === year);
	if (!paper) error(404, 'Paper not found');
	return { year, paperUrl: paper.url, questions: paperQuestions(year) };
};
