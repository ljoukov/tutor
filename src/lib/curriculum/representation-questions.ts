import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const representationQuestions: PracticeQuestion[] = [
	{
		id: 'next-mirror',
		unitId: 'strings-digits',
		title: 'Next mirror number',
		prompt: 'A mirror number reads the same in both directions when written in decimal. Find the smallest mirror number strictly greater than the given number.',
		input: 'One line with a positive decimal integer, without leading zeroes.',
		output: 'Print the next mirror number in decimal, without leading zeroes.',
		constraints: 'The input integer has at most 300 digits.',
		marks: 4,
		skill: 'Mirror a digit prefix and carry across its centre',
		difficulty: 'Stretch',
		hints: ['Try keeping the left half and mirroring it first. For 2510, what number would that produce?', 'When the mirrored number is too small or equal, increment the part you kept before mirroring again. What if that part gains another digit?'],
		rubric: ['Mirror the left half for even and odd digit counts', 'Require the result to be strictly greater', 'Carry through consecutive nines in the relevant prefix', 'Produce a longer palindrome when every digit is nine'],
		sourceRefs: [paperReference(2019, 'Q1(a)')],
		examples: [{
			input: '2510', output: '2552',
			explanation: 'A four-digit mirror number beginning with `25` must end in `52`. A smaller prefix gives a number below `2510`, so `2552` is the first mirror number above it.'
		}, { input: '18991', output: '19091' }],
		tests: [
			{ input: '6', output: '7' },
			{ input: '202', output: '212' },
			{ input: '12000', output: '12021' },
			{ input: '299997', output: '300003' },
			{ input: '9'.repeat(100), output: `1${'0'.repeat(99)}1` }
		]
	},
	{
		id: 'nested-lookup',
		unitId: 'parsing',
		title: 'Nested list lookup',
		prompt: 'A group contains one or more comma-separated items inside square brackets. An item can be an uppercase letter or another group. A group, including the outermost one, may end in `*k`, which repeats its whole contents `k` times. A group with no repeat suffix contributes its contents once. Find the letter at position `i` after all groups and repeats are expanded. Positions start at 1.',
		input: '- Line 1 contains a valid group with no spaces.\n- Line 2 contains the integer `i`, the requested position in the expanded sequence.',
		output: 'Print the letter at position `i`, or print `OUT` if the sequence has fewer than `i` letters.',
		constraints: '- Each repeat count `k` is between 1 and 10⁹, inclusive.\n- Brackets are nested at most 50 levels deep.\n- `i` is between 1 and 10¹⁸, inclusive.',
		marks: 5,
		skill: 'Parse nested groups and use their lengths to find an index',
		difficulty: 'Stretch',
		hints: ['Compute the flattened length of a group before trying to find any letters in it. What is the length of [A,[B,C]*3]?', 'Use the lengths to skip complete items. Once inside a repetition, reduce the index to a position in one copy of its contents.'],
		rubric: ['Distinguish letters, commas and matching group delimiters', 'Compute the length of a nested group without expanding it', 'Handle positive multi-digit repeat counts', 'Skip whole items and reduce the position inside repeated groups', 'Keep one-based indexing and return OUT when the input asks beyond the end'],
		sourceRefs: [paperReference(2024, 'Q2(a)')],
		examples: [{
			input: '[A,[B,C]*3,D]\n6', output: 'B',
			explanation: 'The three copies of `BC` occur between `A` and `D`. The full sequence is `ABCBCBCD` and its sixth letter is `B`.'
		}, { input: '[A,B]*2\n5', output: 'OUT' }],
		tests: [
			{ input: '[Z]\n1', output: 'Z' },
			{ input: '[A,[B,C]*12,D]\n25', output: 'C' },
			{ input: '[A,[B,[C,D]]*2,E]\n7', output: 'D' },
			{ input: '[[A,B]*1000000000]*1000000000\n999999999999999999', output: 'A' },
			{ input: '[A,[B,C],D]\n5', output: 'OUT' }
		]
	}
];
