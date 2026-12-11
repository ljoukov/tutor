import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dev } from '$app/env';
import { BIO_DEV_AUTH_PROJECT, GCP_PROJECT_ID } from '$app/env/private';
import { GoogleAuth, OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import type { Learner } from '#lib/auth/types.js';
import { learnerSchema } from './session.js';

export const developmentAuthProject = dev ? BIO_DEV_AUTH_PROJECT : undefined;

const run = promisify(execFile);
const accounts = z.object({
	users: z.array(z.object({
		localId: learnerSchema.shape.id,
		disabled: z.boolean().optional(),
		providerUserInfo: z.array(z.object({ providerId: z.string(), rawId: z.string() }))
	})).default([])
});
let googleAuth: GoogleAuth<OAuth2Client> | undefined;

export function developmentGoogleAuth(projectId: string) {
	if (!googleAuth) {
		const client = new OAuth2Client({ quotaProjectId: projectId, eagerRefreshThresholdMillis: 30_000 });
		client.refreshHandler = async () => {
			const { stdout } = await run('gcloud', ['auth', 'print-access-token', '--quiet'], { timeout: 10_000 });
			return { access_token: stdout.trim(), expiry_date: Date.now() + 60_000 };
		};
		googleAuth = new GoogleAuth({ authClient: client, projectId });
	}
	return googleAuth;
}

export async function resolveDevelopmentLearner(learner: Learner, googleSubject: string | undefined) {
	const projectId = GCP_PROJECT_ID;
	if (!projectId || !googleSubject || projectId === developmentAuthProject) {
		throw new Error('Development sign-in requires a Google identity and a separate BIO data project.');
	}
	const { data } = await developmentGoogleAuth(projectId).request({
		method: 'POST',
		url: 'https://identitytoolkit.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/accounts:lookup',
		data: { federatedUserId: [{ providerId: 'google.com', rawId: googleSubject }] },
		timeout: 10_000
	});
	const { users } = accounts.parse(data);
	const [user] = users;
	if (!user || users.length !== 1 || user.disabled ||
		!user.providerUserInfo.some(({ providerId, rawId }) => providerId === 'google.com' && rawId === googleSubject)) return null;
	return { ...learner, id: user.localId };
}
