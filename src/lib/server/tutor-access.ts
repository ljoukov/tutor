import { dev } from '$app/env';
import type { RequestEvent } from '@sveltejs/kit';
import type { TutorAccessProblem } from '#lib/tutor/protocol.js';

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
type AccessEvent = Pick<RequestEvent, 'url' | 'locals' | 'getClientAddress'>;

function isLocalDevelopment(event: AccessEvent) {
	if (!dev || !loopbackHosts.has(event.url.hostname)) return false;
	try {
		return loopbackAddresses.has(event.getClientAddress());
	} catch {
		return false;
	}
}

export function tutorAccessStatus(event: AccessEvent): 'authorized' | TutorAccessProblem {
	const { authConfigured, user } = event.locals;
	if (!authConfigured) return isLocalDevelopment(event) ? 'authorized' : 'unconfigured';

	return user ? 'authorized' : 'sign-in-required';
}
