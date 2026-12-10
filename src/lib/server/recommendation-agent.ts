import { runToolLoop, tool } from '@ljoukov/llm';
import { z } from 'zod';
import type { AnalysisSource } from '#lib/progress/session-analysis.js';
import type { createSessionArchive } from './session-archive.js';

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

export async function investigateSessions<Schema extends z.ZodType>(request: AnalysisAgentRequest<Schema>) {
	let remainingCalls = 28;
	let remainingBytes = 148_000;
	const inspectedWork = new Set<string>();
	const virtualFiles = new Map(Object.entries(request.files).map(([name, value]) =>
		['/review/' + name + '.json', JSON.stringify(value, null, 2) ?? 'null']));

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
		provider: 'openai', access: 'subscription', model: 'gpt-6.2-sol', speed: 'standard',
		thinkingLevel: 'xhigh', thinkingLevelPolicy: 'strict', signal: request.signal, maxSteps: 10,
		instructions: request.instructions + `

The attached virtual filesystem contains saved evidence for this learner. Start with /review and use list_session_files to explore. Compare two useful episodes before spending the budget on more recent verdicts. Find a before-or-after change on one problem and inspect work involving the same decision in a different setting, or find a contrast between what the learner did and the help supplied. Open the actual drafts, submissions or written answers and exact Ask replies with read_session_file. An across-problems pattern needs evidence from a work record you opened in each setting. Use the saved problem formulation when available. A current formulation for an older record is historical context only. Read independent files in parallel and follow nextCursor or nextOffset for more. Cite the supplied evidenceKey for each new finding. When ready, call submit_recommendation once. Do not put personal identifiers or raw code or dialogue into the assessment.`,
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
							const text = file.slice(from, end);
							openedWork = [...text.matchAll(/"evidence": "(E\d+)"/gu)].map(([, key]) => key).filter((key) => request.workKeys.has(key));
							return { status: 'ok', path, text, nextOffset: end < file.length ? end : null };
						}
						const read = await request.archive?.read({ path, offset: from });
						if (!read) return { status: 'not-found', path };
						if ('evidence' in read && read.evidence) {
							const { evidence, work, ...page } = read;
							const evidenceKey = request.reference(evidence);
							if (work) openedWork = [evidenceKey];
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
