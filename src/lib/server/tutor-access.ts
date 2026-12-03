import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { dev } from '$app/env';
import { TUTOR_ACCESS_CODE } from '$app/env/private';
import type { RequestEvent } from '@sveltejs/kit';

const cookieName = 'tutor_session';
const cookieDuration = 30 * 24 * 60 * 60;
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
type AccessEvent = Pick<RequestEvent, 'url' | 'cookies' | 'getClientAddress'>;

function matches(left: string, right: string) {
	const digest = (value: string) => createHash('sha256').update(value).digest();
	return timingSafeEqual(digest(left), digest(right));
}

function sign(secret: string, value: string) {
	return createHmac('sha256', secret).update(`tutor-access:${value}`).digest('base64url');
}

function isLocalDevelopment(event: AccessEvent) {
	if (!dev || !['localhost', '127.0.0.1', '[::1]'].includes(event.url.hostname)) return false;

	try {
		return loopback.has(event.getClientAddress());
	} catch {
		return false;
	}
}

export function tutorAccessStatus(event: AccessEvent): 'authorized' | 'locked' | 'unconfigured' {
	const secret = TUTOR_ACCESS_CODE;
	if (!secret) return isLocalDevelopment(event) ? 'authorized' : 'unconfigured';
	if (secret.length < 16) return 'unconfigured';

	const token = event.cookies.get(cookieName);
	const match = token?.match(/^(\d{10})\.([\w-]{24})\.([\w-]{43})$/);
	if (!match) return 'locked';

	const [, expires, nonce, signature] = match;
	if (Number(expires) <= Date.now() / 1000) return 'locked';

	return matches(signature, sign(secret, `${expires}.${nonce}`)) ? 'authorized' : 'locked';
}

export function hasTutorAccess(event: AccessEvent) {
	return tutorAccessStatus(event) === 'authorized';
}

export function unlockTutor(event: AccessEvent, code: string) {
	const secret = TUTOR_ACCESS_CODE;
	if (!secret || secret.length < 16 || !matches(secret, code.trim())) return false;

	const expires = Math.floor(Date.now() / 1000) + cookieDuration;
	const nonce = randomBytes(18).toString('base64url');
	const value = `${expires}.${nonce}`;
	event.cookies.set(cookieName, `${value}.${sign(secret, value)}`, {
		path: '/',
		httpOnly: true,
		secure: event.url.protocol === 'https:',
		sameSite: 'strict',
		maxAge: cookieDuration
	});

	return true;
}
