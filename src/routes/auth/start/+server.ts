import type { RequestHandler } from './$types';
import { authSettings, saveLoginFlow, stateDigest } from '#lib/server/auth/session.js';
import { reportAuthFailure, startGoogleSignIn } from '#lib/server/auth/firebase.js';
import { authError, authRedirect, returnPath } from '#lib/server/auth/response.js';

export const GET: RequestHandler = async ({ cookies, request, url }) => {
	if (request.method !== 'GET') return authError('Open the sign-in link in your browser.', 405);
	const settings = authSettings();
	if (!settings) return authError('Google sign-in is currently unavailable.', 503);

	const returnTo = returnPath(url.searchParams.get('returnTo'), url.origin);
	try {
		const { authorization, sessionId, state } = await startGoogleSignIn(
			settings.apiKey, new URL('/auth/continue', url)
		);
		saveLoginFlow(cookies, url, settings.secret, { sessionId, stateDigest: stateDigest(state), returnTo });
		return authRedirect(authorization);
	} catch (cause) {
		reportAuthFailure('initialization', cause);
		return authError('Google sign-in could not start. Go back and try again.', 502);
	}
};
