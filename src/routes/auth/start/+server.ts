import type { RequestHandler } from './$types';
import { authSettings, saveLoginFlow, stateDigest } from '#lib/server/auth/session.js';
import { reportAuthFailure, startGoogleSignIn } from '#lib/server/auth/firebase.js';
import { authError, authRedirect, learnerReturnTo } from '#lib/server/auth/response.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import { saveSupervisorFlow, supervisorAuthSettings, supervisorReturnTo, supervisorSessionId } from '#lib/server/auth/supervisor.js';

export const GET: RequestHandler = async ({ cookies, request, url }) => {
	if (request.method !== 'GET') return authError('Open the sign-in link in your browser.', 405);
	const learner = supervisorMode ? null : authSettings();
	const settings = supervisorMode ? supervisorAuthSettings() : learner;
	if (!settings) return authError('Google sign-in is currently unavailable.', 503);

	const returnTo = (supervisorMode ? supervisorReturnTo : learnerReturnTo)(url.searchParams.get('returnTo'), url.origin);
	try {
		const { authorization, sessionId, state } = await startGoogleSignIn(
			settings.apiKey, new URL('/auth/continue', url), supervisorMode ? supervisorSessionId() : undefined
		);
		if (learner) saveLoginFlow(cookies, url, learner.secret, { sessionId, stateDigest: stateDigest(state), returnTo });
		else saveSupervisorFlow(cookies, sessionId, state, returnTo);
		return authRedirect(authorization);
	} catch (cause) {
		reportAuthFailure('initialization', cause);
		return authError('Google sign-in could not start. Go back and try again.', 502);
	}
};
