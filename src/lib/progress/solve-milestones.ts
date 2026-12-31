import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
import { questions, questionTrack } from '#lib/curriculum/index.js';
import { localDay } from './activity.js';
import { earliestSolve, type PracticeAttempt, type ProgressMap } from './model.js';

type Kind = 'solves' | 'challenge' | 'debug' | 'days' | 'range';

interface SolveBadge {
	tier: number;
	target: number;
	title: string;
	description: string;
	earnedAt?: string;
	questionId?: string;
	attemptId?: string;
}

export interface SolveGroup {
	kind: Kind;
	title: string;
	count: number;
	badges: SolveBadge[];
}

const tracks = new Map(questions.map(q => [q.id, questionTrack(q)]));
const problems = (n: number) => n === 1 ? 'one problem' : n + ' problems';

// Derive the award and its date from the same receipt. Reloads, late sync and
// opening a past result must never grant additional XP or duplicate an award.
export function firstSolves(progress: ProgressMap) {
	return Object.entries(progress).flatMap(([id, record]) => {
		if (!record.solved || !tracks.has(id)) return [];
		const first = record.firstSolved ?? earliestSolve(record.best, record.latest);
		return first?.passed && first.questionId === id && Number.isFinite(Date.parse(first.recordedAt)) ? [first] : [];
	}).sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt) || a.attemptId.localeCompare(b.attemptId));
}

export function solveMilestones(progress: ProgressMap): SolveGroup[] {
	const solves = firstSolves(progress);
	const days = new Set<string>();
	const byTrack = [0, 0, 0];
	const range: PracticeAttempt[] = [], debug: PracticeAttempt[] = [], daily: PracticeAttempt[] = [], challenge: PracticeAttempt[] = [];
	for (const solve of solves) {
		const id = solve.questionId;
		const first = progress[id].firstAttempt;
		if (first && first.questionId === id && !first.passed && first.recordedAt < solve.recordedAt) debug.push(solve);
		if ((codingDifficultyRating(id)?.score ?? 0) >= 1100) challenge.push(solve);
		const day = localDay(new Date(solve.recordedAt), solve.utcOffsetMinutes ?? 0);
		if (!days.has(day)) {
			days.add(day);
			daily.push(solve);
		}
		byTrack[tracks.get(id)! - 1]++;
		if (Math.min(...byTrack) > range.length) range.push(solve);
	}

	function group(kind: Kind, title: string, events: PracticeAttempt[], targets: number[],
		label: (n: number) => string, describe: (n: number) => string): SolveGroup {
		return { kind, title, count: events.length, badges: targets.map((target, i) => {
			const event = events[target - 1];
			return {
				target, tier: i + 1, title: label(target), description: describe(target),
				...(event && { earnedAt: event.recordedAt, attemptId: event.attemptId, questionId: event.questionId })
			};
		}) };
	}
	return [
		group('solves', 'Problems solved', solves, [2, 5, 10, 12, 25, 35, 50, 75, 120, 200],
			n => n + ' solves', n => 'Solve ' + n + ' different coding problems.'),
		group('challenge', 'Rated 1100+', challenge, [1, 3, 8, 12, 20, 40, 80],
			n => n === 1 ? 'First 1100+' : n + ' at 1100+', n => 'Solve ' + problems(n) + ' rated 1100 or higher.'),
		group('debug', 'Debugging', debug, [1, 3, 5, 8, 15, 30],
			n => n === 1 ? 'First fix' : n + ' fixes', n => 'Solve ' + problems(n) + ' after a failed submission.'),
		group('days', 'Practice days', daily, [2, 5, 9, 15, 25, 40, 60],
			n => n + ' practice days', n => 'Solve a new problem on ' + n + ' different days. Breaks are fine.'),
		group('range', 'All three questions', range, [1, 3, 5, 10, 20, 40],
			n => n + ' in each question', n => 'Solve ' + problems(n) + ' in each of Q1, Q2 and Q3.')
	];
}
