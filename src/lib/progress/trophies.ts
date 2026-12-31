import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
import { bonusTarget, localDay } from './activity.js';
import { firstSolves } from './solve-milestones.js';
import type { ProgressMap } from './model.js';
import type { AchievementId, ProgressOverview } from './overview.js';

export type TrophyId = AchievementId | 'hat-trick' | 'trio' | 'summit' | 'q1' | 'q2' | 'q3' | 'decathlon';
type Receipt = { at: string; id: string; attemptId?: string; title?: string; day?: string };
export interface Trophy {
	id: TrophyId;
	title: string;
	description: string;
	earned: boolean;
	current: number;
	target: number;
	receipt?: Receipt;
	previous?: boolean;
}

const byTime = (a: Receipt, b: Receipt) => Date.parse(a.at) - Date.parse(b.at)
	|| (a.attemptId ?? a.id).localeCompare(b.attemptId ?? b.id);

// Find the earliest evidence for each objective, then use the receipt which
// crossed its threshold. One program can demonstrate several techniques.
export function trophyCase(progress: ProgressMap, overview: ProgressOverview) {
	const awards: Trophy[] = [];
	function award(id: TrophyId, title: string, description: string, events: Receipt[], target = 1,
		completed?: string) {
		const count = events.length;
		const prior = overview.achievements.find(a => a.id === id);
		const earned = prior?.earned ?? count >= target;
		awards.push({ id, title, earned, target, current: Math.min(target, count),
			previous: prior?.previous, receipt: earned && !prior?.previous ? events[target - 1] : undefined,
			description: prior?.previous ? 'Earned on the previous course.' : earned && completed ? completed : description });
	}

	const days = new Map<string, Receipt[]>();
	const solves = firstSolves(progress).map(solve => {
		const day = localDay(new Date(solve.recordedAt), solve.utcOffsetMinutes ?? 0);
		const event = { at: solve.recordedAt, id: solve.questionId, attemptId: solve.attemptId, day };
		if (!days.has(day)) days.set(day, []);
		days.get(day)!.push(event);
		return event;
	});
	const receipts = new Map(solves.map(event => [event.attemptId, event]));
	const tracks = overview.tracks.map(({ number, skills }) => {
		const topics: Receipt[] = [], checks: Receipt[] = [], transfers: Receipt[] = [];
		for (const topic of skills) {
			const practice: Receipt[] = [];
			for (const technique of topic.techniques) {
				const independent = technique.evidence.find(item => item.kind === 'check' || item.kind === 'transfer');
				const transfer = technique.evidence.find(item => item.kind === 'transfer');
				if (independent) checks.push(receipts.get(independent.attemptId) ?? independent);
				if (transfer) transfers.push(receipts.get(transfer.attemptId) ?? transfer);
				const first = technique.evidence.find(item => item.kind !== 'attempt' && item.kind !== 'step');
				if (first) practice.push(receipts.get(first.attemptId) ?? first);
				if (technique.written?.verdict === 'correct') practice.push(technique.written);
			}
			if (practice.length) topics.push(practice.sort(byTime)[0]);
		}
		return { number, topics: topics.sort(byTime), total: skills.length, checks: checks.sort(byTime), transfers };
	});
	const checks = tracks.flatMap(track => track.checks).sort(byTime);
	const bestDay = [...days.values()].sort((a,b) => b.length - a.length)[0] ?? [];
	const firstBonus = [...days.values()].find(day => day.length >= bonusTarget);
	award('first-solve', 'First solve', 'Submit your first correct program.', solves, 1, 'Submitted your first correct program.');
	award('hat-trick', 'Hat trick', 'Solve three different problems in one day.', firstBonus ?? bestDay, bonusTarget);
	award('solo', 'Solo solve', 'Pass a fresh check without help.', checks, 1, 'Passed a quick check without help.');
	award('transfer', 'New context', 'Use a technique independently on a different kind of problem at least 24 hours later.',
		tracks.flatMap(track => track.transfers).sort(byTime));
	award('summit', 'Summit', 'Solve a problem rated 1500 or higher.', solves.filter(e => (codingDifficultyRating(e.id)?.score ?? 0) >= 1500));
	award('trio', 'All-rounder', 'Pass an independent check in each of Q1, Q2 and Q3.',
		tracks.flatMap(track => track.checks.slice(0, 1)).sort(byTime), 3);
	for (const track of tracks) {
		award(('q' + track.number) as TrophyId, 'Q' + track.number + ' explorer',
			'Practise four different topics in Q' + track.number + '.', track.topics, 4);
	}
	award('full-track', 'Full track', 'Practise every topic in one question.',
		tracks.flatMap(t => t.topics.slice(t.total - 1)).sort(byTime));
	award('decathlon', 'Decathlon', 'Demonstrate ten techniques in independent checks.', checks, 10);
	award('all-topics', 'Round One', 'Practise every topic across all three questions.',
		tracks.flatMap(track => track.topics).sort(byTime), overview.total);
	return awards;
}
