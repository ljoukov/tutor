import { tool } from '@ljoukov/llm';
import { z } from 'zod';
import { chooseNextExercise, resumeDraft } from '#lib/curriculum/next-exercise.js';
import { blindTitle } from '#lib/curriculum/check-mode.js';
import { papers } from '#lib/curriculum/index.js';
import { reserveFromIds, reservedExercise, reservedYears } from '#lib/papers/reserve.js';
import { readWrittenResults } from './written-results.js';
import { roundProgress } from '#lib/progress/round-one.js';
import { calculateActivity, localDay } from '#lib/progress/activity.js';
import type { AttemptResult } from '#lib/progress/model.js';
import { cloudPythonAddressSpaceMiB, pythonCaseTimeoutMs } from '#lib/python/limits.js';
import type { TutorPracticeRequest } from '#lib/tutor/protocol.js';
import { listProblems, publicProblem } from './ask-catalog.js';
import { sitePracticeProgress } from './ask-site.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { activePaperSitting, openedPaperYears } from './paper-sittings.js';
import { readProblemSnapshot } from './problem-snapshots.js';
import { readProgress, readStreakCredits } from './progress-store.js';
import { readPythonPreferences } from './python-preferences.js';
import { readRecommendationState } from './recommendation-store.js';

const problemId = z.string().regex(/^[a-z0-9-]{1,180}$/u);
const attemptId = z.uuid();
const kind = z.enum(['python', 'written']);
const take = 15;
const attemptsCollection = { python: 'attempts', written: 'textAttempts' } as const;
const attemptFields = ['questionId', 'recordedAt', 'passed', 'passedCases', 'totalCases', 'assessment'] as const;
const textFields = ['questionId', 'recordedAt', 'grade.verdict', 'assessment'] as const;

function score(attempt?: AttemptResult) {
	return attempt && { passed: attempt.passed, passedCases: attempt.passedCases, totalCases: attempt.totalCases, assessment: attempt.assessment };
}

// Share the same account snapshot across page context, problem searches and private tools in a turn.
export function askRecords(request: TutorPracticeRequest, account?: string) {
	let progressRead: ReturnType<typeof readProgress> | undefined;
	let reservedRead: Promise<Set<number>> | undefined;
	function progress() {
		if (!account) throw new Error('No signed-in learner');
		return progressRead ??= readProgress(account, { repairLegacy: false });
	}
	function reserved() {
		if (!account) return Promise.resolve(reserveFromIds(request.solved ?? []));
		return reservedRead ??= Promise.all([progress(), openedPaperYears(account)])
			.then(([records, opened]) => reservedYears(records, opened))
			.catch(() => new Set(papers.map(({ year }) => year)));
	}
	return { progress, reserved };
}

export function askTools(request: TutorPracticeRequest, signal: AbortSignal, account?: string,
	problemSnapshot?: string, records = askRecords(request, account)) {
	let remainingCalls = 12;
	let paperCheck: Promise<unknown> | undefined;
	let screenRead: ReturnType<typeof readProblemSnapshot> | undefined;
	let pythonPreferencesRead: ReturnType<typeof readPythonPreferences> | undefined;
	const filteredAttempts = new Map<string, Promise<FirebaseFirestore.QueryDocumentSnapshot[]>>();

	function reserve() {
		signal.throwIfAborted();
		if (remainingCalls <= 0) return false;
		remainingCalls--;
		return true;
	}

	async function privateRead<T>(read: (learner: FirebaseFirestore.DocumentReference, account: string) => Promise<T>) {
		if (!reserve()) return { status: 'tool-limit' as const };
		if (!account) return { status: 'unavailable' as const };
		try {
			paperCheck ??= activePaperSitting(account);
			if (await paperCheck) return { status: 'paper-active' as const };
			signal.throwIfAborted();
			return await read(learnerDocument(getFirestore(), account), account);
		} catch {
			signal.throwIfAborted();
			return { status: 'unavailable' as const };
		}
	}

	const getProgress = tool({
		description: 'Read this signed-in learner’s current BIO progress, recent problem summaries, XP, streak and next exercise. Use for personalized progress or recommendations. Supply exact problem IDs to focus on specific problems.',
		inputSchema: z.object({ ids: z.array(problemId).max(8).describe('Exact BIO problem IDs, or [] for an overview.') }),
		execute: async ({ ids }) => {
			// Offline and test snapshots carry the same public indicators used by Practice.
			if (!account) return { status: 'snapshot', ...sitePracticeProgress(request) };
			return privateRead(async (learner, learnerId) => {
				const [progress, credits, { recommendation, recentDraft }, writing] = await Promise.all([
					records.progress(), readStreakCredits(learnerId),
					readRecommendationState(learnerId).catch(() => ({ recommendation: null, recentDraft: null })),
					readWrittenResults(learnerId)
				]);
				const recent = Object.entries(progress).sort((a, b) => b[1].latest.recordedAt.localeCompare(a[1].latest.recordedAt));
				const offset = request.utcOffsetMinutes ?? recent[0]?.[1].latest.utcOffsetMinutes ?? 0;
				const activity = calculateActivity(progress, localDay(new Date(), offset), credits);
				const now = new Date();
				const draft = resumeDraft(progress, recentDraft, now, recommendation?.basedOnTextAt);
				const next = draft ?? chooseNextExercise(progress, recommendation?.questionId
					? { ...recommendation, questionId: recommendation.questionId } : null, undefined, now);
				const blind = next?.href.includes('?mode=');
				const { topics } = roundProgress(progress, now, [], writing ?? []);
				const selected = topics.find(topic => topic.id === request.topic);
				return {
					status: 'ok', activity,
					solved: recent.filter(([, item]) => item.solved).length,
					attempted: recent.length, writtenPartsCompleted: writing?.length,
					topics: topics.filter(topic => topic.attempted).map(({ title, track, techniques, practised, solo, transfer }) => ({
						title, question: track, totalTechniques: techniques.length, practised, onMyOwn: solo, usedAgain: transfer,
						reviewDue: techniques.filter(t => t.reviewDue).map(t => t.title)
					})),
					selectedTechniques: selected?.techniques.map(({ title, stage, reviewDue, evidence }) => ({
						title, stage, reviewDue, exercises: evidence.map(item => ({ id: item.id, kind: item.kind, at: item.at }))
					})),
					next: next && (blind
						? { title: blindTitle(next.question), url: '/', reason: next.reason }
						: { id: next.question.id, title: next.question.title, url: next.href, reason: next.reason }),
					problems: (ids.length ? ids : recent.slice(0, 10).map(([id]) => id)).map((id) => {
						const item = progress[id];
						return { id, solved: item?.solved ?? false, attempts: item?.attempts ?? 0, best: score(item?.best), latest: score(item?.latest) };
					})
				};
			});
		}
	});

	return {
		get_python_runner: tool({
			description: 'Read the current BIO Python runner rules, including supported libraries, package installation, memory, time per case, and the signed-in learner’s configured runtime. Use for questions about whether any import, package, or language feature works in BIO, Run, Submit, or the written scratchpad.',
			inputSchema: z.object({}),
			execute: async () => {
				if (!reserve()) return { status: 'tool-limit' };
				if (account) pythonPreferencesRead ??= readPythonPreferences(account);
				const preferences = await pythonPreferencesRead?.catch(() => undefined);
				signal.throwIfAborted();
				return {
					status: 'ok',
					appliesTo: 'Run, Submit, and the written Python scratchpad use the runner selected in Settings. Submit runs the grading cases instead of the visible examples or custom input.',
					timeLimitSecondsPerCase: pythonCaseTimeoutMs / 1000,
					timeLimitScope: 'Elapsed time for each test case, separate from runner startup and network time.',
					libraries: {
						policy: 'Use Python built-ins and the supported standard library. Some platform-specific modules or operations may be unavailable.',
						supportedExamples: ['bisect', 'collections', 'functools', 'heapq', 'itertools', 'math'],
						thirdPartyPackagesAvailable: false,
						canInstallPackages: false
					},
					modes: {
						browser: { name: 'This browser', memory: 'BIO sets no fixed memory cap. The browser, device, and WebAssembly runtime limit available memory.' },
						daytona: { name: 'Cloud Python', addressSpaceLimitMiBPerCase: cloudPythonAddressSpaceMiB }
					},
					configuredRuntime: preferences?.runtime ?? null,
					cloudAvailable: preferences?.daytonaAvailable ?? null
				};
			}
		}),
		list_problems: tool({
			description: 'Search or browse published BIO Python and written problems by title, ID or skill. Pass an empty query to browse. Follow nextOffset for more results. Returns IDs for read_problems.',
			inputSchema: z.object({
				query: z.string().trim().max(120).describe('The requested problem title, ID or skill. Use "" only when asked to browse unfiltered.'),
				kind: z.enum(['all', 'python', 'written']).describe('Type of problem. Use all when unknown.'),
				offset: z.number().int().min(0).max(20_000).describe('Start at zero. Use the returned nextOffset for a later page.')
			}),
			execute: async ({ query, kind, offset }) => reserve() ? listProblems(query, kind, offset, await records.reserved()) : { status: 'tool-limit' }
		}),
		read_problems: tool({
			description: 'Read the public statements, rules, constraints and examples of up to six problems in one call using exact problem IDs. Multiple calls can run in parallel. Use before describing a named BIO problem or comparing problems.',
			inputSchema: z.object({ ids: z.array(problemId).min(1).max(6) }),
			execute: async ({ ids }) => {
				if (!reserve()) return { status: 'tool-limit' };
				return Promise.all([...new Set(ids)].map(async (id) => {
					const current = id === (request.questionId ?? request.writtenId);
					if (!current && reservedExercise(id, await records.reserved())) return { status: 'reserved-paper' };
					if (account && problemSnapshot && current) {
						screenRead ??= readProblemSnapshot(getFirestore(), problemSnapshot).catch(() => undefined);
						const screen = await screenRead;
						if (screen?.id === id) return screen;
					}
					return publicProblem(id) ?? { id, status: 'not-found' };
				}));
			}
		}),
		get_my_progress: getProgress,
		list_my_attempts: tool({
			description: 'List this learner’s recorded submissions, most recent first, with dates and outcomes. Optionally filter by one problem ID and follow nextCursor. Select python or written.',
			inputSchema: z.object({
				kind, problemId: problemId.nullable().describe('Exact BIO problem ID, or null for all problems.'),
				cursor: attemptId.nullable().describe('Returned nextCursor, or null for the newest page.')
			}),
			execute: ({ kind, problemId, cursor }) => privateRead(async (learner) => {
				const collection = learner.collection(attemptsCollection[kind]);
				const fields = kind === 'python' ? attemptFields : textFields;
				let docs: FirebaseFirestore.QueryDocumentSnapshot[];
				if (problemId) {
					const key = kind + ':' + problemId;
					if (!filteredAttempts.has(key)) {
						filteredAttempts.set(key, collection.where('questionId', '==', problemId).select(...fields).get().then(({ docs }) =>
							docs.sort((a, b) => String(b.get('recordedAt')).localeCompare(String(a.get('recordedAt'))) || b.id.localeCompare(a.id))));
					}
					const matching = await filteredAttempts.get(key)!;
					const prior = cursor ? matching.findIndex(({ id }) => id === cursor) : -1;
					if (cursor && prior < 0) return { status: 'unknown-cursor' };
					docs = matching.slice(prior + 1, prior + 1 + take + 1);
				} else {
					let query = collection.orderBy('recordedAt', 'desc');
					if (cursor) {
						const prior = await collection.doc(cursor).get();
						if (!prior.exists) return { status: 'unknown-cursor' };
						query = query.startAfter(prior);
					}
					docs = (await query.select(...fields).limit(take + 1).get()).docs;
				}
				const rows = docs.slice(0, take);
				return { status: 'ok', attempts: rows.map((doc) => ({ id: doc.id, ...doc.data() })),
					nextCursor: docs.length > take ? rows.at(-1)?.id : null };
			})
		}),
		read_my_attempt: tool({
			description: 'Read one of this learner’s submissions by exact ID, including saved Python code or a written answer, if it was recorded. Use when asked about a specific attempt or to inspect the learner’s approach.',
			inputSchema: z.object({ kind, attemptId }),
			execute: ({ kind, attemptId }) => privateRead(async (learner) => {
				const [attempt, code] = await Promise.all([
					learner.collection(attemptsCollection[kind]).doc(attemptId).get(),
					kind === 'python' ? learner.collection('submissionCode').doc(attemptId).get() : undefined
				]);
				if (!attempt.exists) return { status: 'not-found' };
				const savedWork = code?.get('text') ?? attempt.get('answer');
				const work = typeof savedWork === 'string' ? savedWork.slice(0, 16_000) : undefined;
				return {
					status: 'ok', id: attemptId, problemId: attempt.get('questionId'), recordedAt: attempt.get('recordedAt'),
					outcome: kind === 'python' ? score(attempt.data() as AttemptResult) : attempt.get('grade.verdict') ?? attempt.get('assessment'),
					work, truncated: Boolean(code?.get('truncated') || (work !== undefined && work.length < savedWork.length))
				};
			})
		}),
		explain_concept: tool({
			terminal: true,
			description: 'Answer a standalone Python, computer science or BIO-related maths question directly with an independent example. Use for terse syntax and API questions, error names, and follow-ups asking for examples. For BIO runtime compatibility, packages or limits, use get_python_runner. Supply a neutral topic with exact syntax where relevant. Never supply an exercise prompt, personal work, or a request to solve a problem.',
			inputSchema: z.object({ topic: z.string().trim().min(1).max(240) }),
			execute: ({ topic }) => { signal.throwIfAborted(); return topic; }
		})
	};
}
