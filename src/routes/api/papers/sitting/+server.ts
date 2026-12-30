import { json } from '@sveltejs/kit';
import { maxAnswerLength } from '#lib/papers/sitting.js';
import { paperQuestions } from '#lib/server/paper-questions.js';
import { activePaperSitting, PaperStoreError, readPaperSitting, startPaperSitting, updatePaperSitting } from '#lib/server/paper-sittings.js';
import { readJson } from '#lib/server/json-body.js';
import { z } from 'zod';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const error = (message: string, status = 400) => json({ message }, { status, headers });
function failed(e: unknown) {
	if (e instanceof PaperStoreError) return error(e.message, e.status);
	console.warn('Paper sitting storage unavailable.');
	return error('Could not save or open this paper. Try again.', 503);
}

export const GET: RequestHandler = async ({ locals, url, request }) => {
	const id = locals.user?.id;
	if (!id) return error('Sign in to see your paper.', 401);
	if (request.headers.get('x-paper-account') !== id) return error('Your account changed. Refresh this page.', 409);
	const year = Number(url.searchParams.get('year'));
	const sittingId = url.searchParams.get('id') ?? undefined;
	if ((sittingId && !z.uuid().safeParse(sittingId).success) || (year && !paperQuestions(year).length)) return error('Unknown paper.');
	try {
		const active = await activePaperSitting(id);
		if (!year) return json({ active, now: Date.now() }, { headers });
		if (active && (year !== active.year || (sittingId && sittingId !== active.id))) return error(`Finish the ${active.year} paper first.`, 423);
		return json({ sitting: await readPaperSitting(id, year, active?.id ?? sittingId), now: Date.now() }, { headers });
	} catch (e) { return failed(e); }
};

const input = z.object({
	action: z.enum(['start', 'save', 'finish', 'mark', 'pause', 'resume']), id: z.uuid(), year: z.number().int(),
	clockVersion: z.number().int().nonnegative().optional(),
	answers: z.record(z.string(), z.string().max(maxAnswerLength)).optional(),
	marks: z.record(z.string(), z.number().int().min(0).nullable()).optional()
});

export const POST: RequestHandler = async ({ locals, request, url }) => {
	if (request.headers.get('origin') !== url.origin) return error('Open BIO and try again.', 403);
	const account = locals.user?.id;
	if (!account) return error('Sign in to save this paper.', 401);
	if (request.headers.get('x-paper-account') !== account) return error('Your account changed. Refresh this page.', 409);
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return error('Expected JSON.', 415);
	const body = input.safeParse(await readJson(request, 768 * 1024));
	if (!body.success) return error('Check your answers and try again.');
	const { action, id, year, answers = {}, marks = {} } = body.data;
	const questions = paperQuestions(year);
	if (!questions.length) return error('Unknown paper.', 404);
	const limits = new Map(questions.flatMap((q) => [
		[`q${q.number}`, q.codeMarks] as const, ...q.parts.map((p) => [p.id, p.marks] as const)
	]));
	if (Object.keys(answers).some((k) => !limits.has(k)) || Object.entries(marks).some(([k, m]) => !limits.has(k) || (m !== null && m > limits.get(k)!))) {
		return error('Check the question and marks.');
	}
	try {
		const sitting = action === 'start' ? await startPaperSitting(account, year, id)
			: await updatePaperSitting(account, year, id, action, answers, marks, body.data.clockVersion);
		return json({ sitting, now: Date.now() }, { headers });
	} catch (e) { return failed(e); }
};
