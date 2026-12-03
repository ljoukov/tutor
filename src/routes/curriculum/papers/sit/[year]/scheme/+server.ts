import { papers } from '#lib/curriculum/papers.js';
import { authError, authRedirect } from '#lib/server/auth/response.js';
import { activePaperSitting, readPaperSitting } from '#lib/server/paper-sittings.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const user = locals.user;
	if (!user) return authError('Sign in to open a mark scheme.', 401);
	const paper = papers.find((item) => String(item.year) === params.year);
	if (!paper) return authError('Paper not found.', 404);
	const attempt = url.searchParams.get('attempt');
	if (attempt !== null && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(attempt)) return authError('Sitting not found.', 404);
	try {
		const active = await activePaperSitting(user.id);
		if (active?.year === paper.year) return authRedirect(`/curriculum/papers/sit/${paper.year}`);
		const sitting = await readPaperSitting(user.id, paper.year, attempt ?? undefined);
		if (!sitting?.finishedAt) return authError('Hand in this paper before opening the mark scheme.', 403);
	} catch {
		return authError('Could not check your timed paper. Try again.', 503);
	}
	return authRedirect(paper.url.replace(/exam\.pdf$/i, (ending) => ending === 'Exam.pdf' ? 'Marks.pdf' : 'marks.pdf'));
};
