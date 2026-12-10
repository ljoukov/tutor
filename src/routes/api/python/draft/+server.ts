import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { findQuestion } from '#lib/curriculum/index.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import { pythonDraftAccountHeader, pythonDraftCodeLimit, pythonDraftHistoryLimit, pythonDraftHistorySteps } from '#lib/python/draft.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readJson } from '#lib/server/json-body.js';
import { readPythonDraft, writePythonDraft } from '#lib/server/python-drafts.js';
import type { RequestEvent, RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const maxPayload = 768 * 1024;
const scopeSchema = z.strictObject({ questionId: z.string().max(190), assessment: z.enum(['check', 'transfer']).nullable() });
const historyBranch = z.array(z.record(z.string(), z.unknown())).max(pythonDraftHistorySteps);
const writeSchema = scopeSchema.extend({
	code: z.string(),
	history: z.strictObject({ version: z.literal(1), done: historyBranch, undone: historyBranch }).nullable(),
	revision: z.uuid(), baseRevision: z.uuid().nullable(), assisted: z.boolean()
});

const problem = (error: string, status: number) => json({ error }, { status, headers });

function accountFor({ locals, request }: RequestEvent) {
	const account = locals.user?.id;
	if (!account) return problem('signed_out', 401);
	if (request.headers.get(pythonDraftAccountHeader) !== account) return problem('account_changed', 409);
	return account;
}

function knownScope({ questionId, assessment }: z.infer<typeof scopeSchema>) {
	return !!findQuestion(questionId) && (assessment === null || adaptiveExercise(questionId)?.role === assessment);
}

export const GET: RequestHandler = async (event) => {
	const account = accountFor(event);
	if (typeof account !== 'string') return account;
	const params = event.url.searchParams;
	const scope = scopeSchema.safeParse({ questionId: params.get('questionId'), assessment: params.get('assessment') });
	if (!scope.success || !knownScope(scope.data)) return problem('unknown_problem', 400);
	if (!isFirestoreConfigured()) return problem('draft_unavailable', 503);
	try {
		return json(await readPythonDraft(account, scope.data), { headers });
	} catch {
		return problem('draft_unavailable', 503);
	}
};

export const PUT: RequestHandler = async (event) => {
	const account = accountFor(event);
	if (typeof account !== 'string') return account;
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) return problem('origin', 403);
	if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return problem('content_type', 415);
	if (Number(request.headers.get('content-length')) > maxPayload) return problem('request_size', 413);
	const input = writeSchema.safeParse(await readJson(request, maxPayload));
	if (!input.success || !knownScope(input.data)) return problem('bad_request', 400);
	if (!isFirestoreConfigured()) return problem('draft_unavailable', 503);
	let historyJson: string | null;
	try {
		historyJson = input.data.history ? JSON.stringify(input.data.history) : null;
	} catch {
		return problem('bad_request', 400);
	}
	if (Buffer.byteLength(input.data.code) > pythonDraftCodeLimit || (historyJson && Buffer.byteLength(historyJson) > pythonDraftHistoryLimit)) {
		return problem('request_size', 413);
	}
	try {
		const { conflict, ...result } = await writePythonDraft(account, input.data, historyJson);
		return json(result, { status: conflict ? 409 : 200, headers });
	} catch {
		return problem('draft_unavailable', 503);
	}
};
