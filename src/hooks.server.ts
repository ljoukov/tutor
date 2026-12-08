import type { Handle } from '@sveltejs/kit/hooks';
import { authSettings, getLearner } from '#lib/server/auth/session.js';
import { authError, authRedirect, learnerReturnTo, returnPath, welcomePath } from '#lib/server/auth/response.js';
import { isSupervisor, supervisorMode } from '#lib/server/supervisor-access.js';
import { getSupervisor, supervisorAuthSettings } from '#lib/server/auth/supervisor.js';
import { pythonServerTimingMetric } from '#lib/components/workbench/python/run-timing.js';

export const handle: Handle = async ({ event, resolve }) => {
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
	const supervisorRoute = route === '/supervisor' || route.startsWith('/supervisor/') || route.startsWith('/student/') || route === '/feedback';
	const authRoute = ['/auth/start', '/auth/continue', '/auth/logout'].includes(route);
	if (!supervisorMode && route === '/api/feedback/summarize') return resolve(event);
	if (!supervisorMode && supervisorRoute) return authError('Page not found.', 404);
	if (supervisorMode) {
		if (route === '/') return authRedirect('/supervisor');
		if (!authRoute && !supervisorRoute) return authError('Page not found.', 404);
		if (supervisorRoute && route !== '/supervisor/sign-in' && !isSupervisor(event.locals.user)) {
			const next = returnPath(event.url.pathname + event.url.search, event.url.origin);
			return authRedirect('/supervisor/sign-in?' + new URLSearchParams({ next }));
		}
	} else if (!event.locals.user && !authRoute && route !== '/welcome' && route !== '/signed-out') {
		if (route === '/api' || route.startsWith('/api/')) {
			return Response.json({ error: 'signed_out', access: 'sign-in-required', message: 'Your session has ended.' }, {
				status: 401, headers: { 'cache-control': 'private, no-store' }
			});
		}
		// The Python worker runs without cookies. Workflow routes authenticate their own callers.
		const publicResource = route === '/bio-reminder-worker.js' || route === '/runtime/python-worker/[version]/[asset]'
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
