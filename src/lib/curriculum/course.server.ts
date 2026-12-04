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
			prompt: 'Read `AABCCC` one letter at a time, from left to right. A run is a sequence of consecutive copies of the same letter. The current run ends at the letter you have just read.\n\nAfter each of the six letters, give a pair: the current run length and the longest run length seen so far.',
			answer: 'The pairs (current, best) are (1,1), (2,2), (1,2), (1,2), (2,2), (3,3). A change of letter resets the current run. It does not reset the best.',
			source: paperReference(2020, 'Q1(a)').url
		},
		{
			id: 'foundation-group-trace', skill: 'Find the last group',
			prompt: 'Split `ABBCDD` into groups of consecutive equal letters. Keep each group as long as possible, so two neighbouring groups always have different letters.\n\nList the groups from left to right, writing the length before the letter. For example, a group of three `X`s is written `3X`.',
			answer: 'The groups are A, BB, C, DD. The output groups are 1A, 2B, 1C, 2D. The final DD group ends at the end of input, with no following letter to trigger it.',
			source: paperReference(2020, 'Q1(a)').url
		}
	],
	'integer-rules': [
		{
			id: 'foundation-rounding-trace', skill: 'Round at the right step',
			prompt: 'Start with 11. To make an increase, add one tenth of the **current value**. Rounding up means taking the smallest whole number at least as large as the result.\n\n1. Increase and round up, then increase and round up again. Give the rounded value after each increase.\n2. Start over at 11 and make two increases, this time rounding up only at the end. Give the final rounded value.',
			answer: 'The rounded steps are 13 and 15. Without rounding the first step, the final value before rounding is 13.31, which rounds up to 14.',
			source: paperReference(2018, 'Q1(a)').url
		}
	],
	'digits-and-symbols': [
		{
			id: 'foundation-digit-trace', skill: 'Separate a digit’s position from its value',
			prompt: 'Write the decimal numbers `10`, `11`, `12` and `13` in order, without spaces. Starting at the left, number the digits from 1.\n\nWhat digit appears at position 6, and which of the four numbers did it come from?',
			answer: 'The sequence is 10111213. Positions 5 and 6 came from 12, so digit 6 is 2.',
			source: paperReference(2024, 'Q1(a)').url
		}
	],
	'simultaneous-updates': [
		{
			id: 'foundation-pair-trace', skill: 'Read all pairs from the old row',
			prompt: 'Start with the row `2 5 9`. To build the next row, read neighbouring pairs from left to right. For each pair write the larger value minus the smaller one. Use the old row for every pair, so a number in the middle is used twice.\n\nWrite the next row, then apply the same rule to that row and write the result.',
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
