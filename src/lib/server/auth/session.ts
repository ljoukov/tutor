import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { FIREBASE_AUTH_API_KEY, AUTH_SESSION_SECRET } from '$app/env/private';
import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import type { Learner } from '#lib/auth/types.js';

const flowLifetime = 10 * 60;
const sessionLifetime = 7 * 24 * 60 * 60;

export const learnerSchema = z.object({
	id: z.string().regex(/^[\w-]{1,128}$/),
	name: z.string().min(1).max(160),
	email: z.email().max(254)
});

const flowSchema = z.object({
	sessionId: z.string().min(1).max(512),
	stateDigest: z.string().regex(/^[\w-]{43}$/),
	returnTo: z.string().max(512)
});

type Flow = z.infer<typeof flowSchema>;
type Purpose = 'login' | 'session' | 'supervisor_session';

export function authSettings() {
	const apiKey = FIREBASE_AUTH_API_KEY;
	const secret = AUTH_SESSION_SECRET;
	return apiKey && secret && secret.length >= 32 ? { apiKey, secret } : null;
}

function secure(url: URL) {
	return url.protocol === 'https:';
}

function cookieName(url: URL, purpose: 'login' | 'session') {
	return `${secure(url) ? '__Host-' : ''}bio_${purpose}`;
}

function cookieOptions(url: URL) {
	return { path: '/', httpOnly: true, secure: secure(url), sameSite: 'lax' as const };
}

export function stateDigest(state: string) {
	return createHash('sha256').update(state).digest('base64url');
}

function signature(payload: string, purpose: Purpose, secret: string) {
	return createHmac('sha256', secret).update(`bio-auth:${purpose}:${payload}`).digest('base64url');
}

export function signAuthCookie<T>(purpose: Purpose, secret: string, maxAge: number, data: T) {
	const expires = Math.floor(Date.now() / 1000) + maxAge;
	const payload = Buffer.from(JSON.stringify({ expires, data })).toString('base64url');
	return `${payload}.${signature(payload, purpose, secret)}`;
}

export function readAuthCookie<T>(
	raw: string | undefined,
	purpose: Purpose,
	secret: string,
	schema: z.ZodType<T>
): T | null {
	if (!raw || raw.length > 4096) return null;
	const parts = /^([\w-]+)\.([\w-]{43})$/.exec(raw);
	if (!parts) return null;
	const [, payload, claimed] = parts;
	const expected = signature(payload, purpose, secret);
	if (!timingSafeEqual(Buffer.from(claimed), Buffer.from(expected))) return null;

	try {
		const { expires, data } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
		if (!Number.isSafeInteger(expires) || expires <= Date.now() / 1000) return null;
		const result = schema.safeParse(data);
		return result.success ? result.data : null;
	} catch {
		return null;
	}
}

export function saveLoginFlow(cookies: Cookies, url: URL, secret: string, flow: Flow) {
	cookies.set(cookieName(url, 'login'), signAuthCookie('login', secret, flowLifetime, flow), {
		...cookieOptions(url), maxAge: flowLifetime
	});
}

export function consumeLoginFlow(cookies: Cookies, url: URL, secret: string, state: string) {
	const flow = readAuthCookie(cookies.get(cookieName(url, 'login')), 'login', secret, flowSchema);
	if (!flow || stateDigest(state) !== flow.stateDigest) return null;
	cookies.delete(cookieName(url, 'login'), cookieOptions(url));
	return flow;
}

export function setLearner(cookies: Cookies, url: URL, secret: string, learner: Learner) {
	cookies.set(cookieName(url, 'session'), signAuthCookie('session', secret, sessionLifetime, learner), {
		...cookieOptions(url), maxAge: sessionLifetime
	});
}

export function getLearner(cookies: Cookies, url: URL, secret: string) {
	return readAuthCookie(cookies.get(cookieName(url, 'session')), 'session', secret, learnerSchema);
}

export function clearLearner(cookies: Cookies, url: URL) {
	const options = cookieOptions(url);
	cookies.delete(cookieName(url, 'session'), options);
	cookies.delete(cookieName(url, 'login'), options);
}
