import type { RequestHandler } from './$types';
import { clearLearner } from '#lib/server/auth/session.js';
import { authError, authRedirect } from '#lib/server/auth/response.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import { clearSupervisor } from '#lib/server/auth/supervisor.js';

export const POST: RequestHandler = async ({ cookies, request, url }) => {
	if (request.headers.get('origin') !== url.origin) return authError('Use the Log out button.', 403);
	if (supervisorMode) {
		clearSupervisor(cookies);
		return authRedirect('/supervisor/sign-in');
	}
	clearLearner(cookies, url);
	cookies.delete('tutor_session', { path: '/', secure: url.protocol === 'https:' });
	return authRedirect('/signed-out');
};
