import type { RequestHandler } from './$types';
import { authSettings, consumeLoginFlow, setLearner } from '#lib/server/auth/session.js';
import { finishGoogleSignIn, reportAuthFailure } from '#lib/server/auth/firebase.js';
import { authError, authRedirect, returnPath } from '#lib/server/auth/response.js';

export const GET: RequestHandler = async ({ cookies, request, url }) => {
	if (request.method !== 'GET') return authError('Open the sign-in link in your browser.', 405);
	const settings = authSettings();
	if (!settings) return authError('Google sign-in is currently unavailable.', 503);

	const [state, extraState] = url.searchParams.getAll('state');
	const flow = state && extraState === undefined ? consumeLoginFlow(cookies, url, settings.secret, state) : null;
	if (!flow) {
		return authError('This sign-in link expired. Return to BIO Tutor to sign in again.', 400);
	}

	const returnTo = returnPath(flow.returnTo, url.origin);
	if (url.searchParams.get('error') === 'access_denied') return authRedirect(returnTo);
	const [code, extraCode] = url.searchParams.getAll('code');
	if (!code || extraCode !== undefined) return authError('Google sign-in could not finish. Go back and try again.', 400);

	try {
		const learner = await finishGoogleSignIn(settings.apiKey, url, flow.sessionId);
		setLearner(cookies, url, settings.secret, learner);
		return authRedirect(returnTo);
	} catch (cause) {
		reportAuthFailure('callback', cause);
		return authError('Google sign-in could not finish. Go back and try again.', 401);
	}
};
