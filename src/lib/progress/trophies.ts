import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
import { practiceActions } from '#lib/curriculum/round-one/written-practice.js';
import type { Track } from '#lib/curriculum/types.js';
import { bonusTarget, localDay } from './activity.js';
import { firstSolves } from './solve-milestones.js';
import type { ProgressMap } from './model.js';
import type { AchievementId, ProgressOverview } from './overview.js';
import type { RoundEvidence } from './round-one.js';
import type { WrittenResult } from './text-completion.js';

export type TrophyId = AchievementId | 'hat-trick' | 'trio' | 'summit' | 'decathlon' | 'atlas' | 'quill'
	| `q${Track}` | `solo${Track}` | `again${Track}`;
type Receipt = { at: string; id: string; attemptId?: string; title?: string; day?: string };
export interface Trophy {
	id: string;
	art: TrophyId;
	level: number;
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
const suffix = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX'];
const list = new Intl.ListFormat('en-GB');

// Progress selects the latest correct answer for each technique as of the
// report date. Keep that cutoff, but date awards by the first qualifying work.
function writtenEvidence(overview: ProgressOverview, writing: readonly WrittenResult[]) {
	const latest = new Map<string, WrittenResult>();
	for (const track of overview.tracks) {
		for (const topic of track.skills) {
			for (const { id, written } of topic.techniques) {
				if (written?.verdict === 'correct') latest.set(id, written);
			}
		}
	}
	const techniques = new Map<string, Receipt>();
	const exercises = new Map<string, Receipt>();
	const answers = [...writing, ...latest.values()].filter(a => a.verdict === 'correct' && Number.isFinite(Date.parse(a.at)));
	for (const answer of answers.sort(byTime)) {
		for (const id of answer.ids) {
			const last = latest.get(id);
			if (!last || Date.parse(answer.at) > Date.parse(last.at)) continue;
			if (!techniques.has(id)) techniques.set(id, answer);
			// Paper parts can demonstrate a technique. Only directly assessed
			// standalone exercises count towards the writing collection.
			if (!exercises.has(answer.id) && Object.hasOwn(practiceActions, answer.id) && practiceActions[answer.id].includes(id)) {
				exercises.set(answer.id, answer);
			}
		}
	}
	return { techniques, exercises: [...exercises.values()] };
}

// Find the earliest evidence for each objective, then use the receipt which
// crossed its threshold. One program can demonstrate several techniques.
export function trophyCase(progress: ProgressMap, overview: ProgressOverview, writing: readonly WrittenResult[] = []) {
	const awards: Trophy[] = [];
	function award(art: TrophyId, name: string, description: string, events: Receipt[], target = 1,
		level = 1, completed?: string) {
		// Retain the original links and awards. Older course credit applies to level one only.
		const id = level === 1 ? art : art + '-' + level;
		const prior = overview.achievements.find(a => a.id === id);
		const earned = prior?.earned ?? events.length >= target;
		awards.push({ id, art, level, title: name + suffix[level - 1], earned, target, current: Math.min(target, events.length),
			previous: prior?.previous, receipt: earned && !prior?.previous ? events[target - 1] : undefined,
			description: prior?.previous ? 'Earned on the previous course.' : earned && completed ? completed : description });
	}
	function levels(art: TrophyId, name: string, events: Receipt[], targets: number[], describe: (n: number) => string) {
		targets.forEach((target, index) => award(art, name, describe(target), events, target, index + 1));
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
	const receipt = (item: RoundEvidence) => receipts.get(item.attemptId) ?? item;
	const written = writtenEvidence(overview, writing);
	const practised: Receipt[] = [];
	const tracks = overview.tracks.map(({ number, skills }) => {
		const topics: Receipt[] = [], checks: Receipt[] = [], transfers: Receipt[] = [];
		const independentTopics: Receipt[] = [];
		const checkedProblems = new Map<string, Receipt>();
		for (const topic of skills) {
			const practice: Receipt[] = [], independent: Receipt[] = [];
			for (const technique of topic.techniques) {
				const first = technique.evidence.find(item => item.kind !== 'attempt' && item.kind !== 'step');
				const answer = written.techniques.get(technique.id);
				if (first && (!answer || byTime(first, answer) <= 0)) practice.push(receipt(first));
				else if (answer) practice.push(answer);

				const passes = technique.evidence.filter(item => item.kind === 'check' || item.kind === 'transfer');
				for (const item of passes) checkedProblems.set(item.id, receipt(item));
				if (passes.length) independent.push(receipt(passes[0]));
				const transfer = passes.find(item => item.kind === 'transfer');
				if (transfer) transfers.push(receipt(transfer));
			}
			practised.push(...practice);
			checks.push(...independent);
			if (practice.length) topics.push(practice.sort(byTime)[0]);
			if (independent.length) independentTopics.push(independent.sort(byTime)[0]);
		}
		return { number, total: skills.length, topics: topics.sort(byTime), checks, transfers: transfers.sort(byTime),
			independentTopics: independentTopics.sort(byTime), problems: [...checkedProblems.values()].sort(byTime) };
	});
	const checks = tracks.flatMap(track => track.checks).sort(byTime);
	const bestDay = [...days.values()].sort((a,b) => b.length - a.length)[0] ?? [];
	const firstBonus = [...days.values()].find(day => day.length >= bonusTarget);
	award('first-solve', 'First solve', 'Submit your first correct program.', solves, 1, 1, 'Submitted your first correct program.');
	award('hat-trick', 'Hat trick', 'Solve three different problems in one day.', firstBonus ?? bestDay, bonusTarget);
	award('solo', 'Solo solve', 'Pass a fresh check without help.', checks, 1, 1, 'Passed a quick check without help.');
	levels('transfer', 'New context', tracks.flatMap(track => track.transfers).sort(byTime), [1, 5, 10, 16, 25],
		n => 'Use ' + (n === 1 ? 'a technique' : n + ' techniques') + ' independently on a different kind of problem at least 24 hours later.');
	levels('summit', 'Summit', solves.filter(e => (codingDifficultyRating(e.id)?.score ?? 0) >= 1500), [1, 3, 8, 14, 25, 45],
		n => 'Solve ' + (n === 1 ? 'a problem' : n + ' different problems') + ' rated 1500 or higher.');
	// Cap each question separately. Extra Q1 checks cannot fill a Q3 gap.
	[1, 2, 5, 9, 15].forEach((n, index) => {
		const events = tracks.flatMap(track => track.problems.slice(0, n)).sort(byTime);
		let goal = 'Pass ' + (n === 1 ? 'an independent check' : n + ' independent checks') + ' in each of Q1, Q2 and Q3.';
		if (n > 1 && events.length && events.length < n * tracks.length) {
			const remaining = tracks.filter(t => t.problems.length < n)
				.map(t => (n - t.problems.length) + ' more in Q' + t.number);
			goal += ' You need ' + list.format(remaining) + '.';
		}
		award('trio', 'All-rounder', goal, events, n * tracks.length, index + 1);
	});
	for (const track of tracks) {
		levels(`q${track.number}`, 'Q' + track.number + ' explorer', track.topics, [4, 7, 10],
			n => 'Practise ' + (n === 4 ? 'four' : n) + ' different topics in Q' + track.number + '.');
	}
	levels('full-track', 'Full track', tracks.flatMap(t => t.topics.slice(t.total - 1)).sort(byTime), [1, 2],
		n => 'Practise every topic in ' + (n === 1 ? 'one question.' : 'two questions.'));
	levels('decathlon', 'Decathlon', checks, [10, 20, 35, 50, 75, 100],
		n => 'Demonstrate ' + (n === 10 ? 'ten' : n) + ' techniques in independent checks.');
	award('all-topics', 'Round One', 'Practise every topic across all three questions.',
		tracks.flatMap(track => track.topics).sort(byTime), overview.total);
	levels('atlas', 'Technique atlas', practised.sort(byTime), [3, 15, 25, 40, 60, 90, 120, 160, 200],
		n => 'Practise ' + n + ' different techniques in coding or written problems.');
	levels('quill', 'Golden quill', written.exercises, [1, 4, 10, 20, 40, 70, 100, 150],
		n => 'Get ' + (n === 1 ? 'one written practice problem' : n + ' different written practice problems')
			+ ' right. Each must count towards a technique.');
	for (const { number, independentTopics } of tracks) {
		levels(`solo${number}`, 'Q' + number + ' soloist', independentTopics, [2, 5, 8, 11],
			n => 'Pass independent checks across ' + n + ' different topics in Q' + number + '.');
	}
	for (const { number, transfers } of tracks) {
		levels(`again${number}`, 'Q' + number + ' encore', transfers, [2, 5, 9],
			n => 'Use ' + n + ' Q' + number + ' techniques again without help, each on a different kind of problem at least 24 hours later.');
	}
	return awards;
}
