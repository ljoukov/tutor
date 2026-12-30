import { error, redirect } from '@sveltejs/kit';
import { paperNavigation } from '#lib/server/paper-navigation.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent }) => {
	const year = Number(params.year);
	const questions = paperNavigation[year];
	const question = questions?.find((item) => 'q' + item.number === params.question);
	if (!question || String(year) !== params.year) error(404, 'Question not found');
	const status = await (await parent()).paperStatus;
	if (status.paperStatusUnavailable) error(503, 'Could not check your timed paper. Try again.');
	if (status.activePaper) redirect(303, `/curriculum/papers/sit/${status.activePaper.year}`);
	return { year, questions, paperQuestion: question };
};
