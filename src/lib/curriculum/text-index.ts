import { foundationChecks, writtenBank, type CourseWrittenExercise } from './course.server';
import { writtenDifficulty, type Difficulty } from './difficulty';
import { writtenActions } from './round-one/written-practice.js';
import type { Track } from './types';
import { originalFollowups } from './text-context/original.server';
import { writtenPaperYear } from '../tutor/written-location';

export interface TextIndexRow {
	id: string;
	title: string;
	prompt: string;
	detail?: string;
	difficulty?: Difficulty;
	track?: Track;
	skillIds: string[];
	techniqueIds: string[];
}

// Warm-ups remain discoverable without implying practice of the full technique.
const warmups: Record<string, string> = {
	'foundation-run-trace': '1.02',
	'2019-q2c': '2.04',
	'2022-q3b': '3.06'
};

function methods(id: string) {
	const techniqueIds = writtenActions(id);
	const skillIds = [...new Set(techniqueIds.map(key => key.slice(0, -1)))];
	if (warmups[id]) skillIds.push(warmups[id]);
	return { techniqueIds, skillIds, track: skillIds.length ? Number(skillIds[0][0]) as Track : undefined };
}

function indexRow(exercise: CourseWrittenExercise): TextIndexRow {
	return {
		id: exercise.id, title: exercise.skill.replace(/\.$/, ''), prompt: exercise.prompt,
		detail: exercise.paperPart, difficulty: writtenDifficulty(exercise.id),
		...methods(exercise.id)
	};
}

const originals = originalFollowups.map(({ id, title, prompt }) => ({
	id, title, prompt, difficulty: writtenDifficulty(id), ...methods(id)
}));
const allText: TextIndexRow[] = [
	...Object.values(foundationChecks).flat().map(indexRow),
	...originals,
	...writtenBank.map(indexRow)
];

export function topicText(topic: string) {
	return allText.filter(row => row.skillIds.includes(topic));
}

export function curriculumText(topic: string | null, status: { activePaper: { year:number } | null; paperStatusUnavailable:boolean }) {
	const textRows = allText.filter(({ id }) => {
		const year = writtenPaperYear(id);
		return !year || (!status.paperStatusUnavailable && status.activePaper?.year !== year);
	});
	return { textRows, lessonText: topic ? textRows.filter(row => row.skillIds.includes(topic)) : [] };
}
