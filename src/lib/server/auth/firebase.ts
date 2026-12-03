import { z } from 'zod';
import { learnerSchema } from './session.js';

const googleProvider = 'google.com';
const identityToolkit = 'https://identitytoolkit.googleapis.com/v1/';

const authUriResponse = z.object({
	authUri: z.url(),
	sessionId: z.string().min(1).max(512)
});

const signInResponse = z.object({
	localId: z.string(),
	providerId: z.literal(googleProvider),
	email: z.email().max(254),
	emailVerified: z.literal(true),
	displayName: z.string().optional(),
	firstName: z.string().optional(),
	idToken: z.string().min(1)
});

class FirebaseRequestError extends Error {
	constructor(public operation: string, public status: number) {
		super(`Firebase ${operation} returned HTTP ${status}`);
	}
}

export function reportAuthFailure(operation: string, cause: unknown) {
	const detail = cause instanceof FirebaseRequestError ? cause.status : 'invalid or unavailable response';
	console.warn(`Google sign-in ${operation} failed`, detail);
}

async function request(operation: string, apiKey: string, body: object): Promise<unknown> {
	const response = await fetch(identityToolkit + operation, {
		method: 'POST',
		headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
		body: JSON.stringify(body),
		redirect: 'error',
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw new FirebaseRequestError(operation, response.status);
	return response.json();
}

export async function startGoogleSignIn(apiKey: string, continueUri: URL) {
	const result = authUriResponse.parse(await request('accounts:createAuthUri', apiKey, {
		continueUri: continueUri.href,
		providerId: googleProvider,
		authFlowType: 'CODE_FLOW',
		oauthScope: 'profile',
		customParameter: { prompt: 'select_account' }
	}));
	const authorization = new URL(result.authUri);
	const state = authorization.searchParams.get('state');
	if (authorization.origin !== 'https://accounts.google.com' || authorization.username ||
		authorization.password || !state) {
		throw new Error('Invalid Google authorization URI');
	}
	return { authorization, sessionId: result.sessionId, state };
}

export async function finishGoogleSignIn(apiKey: string, requestUri: URL, sessionId: string) {
	const result = signInResponse.parse(await request('accounts:signInWithIdp', apiKey, {
		requestUri: requestUri.href,
		sessionId,
		returnSecureToken: true
	}));
	return learnerSchema.parse({
		id: result.localId,
		name: (result.displayName?.trim() || result.firstName?.trim() || result.email.split('@')[0]).slice(0, 160),
		email: result.email
	});
}
