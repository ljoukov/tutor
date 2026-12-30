import { isHttpError, isRedirect, type RequestEvent } from '@sveltejs/kit';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { logRequestFailure } from '#lib/server/failure-log.js';
import { authSettings, getLearner } from '#lib/server/auth/session.js';
import { authError, authRedirect, learnerReturnTo, welcomePath } from '#lib/server/auth/response.js';
import { isSupervisor, supervisorMode } from '#lib/server/supervisor-access.js';
import { getSupervisor, supervisorAuthSettings, supervisorSignInFor, supervisorSignInPath } from '#lib/server/auth/supervisor.js';
import { pythonServerTimingMetric } from '#lib/components/workbench/python/run-timing.js';
import { developmentAuthProject } from '#lib/server/auth/development.js';

const starts = new WeakMap<RequestEvent, number>();

function report(event: RequestEvent, status: number) {
	const start = starts.get(event);
	logRequestFailure(event, status, start === undefined ? undefined : performance.now() - start);
}

// A thrown page error may be part of a streamed response whose HTTP status is already 200.
// Keep SvelteKit’s safe client error and never print its raw exception or request URL.
export const handleError: HandleServerError = (caught) => {
	report(caught.event, caught.kind === 'unknown' ? 500 : caught.error.status);
};

export const handle: Handle = async (input) => {
	const { event } = input;
	starts.set(event, performance.now());
	try {
		const response = await resolveSite(input);
		if (response.status >= 400) report(event, response.status);
		return response;
	} catch (error) {
		if (!isRedirect(error)) report(event, isHttpError(error) ? error.status : 500);
		throw error;
	}
};

function signedOut() {
	return Response.json({ error: 'signed_out', access: 'sign-in-required', message: 'Your session has ended.' }, {
		status: 401, headers: { 'cache-control': 'private, no-store' }
	});
}

const resolveSite: Handle = async ({ event, resolve }) => {
	if (developmentAuthProject && event.url.hostname !== 'localhost') {
		if (event.url.hostname !== '127.0.0.1' || !['GET', 'HEAD'].includes(event.request.method)) {
			return authError('The BIO development server is available on localhost.', 403);
		}
		const canonical = new URL(event.url);
		canonical.hostname = 'localhost';
		return authRedirect(canonical);
	}
	const route = event.route.id ?? event.url.pathname;
	const pythonStarted = route === '/api/python/run' && event.request.method === 'POST' ? performance.now() : undefined;
	if (supervisorMode) {
		event.locals.authConfigured = Boolean(supervisorAuthSettings());
		event.locals.user = await getSupervisor(event.cookies);
	} else {
		const settings = authSettings();
		event.locals.authConfigured = Boolean(settings);
		event.locals.user = settings ? getLearner(event.cookies, event.url, settings.secret) : null;
	}
	const supervisorSignIn = route === supervisorSignInPath;
	const supervisorRoute = supervisorSignIn || route.startsWith('/student/') || route === '/feedback';
	const authRoute = ['/auth/start', '/auth/continue', '/auth/logout'].includes(route);
	// These learner-site workers verify the supervisor project's OIDC token themselves.
	if (!supervisorMode && (route === '/api/feedback/summarize' || route === '/api/recommendations/refresh' || route === '/api/quality/details')) {
		return resolve(event);
	}
	if (!supervisorMode && supervisorRoute) return authError('Page not found.', 404);
	// Both sites use the same cookie-free, CSP-restricted Python worker to test proposed edits.
	if (route === '/runtime/python-worker/[version]/[asset]') return resolve(event);
	if (supervisorMode) {
		if (route === '/api/diagnostics' && event.request.method === 'POST') {
			return isSupervisor(event.locals.user) ? resolve(event) : signedOut();
		}
		if (route !== '/' && !authRoute && !supervisorRoute) return authError('Page not found.', 404);
		if (!authRoute && !supervisorSignIn && !isSupervisor(event.locals.user)) {
			return authRedirect(supervisorSignInFor(event.url));
		}
	} else if (!event.locals.user && !authRoute && route !== '/welcome' && route !== '/signed-out') {
		if (route === '/api' || route.startsWith('/api/')) return signedOut();
		// The Python worker runs without cookies. Workflow routes authenticate their own callers.
		const publicResource = route === '/bio-reminder-worker.js'
			|| route.startsWith('/.well-known/workflow/v1/');
		if (!publicResource && event.route.id) {
			const next = learnerReturnTo(event.url.pathname + event.url.search, event.url.origin);
			return authRedirect(welcomePath(next));
		}
	}
	if (pythonStarted === undefined) return resolve(event);
	const response = await resolve(event);
	if (response.ok) {
		const duration = (performance.now() - pythonStarted).toFixed(2);
		response.headers.append('Server-Timing', `${pythonServerTimingMetric};dur=${duration}`);
	}
	return response;
};
