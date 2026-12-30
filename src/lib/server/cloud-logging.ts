import { waitUntil } from '@vercel/functions';
import { GCP_PROJECT_ID, GCP_WORKLOAD_IDENTITY_POOL_ID } from '$app/env/private';
import { googleWorkloadAuth } from './google-workload-auth.js';

type LogName = 'bio-ask' | 'bio-activity' | 'bio-failures';
type Severity = 'INFO' | 'WARNING';
let loggingAuth: ReturnType<typeof googleWorkloadAuth> | undefined;

export function queueCloudLog(logName: LogName, severity: Severity, payload: object, onError: (error: unknown) => void) {
	const project = GCP_PROJECT_ID;
	if (process.env.VERCEL_ENV !== 'production' || !project || !GCP_WORKLOAD_IDENTITY_POOL_ID) return;
	async function write(project: string) {
		try {
			loggingAuth ??= googleWorkloadAuth(project, ['https://www.googleapis.com/auth/logging.write']);
			await loggingAuth.request({
				method: 'POST',
				url: 'https://logging.googleapis.com/v2/entries:write',
				data: {
					logName: `projects/${project}/logs/${logName}`,
					resource: { type: 'global' },
					entries: [{ severity, jsonPayload: payload }]
				},
				signal: AbortSignal.timeout(5000),
				retry: false
			});
		} catch (error) { onError(error); }
	}
	waitUntil(write(project));
}
