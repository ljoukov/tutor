import { randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import { FIREBASE_AUTH_API_KEY, SUPERVISOR_SESSION_SECRET } from '$app/env/private';
import type { Learner } from '#lib/auth/types.js';
import { isSupervisor } from '../supervisor-access.js';
import { learnerSchema, readAuthCookie, signAuthCookie, stateDigest } from './session.js';
import { returnPath } from './response.js';
import { developmentAuthProject } from './development.js';

const project = developmentAuthProject ?? 'bio-neolab';
// Google's published discovery document for https://securetoken.google.com/bio-neolab.
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const sessionCookie = '__Host-bio_supervisor_session';
const flowCookie = '__Host-bio_supervisor_flow';
export const supervisorSignInPath = '/sign-in';
const options = { path: '/', httpOnly: true, secure: true, sameSite: 'lax' } as const;
const flowLifetime = 600;
const sessionLifetime = 7 * 24 * 60 * 60;
const flowSchema = z.object({
	sessionId: z.string().regex(/^[\w-]{43}$/), stateDigest: z.string().regex(/^[\w-]{43}$/),
	returnTo: z.string().max(512), expires: z.int()
});

export function supervisorAuthSettings() {
	const secret = SUPERVISOR_SESSION_SECRET;
	return FIREBASE_AUTH_API_KEY && secret && secret.length >= 32 ? { apiKey: FIREBASE_AUTH_API_KEY, secret } : null;
}

export function supervisorReturnTo(value: string | null, origin: string) {
	const safe = returnPath(value, origin);
	const { pathname } = new URL(safe, origin);
	return ['/', '/feedback', '/feedback/'].includes(pathname) ||
		/^\/student\/[\w-]+(?:\/problem\/[\w-]+|\/ask)?\/?$/.test(pathname) ? safe : '/';
}

export function supervisorSignInFor(url: URL) {
	const next = supervisorReturnTo(url.pathname + url.search, url.origin);
	return supervisorSignInPath + '?' + new URLSearchParams({ next });
}

export const supervisorSessionId = () => randomBytes(32).toString('base64url');

export function saveSupervisorFlow(cookies: Cookies, sessionId: string, state: string, returnTo: string) {
	const flow = { sessionId, stateDigest: stateDigest(state), returnTo, expires: Date.now() + flowLifetime * 1000 };
	cookies.set(flowCookie, Buffer.from(JSON.stringify(flow)).toString('base64url'), { ...options, maxAge: flowLifetime });
}

export function consumeSupervisorFlow(cookies: Cookies, state: string) {
	const raw = cookies.get(flowCookie);
	cookies.delete(flowCookie, options);
	if (!raw || raw.length > 2500 || !state || state.length > 4000) return null;
	try {
		const flow = flowSchema.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')));
		if (flow.expires <= Date.now() || flow.stateDigest !== stateDigest(state)) return null;
		return flow;
	} catch { return null; }
}

export async function verifySupervisorIdentity(token: string, getKey: JWTVerifyGetKey = keys) {
	if (!token || token.length > 4080) throw new Error('Invalid session.');
	const { payload, protectedHeader } = await jwtVerify(token, getKey, {
		algorithms: ['RS256'], issuer: 'https://securetoken.google.com/' + project, audience: project,
		requiredClaims: ['exp', 'iat', 'sub', 'auth_time', 'firebase', 'email_verified', 'email'], maxTokenAge: '1h'
	});
	const now = Math.floor(Date.now() / 1000);
	const provider = z.object({ sign_in_provider: z.literal('google.com'), tenant: z.never().optional() });
	if (typeof protectedHeader.kid !== 'string' || !protectedHeader.kid || payload.aud !== project ||
		payload.email_verified !== true || !provider.safeParse(payload.firebase).success ||
		typeof payload.auth_time !== 'number' || !Number.isInteger(payload.auth_time) || payload.auth_time <= 0 ||
		payload.auth_time > payload.iat! || payload.iat! > now) throw new Error('Invalid Google identity.');
	const user = learnerSchema.parse({
		id: payload.sub, email: payload.email,
		name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0, 160) : String(payload.email).split('@')[0]
	});
	return { user, expires: payload.exp! };
}

function saveSession(cookies: Cookies, secret: string, user: Learner) {
	cookies.set(sessionCookie, signAuthCookie('supervisor_session', secret, sessionLifetime, user), {
		...options, maxAge: sessionLifetime
	});
}

export async function getSupervisor(cookies: Cookies, getKey: JWTVerifyGetKey = keys) {
	const settings = supervisorAuthSettings();
	const token = cookies.get(sessionCookie);
	if (!settings || !token) return null;
	const saved = readAuthCookie(token, 'supervisor_session', settings.secret, learnerSchema);
	if (saved) return isSupervisor(saved) ? saved : null;
	// Upgrade any still-valid Firebase token left by the previous session format.
	if (token.split('.').length !== 3) return null;
	try {
		const { user } = await verifySupervisorIdentity(token, getKey);
		if (!isSupervisor(user)) return null;
		saveSession(cookies, settings.secret, user);
		return user;
	} catch { return null; }
}

export async function setSupervisor(cookies: Cookies, token: string, getKey: JWTVerifyGetKey = keys) {
	const settings = supervisorAuthSettings();
	if (!settings) return false;
	const { user } = await verifySupervisorIdentity(token, getKey);
	if (!isSupervisor(user)) {
		cookies.delete(sessionCookie, options);
		return false;
	}
	saveSession(cookies, settings.secret, user);
	return true;
}

export function clearSupervisor(cookies: Cookies) {
	cookies.delete(sessionCookie, options);
	cookies.delete(flowCookie, options);
}
