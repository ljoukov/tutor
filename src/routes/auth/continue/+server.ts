import type { RequestHandler } from './$types';
import { authSettings, consumeLoginFlow, setLearner } from '#lib/server/auth/session.js';
import { exchangeGoogleSignIn, reportAuthFailure } from '#lib/server/auth/firebase.js';
import { authError, authRedirect, learnerReturnTo, welcomePath } from '#lib/server/auth/response.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import { consumeSupervisorFlow, setSupervisor, supervisorAuthSettings, supervisorReturnTo, supervisorSignInPath } from '#lib/server/auth/supervisor.js';
import { registerActivityLearner } from '#lib/server/activity-store.js';
import { developmentAuthProject, resolveDevelopmentLearner } from '#lib/server/auth/development.js';

export const GET: RequestHandler = async ({ cookies, request, url }) => {
	if (request.method !== 'GET') return authError('Open the sign-in link in your browser.', 405);
	const learnerSettings = supervisorMode ? null : authSettings();
	const settings = supervisorMode ? supervisorAuthSettings() : learnerSettings;
	if (!settings) return authError('Google sign-in is currently unavailable.', 503);

	const [state, extraState] = url.searchParams.getAll('state');
	const flow = state && extraState === undefined
		? learnerSettings ? consumeLoginFlow(cookies, url, learnerSettings.secret, state) : consumeSupervisorFlow(cookies, state)
		: null;
	if (!flow) {
		return authError('This sign-in link expired. Go back and sign in again.', 400);
	}

	const returnTo = (supervisorMode ? supervisorReturnTo : learnerReturnTo)(flow.returnTo, url.origin);
	if (url.searchParams.get('error') === 'access_denied') return authRedirect(supervisorMode ? returnTo : welcomePath(returnTo));
	const [code, extraCode] = url.searchParams.getAll('code');
	if (!code || extraCode !== undefined) return authError('Google sign-in could not finish. Go back and try again.', 400);

	try {
		const { learner, idToken, googleSubject } = await exchangeGoogleSignIn(settings.apiKey, url, flow.sessionId);
		if (learnerSettings) {
			const account = developmentAuthProject ? await resolveDevelopmentLearner(learner, googleSubject) : learner;
			if (!account) return authError('This Google account has no active BIO learner account.', 403);
			await registerActivityLearner(account).catch(() => undefined);
			setLearner(cookies, url, learnerSettings.secret, account);
		} else if (!await setSupervisor(cookies, idToken)) return authRedirect(supervisorSignInPath + '?denied=1');
		return authRedirect(returnTo);
	} catch (cause) {
		reportAuthFailure('callback', cause);
		return authError('Google sign-in could not finish. Go back and try again.', 401);
	}
};
