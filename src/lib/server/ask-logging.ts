import { waitUntil } from '@vercel/functions';
import { GCP_PROJECT_ID, GCP_WORKLOAD_IDENTITY_POOL_ID } from '$app/env/private';
import { googleWorkloadAuth } from './google-workload-auth.js';

type Stage = 'admission' | 'workflow-start' | 'stream-open' | 'stream-read' | 'claim' | 'paper-status'
	| 'model' | 'guided-format' | 'guided-rewrite' | 'concept-reference' | 'save-reply' | 'publish-reply';
type AskEvent = {
	stage: Stage;
	outcome: 'answered' | 'fallback' | 'failed' | 'recovered';
	elapsedMs?: number;
	turnId?: string;
	runId?: string;
	model?: string;
	toolCalls?: number;
	toolFailures?: number;
};
let loggingAuth: ReturnType<typeof googleWorkloadAuth> | undefined;

function errorDetails(error: unknown) {
	if (!(error instanceof Error)) return {};
	const { name, message } = error;
	const fields = error as Error & { code?: unknown; status?: unknown; response?: { status?: unknown } };
	const status = fields.status ?? fields.response?.status
		?? /\b(?:HTTP|status(?: code)?)[: ]+([45][0-9]{2})\b/i.exec(message)?.[1];
	const number = Number(typeof status === 'number' || typeof status === 'string' ? status : NaN);
	const category = name === 'TimeoutError' || /\b(?:timed out|timeout)\b/i.test(message) ? 'timeout'
		: name === 'AbortError' ? 'aborted'
		: error instanceof SyntaxError ? 'parse'
		: name === 'WorkflowStartError' ? 'workflow-start'
		: /\bfetch failed\b/i.test(message) ? 'transport' : 'error';
	return {
		errorCategory: category,
		...(Number.isInteger(number) && number >= 400 && number <= 599 && { status: number }),
		...(typeof fields.code === 'number' && Number.isSafeInteger(fields.code) && { errorCode: fields.code })
	};
}

async function writeCloudLog(project: string, severity: string, payload: object) {
	try {
		loggingAuth ??= googleWorkloadAuth(project, ['https://www.googleapis.com/auth/logging.write']);
		await loggingAuth.request({
			method: 'POST',
			url: 'https://logging.googleapis.com/v2/entries:write',
			data: {
				logName: `projects/${project}/logs/bio-ask`,
				resource: { type: 'global' },
				entries: [{ severity, jsonPayload: payload }]
			},
			signal: AbortSignal.timeout(5000),
			retry: false
		});
	} catch (error) {
		console.warn('BIO Ask Cloud Logging write failed.', errorDetails(error));
	}
}

export function logAsk(event: AskEvent, error?: unknown) {
	// Only emit operational metadata. Provider errors can contain student text or model output.
	const warning = event.outcome !== 'answered';
	const payload = {
		message: 'BIO Ask',
		...event,
		...errorDetails(error),
		region: process.env.VERCEL_REGION,
		revision: process.env.VERCEL_GIT_COMMIT_SHA
	};
	(warning ? console.warn : console.info)(JSON.stringify(payload));
	if (process.env.VERCEL_ENV === 'production' && GCP_PROJECT_ID && GCP_WORKLOAD_IDENTITY_POOL_ID) {
		waitUntil(writeCloudLog(GCP_PROJECT_ID, warning ? 'WARNING' : 'INFO', payload));
	}
}
