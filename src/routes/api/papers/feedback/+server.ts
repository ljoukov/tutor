import { json, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { paperFeedback } from '#lib/server/paper-feedback.js';
import { PaperStoreError } from '#lib/server/paper-sittings.js';
import { readJson } from '#lib/server/json-body.js';
import { TextCompletionError } from '#lib/server/text-completions.js';

const headers = { 'cache-control': 'private, no-store' };
const failure = (message: string, status: number) => json({ message }, { status, headers });
const input = z.strictObject({ id: z.uuid(), part: z.string().regex(/^q[123][b-z]$/) });

async function endpoint({ locals, request, url }: RequestEvent) {
	const account = locals.user?.id;
	if (!account) return failure('Sign in to check your answer.', 401);
	if (request.headers.get('x-paper-account') !== account) return failure('Your account changed. Refresh this page.', 409);
	const check = request.method === 'POST';
	if (check && request.headers.get('origin') !== url.origin) return failure('Open BIO and try again.', 403);
	if (check && request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return failure('Expected JSON.', 415);
	const body = input.safeParse(check ? await readJson(request, 1024) : Object.fromEntries(url.searchParams));
	if (!body.success) return failure('Unknown paper or written question.', 400);
	try {
		const grade = await paperFeedback(account, body.data.id, body.data.part, check);
		return json({ grade }, { headers });
	} catch (error) {
		if (error instanceof PaperStoreError) return failure(error.message, error.status);
		if (error instanceof TextCompletionError && error.status === 429) {
			const delay = error.retryAfter ?? 60;
			return json({ message: `Try another answer check in ${delay} seconds.` }, {
				status: 429, headers: { ...headers, 'retry-after': String(delay) }
			});
		}
		return failure('Couldn’t check this answer. Try again.', 503);
	}
}

export { endpoint as GET, endpoint as POST };
