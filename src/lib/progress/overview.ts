import { findQuestion, questions } from '#lib/curriculum/index.js';
import { roundProgress, type TopicProgress } from './round-one.js';
import { bioTracks } from '#lib/curriculum/units.js';
import type { WrittenResult } from './text-completion.js';
import type { ProgressMap } from './model.js';
import { summarizeSkills } from './skill-progress.js';

export type AchievementId = 'first-solve' | 'solo' | 'transfer' | 'full-track' | 'all-topics';
export interface ProgressAchievement {
	id: AchievementId;
	earned: boolean;
	previous?: boolean;
}

function countStages(skills: TopicProgress[]) {
	return {
		covered: skills.filter(topic => topic.practised > 0).length,
		solo: skills.filter(topic => topic.solo > 0).length,
		transfer: skills.filter(topic => topic.transfer > 0).length
	};
}

// Awards used to be computed, never persisted. Keep those earned on the old course
// without using its broad groups as evidence for any Round One technique.
function priorAwards(progress: ProgressMap, now: Date) {
	const prior = Object.fromEntries(Object.entries(progress).flatMap(([id, record]) => {
		const first = record.firstSolved ?? record.best;
		if (!record.solved || first.curriculum) return [];
		const old = (a?: typeof first) => a?.curriculum ? undefined : a;
		return [[id, { ...record, best: old(record.best) ?? first, latest: old(record.latest) ?? first,
			firstIndependent: old(record.firstIndependent), lastIndependent: old(record.lastIndependent) }]];
	}));
	const skills = summarizeSkills(prior, now, true);
	return {
		solo: skills.some(item => item.stage === 'solo' || item.stage === 'transfer'),
		transfer: skills.some(item => item.stage === 'transfer'),
		full: bioTracks.some(track => skills.every(item => item.track !== track.number || item.stage !== 'unstarted')),
		all: skills.every(item => item.stage !== 'unstarted')
	};
}

export function progressOverview(progress: ProgressMap, now: Date, opened: readonly number[] = [], writing: readonly WrittenResult[] = []) {
	const { topics } = roundProgress(progress, now, opened, writing);
	const tracks = bioTracks.map(({ number, title }) => {
		const skills = topics.filter(topic => topic.track === number);
		return { number, title, skills, ...countStages(skills) };
	});
	const { covered, solo, transfer } = countStages(topics);
	const total = topics.length;
	const previous = priorAwards(progress, now);
	const techniques = topics.reduce((sum, topic) => ({
		practised: sum.practised + topic.practised, solo: sum.solo + topic.solo, transfer: sum.transfer + topic.transfer
	}), { practised: 0, solo: 0, transfer: 0 });
	const direct = new Set(topics.flatMap(topic => topic.techniques.flatMap(technique =>
		technique.evidence.filter(item => item.kind !== 'step' && item.kind !== 'attempt').map(item => item.id))));
	const steps = new Set(topics.flatMap(topic => topic.techniques.flatMap(technique =>
		technique.evidence.filter(item => item.kind === 'step' && !direct.has(item.id)).map(item => item.id)))).size;
	const solved = questions.filter(({ id }) => progress[id]?.solved).length;
	function award(id: AchievementId, earned: boolean, carried: boolean): ProgressAchievement {
		return { id, earned: earned || carried, ...(!earned && carried && { previous: true }) };
	}
	const achievements: ProgressAchievement[] = [
		{ id: 'first-solve', earned: solved > 0 },
		award('solo', solo > 0, previous.solo),
		award('transfer', transfer > 0, previous.transfer),
		award('full-track', tracks.some(track => track.covered === track.skills.length), previous.full),
		award('all-topics', covered === total, previous.all)
	];
	const rated = Object.entries(progress).flatMap(([id, record]) => record.bestQuality && record.solved
		? [{ id, title: findQuestion(id)?.title ?? id, gems: record.bestQuality.gems }] : [])
		.sort((a, b) => a.title.localeCompare(b.title));
	const quality = { gems: rated.reduce((sum, entry) => sum + entry.gems, 0), rated };
	return { tracks, techniques, covered, total, solo, transfer, solved, steps, achievements, quality };
}

export type ProgressOverview = ReturnType<typeof progressOverview>;
