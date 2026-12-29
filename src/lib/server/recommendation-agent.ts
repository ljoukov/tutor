import { runToolLoop, tool } from '@ljoukov/llm';
import { z } from 'zod';
import type { AnalysisSource } from '#lib/progress/session-analysis.js';
import type { createSessionArchive } from './session-archive.js';
import { reviewModel } from './review-model.js';

export type SessionArchive = ReturnType<typeof createSessionArchive>;
type AnalysisAgentRequest<Schema extends z.ZodType> = {
	schema: Schema;
	instructions: string;
	inventory: Record<string, unknown>;
	files: Record<string, unknown>;
	archive?: SessionArchive;
	reference: (source: AnalysisSource) => string;
	workKeys: ReadonlySet<string>;
	signal: AbortSignal;
};

const pathSchema = z.string().startsWith('/').max(400);
const chunkSize = 7000;

function reviewFile(value: unknown, workKeys: ReadonlySet<string>) {
	const text = JSON.stringify(value, null, 2) ?? 'null';
	// A page can end after a citation but before the code, or start after a long written answer.
	// Track the work itself so reading a key alone never counts as inspecting that record.
	const spans: { key: string; start: number; end: number }[] = [];
	let cursor = 0;
	for (const row of Array.isArray(value) ? value : [value]) {
		if (!row || !workKeys.has(row.evidence)) continue;
		const field = row.submittedCodeExcerpt ? 'submittedCodeExcerpt' : 'writtenAnswer';
		const content = JSON.stringify(row[field]);
		if (!content) continue;
		const prefix = '"' + field + '": ';
		const position = text.indexOf(prefix + content, cursor);
		if (position < 0) continue;
		const start = position + prefix.length + 1;
		cursor = start + content.length - 2;
		spans.push({ key: row.evidence, start, end: cursor });
	}
	return { text, spans };
}

export async function investigateSessions<Schema extends z.ZodType>(request: AnalysisAgentRequest<Schema>) {
	let remainingCalls = 28;
	let remainingBytes = 148_000;
	const inspectedWork = new Set<string>();
	const virtualFiles = new Map(Object.entries(request.files).map(([name, value]) =>
		['/review/' + name + '.json', reviewFile(value, request.workKeys)]));

	async function explore<T extends object>(operation: () => T | Promise<T>) {
		request.signal.throwIfAborted();
		if (remainingCalls <= 0 || remainingBytes < 256) return { status: 'tool-budget-exhausted' };
		remainingCalls--;
		const result = await operation();
		const bytes = Buffer.byteLength(JSON.stringify(result));
		if (bytes > remainingBytes) return { status: 'tool-budget-exhausted' };
		remainingBytes -= bytes;
		return result;
	}

	const result = await runToolLoop({
		...reviewModel, signal: request.signal, maxSteps: 10,
		instructions: request.instructions + `

The attached virtual filesystem contains saved evidence for this learner. Start by reading /review/current.json and the related recent submissions or written answers in /review. If the latest work is missing or truncated, look for the complete saved attempt in /submissions or /written. Use list_session_files to explore. Compare the latest work with an earlier attempt, a related decision on another problem or an exact Ask reply. Open the actual drafts, submissions or written answers and exact Ask replies with read_session_file. Use the saved problem formulation when available. A current formulation for an older record is historical context only. Read independent files in parallel and follow nextCursor or nextOffset for more. Cite current.evidence for the latest work and the supplied evidenceKey for each supporting record. When ready, call submit_recommendation once. Do not put personal identifiers or raw code or dialogue into the assessment.`,
		input: JSON.stringify(request.inventory),
		tools: {
			list_session_files: tool({
				description: 'List a directory in the learner’s read-only session archive. Start at / or /review. Follow nextCursor to list older material.',
				inputSchema: z.object({ path: pathSchema, cursor: z.string().max(400).nullish() }),
				execute: ({ path, cursor }) => explore(async () => {
					const review = { path: '/review', kind: 'directory' as const, label: 'Current review and recent evidence' };
					if (path === '/review') {
						return { status: 'ok', path, entries: [...virtualFiles.keys()].map((file) =>
							({ path: file, kind: 'file', label: file.slice(8) })), nextCursor: null };
					}
					const page = await request.archive?.list({ path, cursor: cursor ?? undefined });
					if (path === '/' && !cursor) return {
						status: 'ok', path, entries: [review, ...(page && 'entries' in page ? page.entries : [])], nextCursor: null
					};
					return page ?? { status: 'not-found', path };
				})
			}),
			read_session_file: tool({
				description: 'Read a listed file from the session archive. A current public problem can also be opened directly at /problems/python/{id}.json or /problems/written/{id}.json. Follow nextOffset for the rest of a long file. Cite evidenceKey when using a historical record.',
				inputSchema: z.object({ path: pathSchema, offset: z.number().int().min(0).max(1_000_000).nullish() }),
				execute: async ({ path, offset }) => {
					let openedWork: string[] = [];
					const result = await explore(async () => {
						const from = offset ?? 0;
						const file = virtualFiles.get(path);
						if (file !== undefined) {
							const end = from + chunkSize;
							const text = file.text.slice(from, end);
							openedWork = file.spans.filter((span) => span.start < end && span.end > from).map(({ key }) => key);
							return { status: 'ok', path, text, nextOffset: end < file.text.length ? end : null };
						}
						const read = await request.archive?.read({ path, offset: from });
						if (!read) return { status: 'not-found', path };
						if ('evidence' in read && read.evidence) {
							const { evidence, work, ...page } = read;
							const evidenceKey = request.reference(evidence);
							if (work && page.text.trim()) openedWork = [evidenceKey];
							return { ...page, evidenceKey };
						}
						return read;
					});
					if (result.status === 'ok') for (const key of openedWork) inspectedWork.add(key);
					return result;
				}
			}),
			submit_recommendation: tool({
				description: 'Finish the review with the recommendation and evidence-linked assessment.',
				inputSchema: request.schema, terminal: true, execute: (value) => value
			})
		}
	});
	const submission = result.steps.at(-1)?.toolCalls.findLast((call) => call.toolName === 'submit_recommendation' && !call.error);
	if (!submission) throw new Error('The session analysis did not submit a recommendation.');
	return { value: request.schema.parse(submission.input), inspectedWork };
}
