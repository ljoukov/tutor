import { paperCoverage } from './coverage';
import { paperReference } from './papers';
import type { Lesson } from './topics';

export { courseLessons, courseStages } from './topics';
export type { CourseStage } from './topics';

export interface CourseWrittenExercise {
	id: string;
	skill: string;
	prompt: string;
	answer: string;
	source: string;
	paperPart?: string;
}

export const foundationChecks: Record<string, CourseWrittenExercise[]> = {
	'scan-input': [
		{
			id: 'foundation-run-trace', skill: 'Trace the current and best run',
			prompt: 'Read the letters AABCCC from left to right. After each letter, write the length of the current run and the longest run seen so far.',
			answer: 'The pairs (current, best) are (1,1), (2,2), (1,2), (1,2), (2,2), (3,3). A change of letter resets the current run. It does not reset the best.',
			source: paperReference(2020, 'Q1(a)').url
		},
		{
			id: 'foundation-group-trace', skill: 'Find the last group',
			prompt: 'Collect consecutive equal letters into groups in ABBCDD. Write the length and letter of each group.',
			answer: 'The groups are A, BB, C, DD. The output groups are 1A, 2B, 1C, 2D. The final DD group ends at the end of input, with no following letter to trigger it.',
			source: paperReference(2020, 'Q1(a)').url
		}
	],
	'integer-rules': [
		{
			id: 'foundation-rounding-trace', skill: 'Round at the right step',
			prompt: 'Start at 11. Twice, increase the value by one tenth and round up to the next whole value. What happens if you round only after the second increase?',
			answer: 'The rounded steps are 13 and 15. Without rounding the first step, the final value before rounding is 13.31, which rounds up to 14.',
			source: paperReference(2018, 'Q1(a)').url
		}
	],
	'digits-and-symbols': [
		{
			id: 'foundation-digit-trace', skill: 'Separate a digit’s position from its value',
			prompt: 'Write 10, 11, 12 and 13 without separators. Number the digits from 1. Which original number contains digit 6, and what is that digit?',
			answer: 'The sequence is 10111213. Positions 5 and 6 came from 12, so digit 6 is 2.',
			source: paperReference(2024, 'Q1(a)').url
		}
	],
	'simultaneous-updates': [
		{
			id: 'foundation-pair-trace', skill: 'Read all pairs from the old row',
			prompt: 'Start with 2, 5, 9. Replace the row with the absolute difference of each overlapping pair. Write the next row and then the one after it.',
			answer: 'The old pairs are (2,5) and (5,9), so the new row is 3, 4. Its only pair gives 1. Both first-round differences use the original 5.',
			source: paperReference(2017, 'Q1(a)').url
		}
	]
};

export const writtenBank = paperCoverage.flatMap(({ year, track, parts }) =>
	parts.flatMap(({ part, skill, writtenPractice }) => {
		if (!writtenPractice) return [];
		const { url } = paperReference(year, `Q${track}`);
		return [{ id: `${year}-q${track}${part}`, skill, source: url, paperPart: `${year} Q${track}(${part})`, ...writtenPractice }];
	})
);

export function writtenForLesson(lesson: Lesson) {
	return foundationChecks[lesson.id] ?? writtenBank.filter((exercise) => lesson.written.test(exercise.skill));
}
