import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const representationQuestions: PracticeQuestion[] = [
	{
		id: 'next-mirror',
		unitId: 'strings-digits',
		title: 'Next mirror number',
		prompt: `Read a positive decimal integer without leading zeros, at most 300 digits long. Print the smallest integer strictly larger than it whose decimal digits read the same from left to right and right to left.`,
		marks: 4,
		skill: 'Mirror a digit prefix and carry across its centre',
		difficulty: 'Stretch',
		hints: ['Try keeping the left half and mirroring it first. For 2510, what number would that produce?', 'When the mirrored number is too small or equal, increment the part you kept before mirroring again. What if that part gains another digit?'],
		rubric: ['Mirror the left half for even and odd digit counts', 'Require the result to be strictly greater', 'Carry through consecutive nines in the relevant prefix', 'Produce a longer palindrome when every digit is nine'],
		sourceRefs: [paperReference(2019, 'Q1(a)')],
		examples: [{ input: '2510', output: '2552' }, { input: '18991', output: '19091' }],
		starterCode: `digits = input().strip()\n\n# Print the next larger mirror number.\n`,
		tests: [
			{ input: '6', output: '7' },
			{ input: '202', output: '212' },
			{ input: '299997', output: '300003' },
			{ input: '9'.repeat(100), output: `1${'0'.repeat(99)}1` }
		]
	},
	{
		id: 'nested-lookup',
		unitId: 'parsing',
		title: 'Nested list lookup',
		prompt: `The first input line gives a group of one or more items, enclosed in square brackets and separated by commas, without spaces. Each item is either a single uppercase letter or a group, and a group may be followed by *k to repeat its whole contents k times. Here k is a positive integer up to 10^9. Nested brackets can be up to 50 levels deep.\n\nThe second line gives an integer i from 1 to 10^18. Print the letter at position i in the flattened sequence, counting from one, or OUT if the position is beyond its end. The flattened sequence might be far too long to build.`,
		marks: 5,
		skill: 'Parse nested groups and use their lengths to find an index',
		difficulty: 'Stretch',
		hints: ['Compute the flattened length of a group before trying to find any letters in it. What is the length of [A,[B,C]*3]?', 'Use the lengths to skip complete items. Once inside a repetition, reduce the index to a position in one copy of its contents.'],
		rubric: ['Distinguish letters, commas and matching group delimiters', 'Compute the length of a nested group without expanding it', 'Handle positive multi-digit repeat counts', 'Skip whole items and reduce the position inside repeated groups', 'Keep one-based indexing and return OUT when the input asks beyond the end'],
		sourceRefs: [paperReference(2024, 'Q2(a)')],
		examples: [{ input: '[A,[B,C]*3,D]\n6', output: 'B', explanation: 'The flattened sequence is ABCBCBCD.' }, { input: '[A,B]*2\n5', output: 'OUT' }],
		starterCode: `expression = input().strip()\nposition = int(input())\n\n# Parse the expression and print the letter, or OUT.\n`,
		tests: [
			{ input: '[Z]\n1', output: 'Z' },
			{ input: '[A,[B,C]*12,D]\n25', output: 'C' },
			{ input: '[A,[B,[C,D]]*2,E]\n7', output: 'D' },
			{ input: '[[A,B]*1000000000]*1000000000\n999999999999999999', output: 'A' },
			{ input: '[A,[B,C],D]\n5', output: 'OUT' }
		]
	}
];
