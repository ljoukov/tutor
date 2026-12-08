import { randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import { FIREBASE_AUTH_API_KEY } from '$app/env/private';
import { isSupervisor } from '../supervisor-access.js';
import { learnerSchema, stateDigest } from './session.js';
import { returnPath } from './response.js';

const project = 'bio-neolab';
// Google's published discovery document for https://securetoken.google.com/bio-neolab.
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const sessionCookie = '__Host-bio_supervisor_session';
const flowCookie = '__Host-bio_supervisor_flow';
const options = { path: '/', httpOnly: true, secure: true, sameSite: 'lax' } as const;
const flowLifetime = 600;
const flowSchema = z.object({
	sessionId: z.string().regex(/^[\w-]{43}$/), stateDigest: z.string().regex(/^[\w-]{43}$/),
	returnTo: z.string().max(512), expires: z.int()
});

export function supervisorAuthSettings() {
	return FIREBASE_AUTH_API_KEY ? { apiKey: FIREBASE_AUTH_API_KEY } : null;
}

export function supervisorReturnTo(value: string | null, origin: string) {
	const safe = returnPath(value, origin);
	const path = new URL(safe, origin).pathname;
	return path === '/supervisor' || path === '/feedback' || path === '/feedback/' || (/^\/(?:supervisor|student)\/[\w-]+(?:\/problem\/[\w-]+|\/ask)?\/?$/.test(path) && path !== '/supervisor/sign-in') ? safe : '/supervisor';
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

export async function getSupervisor(cookies: Cookies) {
	const token = cookies.get(sessionCookie);
	if (!token) return null;
	try {
		const { user } = await verifySupervisorIdentity(token);
		return isSupervisor(user) ? user : null;
	} catch { return null; }
}

export async function setSupervisor(cookies: Cookies, token: string) {
	const { user, expires } = await verifySupervisorIdentity(token);
	if (!isSupervisor(user)) {
		cookies.delete(sessionCookie, options);
		return false;
	}
	cookies.set(sessionCookie, token, { ...options, maxAge: Math.min(3600, expires - Math.floor(Date.now() / 1000)) });
	return true;
}

export function clearSupervisor(cookies: Cookies) {
	cookies.delete(sessionCookie, options);
	cookies.delete(flowCookie, options);
}
