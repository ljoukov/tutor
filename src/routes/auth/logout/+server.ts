import type { RequestHandler } from './$types';
import { clearLearner } from '#lib/server/auth/session.js';
import { authError, authRedirect, returnPath } from '#lib/server/auth/response.js';

export const POST: RequestHandler = async ({ cookies, request, url }) => {
	if (request.headers.get('origin') !== url.origin) return authError('Sign out from BIO Tutor.', 403);
	clearLearner(cookies, url);
	cookies.delete('tutor_session', { path: '/', secure: url.protocol === 'https:' });
	return authRedirect(returnPath(url.searchParams.get('returnTo'), url.origin));
};
