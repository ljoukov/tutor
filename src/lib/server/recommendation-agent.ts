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
	signal: AbortSignal;
};

const pathSchema = z.string().startsWith('/').max(400);
const chunkSize = 7000;

export async function investigateSessions<Schema extends z.ZodType>(request: AnalysisAgentRequest<Schema>): Promise<{ value: z.output<Schema> }> {
	let remainingCalls = 28;
	let remainingBytes = 148_000;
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

The attached virtual filesystem contains saved evidence for this learner. Start with /review and use list_session_files to explore. Open the exact Ask replies, graded attempts and session events with read_session_file before drawing a conclusion about their reasoning or comparing revisions. Use the saved problem formulation when available. A current formulation for an older record is historical context only. Explore selectively around the latest work and earlier findings. Read independent files in parallel when useful and follow nextCursor or nextOffset for more. Missing captures do not establish what happened. Cite the supplied evidenceKey for each new finding. When ready, call submit_recommendation once. Do not put personal identifiers or raw code or dialogue into the assessment.`,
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
				execute: ({ path, offset }) => explore(async () => {
					const from = offset ?? 0;
					const file = virtualFiles.get(path);
					if (file !== undefined) {
						const end = from + chunkSize;
						return { status: 'ok', path, text: file.slice(from, end), nextOffset: end < file.length ? end : null };
					}
					const read = await request.archive?.read({ path, offset: from });
					if (!read) return { status: 'not-found', path };
					if ('evidence' in read && read.evidence) {
						const { evidence, ...result } = read;
						return { ...result, evidenceKey: request.reference(evidence) };
					}
					return read;
				})
			}),
			submit_recommendation: tool({
				description: 'Finish the review with the recommendation and evidence-linked assessment.',
				inputSchema: request.schema, terminal: true, execute: (value) => value
			})
		}
	});
	const submission = result.steps.at(-1)?.toolCalls.findLast((call) => call.toolName === 'submit_recommendation' && !call.error);
	if (!submission) throw new Error('The session analysis did not submit a recommendation.');
	return { value: request.schema.parse(submission.input) };
}
