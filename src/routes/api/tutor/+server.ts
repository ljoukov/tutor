import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { coach, tutorConfigured } from '#lib/server/tutor.js';
import { tutorAccessStatus } from '#lib/server/tutor-access.js';
import type { TutorAccessProblem, TutorError, TutorResponse, TutorStatus } from '#lib/tutor/protocol.js';
import type { RequestHandler } from './$types';

const maxBodyBytes = 64 * 1024;
const requestSchema = z.object({
	action: z.enum(['hint', 'ask']),
	questionId: z.string().trim().min(1).max(180),
	text: z.string().trim().max(2000).optional(),
	code: z.string().max(12_000).optional(),
	runOutput: z.string().max(5000).optional(),
	previousHint: z.string().max(500).optional(),
	history: z.array(z.object({
		role: z.enum(['user', 'assistant']),
		text: z.string().trim().min(1).max(2000)
	})).max(8).optional()
}).refine((value) => value.action !== 'ask' || Boolean(value.text));

const privateHeaders = { 'cache-control': 'private, no-store' };

function problem(message: string, status: number, access?: TutorAccessProblem) {
	return json({ message, access } satisfies TutorError, { status, headers: privateHeaders });
}

function statusFor(event: Parameters<RequestHandler>[0]): TutorStatus['status'] {
	if (!tutorConfigured()) return 'unconfigured';
	const access = tutorAccessStatus(event);
	return access === 'authorized' ? 'ready' : access;
}

async function readJson(request: Request): Promise<unknown> {
	if (!request.body) return null;

	const reader = request.body.getReader();
	const decoder = new TextDecoder();
	let text = '';
	let size = 0;
	try {
		while (true) {
			const { value, done } = await reader.read();
			if (done) return JSON.parse(text + decoder.decode());
			size += value.byteLength;
			if (size > maxBodyBytes) return null;
			text += decoder.decode(value, { stream: true });
		}
	} catch {
		return null;
	} finally {
		void reader.cancel().catch(() => undefined);
		reader.releaseLock();
	}
}

export const GET: RequestHandler = (event) => {
	const status = statusFor(event);
	return json({ status } satisfies TutorStatus, { headers: privateHeaders });
};

export const POST: RequestHandler = async (event) => {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) {
		return problem('Open the tutor page and try again.', 403);
	}
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
		return problem('The tutor expects a JSON request.', 415);
	}

	const status = statusFor(event);
	if (status === 'sign-in-required') return problem('Sign in to use the tutor.', 401, status);
	if (status === 'unconfigured') return problem('Tutoring is unavailable.', 503, status);

	const parsed = requestSchema.safeParse(await readJson(request));
	if (!parsed.success) return problem('Check your message and try again.', 400);

	const input = parsed.data;
	try {
		const result = await coach(input, request.signal);
		if (!result) return problem('That practice question was not found.', 404);

		return json({ kind: result.kind, text: result.text } satisfies TutorResponse, {
			headers: {
				...privateHeaders,
				'x-tutor-model': result.model,
				'x-tutor-model-version': result.modelVersion.replace(/[^a-z0-9_.:-]/gi, ''),
				'x-tutor-speed-requested': result.requestedSpeed,
				'x-tutor-speed': result.effectiveSpeed ?? 'unreported',
				'x-tutor-source': result.source
			}
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : '';
		const status = message.match(/^(?:LLM auth request for openai failed|ChatGPT Codex request failed) \((\d{3})\)/u);
		const kind = request.signal.aborted
			? 'aborted'
			: status?.[0] ?? (error instanceof Error ? error.name : 'unknown');
		console.warn('Tutor generation failed.', kind);
		return problem('The tutor could not reply. Try again.', 502);
	}
};
