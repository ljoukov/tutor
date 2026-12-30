import { findQuestion, questions } from '#lib/curriculum/index.js';
import { techniqueProgress } from '#lib/curriculum/techniques/index.js';
import { bioTracks } from '#lib/curriculum/units.js';
import type { ProgressMap } from './model.js';
import { summarizeSkills, type SkillSummary } from './skill-progress.js';

export type AchievementId = 'first-solve' | 'solo' | 'transfer' | 'full-track' | 'all-topics';
export interface ProgressAchievement {
	id: AchievementId;
	earned: boolean;
}

function countStages(skills: SkillSummary[]) {
	return {
		covered: skills.filter(({ stage }) => stage !== 'unstarted').length,
		solo: skills.filter(({ stage }) => stage === 'solo' || stage === 'transfer').length,
		transfer: skills.filter(({ stage }) => stage === 'transfer').length
	};
}

export function progressOverview(progress: ProgressMap, now: Date) {
	const skills = summarizeSkills(progress, now);
	const tracks = bioTracks.map(({ number, title }) => {
		const topics = skills.filter(({ track }) => track === number);
		return { number, title, skills: topics, ...countStages(topics), practice: techniqueProgress(progress, number) };
	});
	const { covered, solo, transfer } = countStages(skills);
	const total = skills.length;
	const solved = questions.filter(({ id }) => progress[id]?.solved).length;
	const achievements: ProgressAchievement[] = [
		{ id: 'first-solve', earned: solved > 0 },
		{ id: 'solo', earned: solo > 0 },
		{ id: 'transfer', earned: transfer > 0 },
		{ id: 'full-track', earned: tracks.some((track) => track.covered === track.skills.length) },
		{ id: 'all-topics', earned: covered === total }
	];
	const rated = Object.entries(progress).flatMap(([id, record]) => record.bestQuality && record.solved
		? [{ id, title: findQuestion(id)?.title ?? id, gems: record.bestQuality.gems }] : [])
		.sort((a, b) => a.title.localeCompare(b.title));
	const quality = { gems: rated.reduce((sum, entry) => sum + entry.gems, 0), rated };
	return { tracks, covered, total, solo, transfer, solved, achievements, quality };
}

export type ProgressOverview = ReturnType<typeof progressOverview>;
