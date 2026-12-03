import { papers } from '#lib/curriculum/papers.js';
import { authError, authRedirect } from '#lib/server/auth/response.js';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	const user = locals.user;
	if (!user) return authError('Sign in to open a mark scheme.', 401);
	const paper = papers.find((item) => String(item.year) === params.year);
	if (!paper) return authError('Paper not found.', 404);
	try {
		const active = await activePaperSitting(user.id);
		if (active?.year === paper.year) return authRedirect(`/papers/sit/${paper.year}`);
	} catch {
		return authError('Could not check your timed paper. Try again.', 503);
	}
	return authRedirect(paper.answerUrl);
};
