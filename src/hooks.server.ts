import type { Handle } from '@sveltejs/kit/hooks';
import { authSettings, getLearner } from '#lib/server/auth/session.js';

export const handle: Handle = async ({ event, resolve }) => {
	const settings = authSettings();
	event.locals.authConfigured = Boolean(settings);
	event.locals.user = settings ? getLearner(event.cookies, event.url, settings.secret) : null;
	return resolve(event);
};
