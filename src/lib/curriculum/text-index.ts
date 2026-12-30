import { foundationChecks, writtenBank, type CourseWrittenExercise } from './course.server';
import { writtenDifficulty, type Difficulty } from './difficulty';
import { findQuestion, questionTrack } from './index';
import { reasoningIds } from './round-one/reasoning.js';
import { roundTopics } from './round-one/index';
import { practiceTopicsForQuestion } from './topic-practice';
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
}

const foundations: Record<string, string> = {
	'foundation-run-trace': '1.02',
	'foundation-group-trace': '1.02',
	'foundation-rounding-trace': '1.04',
	'foundation-digit-trace': '1.03',
	'foundation-pair-trace': '1.07'
};

// Use the precise part. A follow-up can require a different technique from the program.
function indexRow(exercise: CourseWrittenExercise): TextIndexRow {
	const source = /^(\d{4})-q([123])([b-f])$/.exec(exercise.id);
	const key = source ? source[2] + '-' + source[1] + source[3] : '';
	const skillIds = source
		? roundTopics.filter(topic => topic.techniques.some(item => item.parts.includes(key))).map(topic => topic.id)
		: [foundations[exercise.id]];
	return {
		id: exercise.id, title: exercise.skill.replace(/\.$/, ''), prompt: exercise.prompt,
		detail: exercise.paperPart, difficulty: writtenDifficulty(exercise.id),
		track: source ? Number(source[2]) as Track : 1, skillIds
	};
}

const originals = originalFollowups.map(({ id, title, prompt, questionIds }) => {
	const question = findQuestion(questionIds[0]);
	const skillIds = reasoningIds[id] ? [reasoningIds[id].slice(0, -1)] : [...new Set(questionIds.flatMap(practiceTopicsForQuestion).map(topic => topic.id))];
	return { id, title, prompt, difficulty: writtenDifficulty(id), track: question && questionTrack(question), skillIds };
});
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
