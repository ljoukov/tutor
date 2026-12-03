import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const coreQuestions: PracticeQuestion[] = [
	{
		id: 'longest-run',
		unitId: 'strings-digits',
		title: 'Longest run',
		prompt: `Read a line of 1 to 100,000 uppercase letters. A run is a group of consecutive copies of a single letter. Print the length of the longest run.`,
		marks: 4,
		skill: 'Track runs and input boundaries',
		difficulty: 'Core',
		hints: ['Try counting as you read AABCCC from left to right. When does your current count reset?', 'Keep two counts: the length of the current run and the best seen so far.'],
		rubric: ['Read one nonempty line and print one integer', 'Reset the current count when the letter changes', 'Handle a single-letter or all-equal input', 'Include a longest run that ends at the final letter'],
		sourceRefs: [paperReference(2020, 'Q1(a)'), { label: 'CSES · Repetitions', url: 'https://cses.fi/problemset/task/1069/' }],
		examples: [{ input: 'AABCCC', output: '3' }, { input: 'ABABA', output: '1' }],
		tests: [
			{ input: 'Z', output: '1' }, { input: 'AAAAAA', output: '6' }, { input: 'ABCCDDDEEEE', output: '4' },
			{ input: 'XXYZZ', output: '2' }, { input: 'BBA', output: '2' },
			{ input: 'B'.repeat(80_000) + 'A'.repeat(20_000), output: '80000' }
		]
	},
	{
		id: 'adjacent-colours',
		unitId: 'strings-digits',
		title: 'Adjacent colours',
		prompt: `Read one row containing 1 to 300 uppercase colour letters: R, G and B. Build a new row from every overlapping adjacent pair in the old row. A pair of the same colour gives that colour. A pair of different colours gives the third colour. Replace the entire old row only after constructing the new one. Repeat until one colour remains and print its letter.`,
		marks: 4,
		skill: 'Apply a simultaneous adjacent-pair update',
		difficulty: 'Core',
		hints: ['Trace only the first new row for RGB. How many pairs do you read from a row of length three?', 'Build each new row from the previous row, then replace it. What should happen when the input has only one character?'],
		rubric: ['Handle a row that already has one letter', 'Preserve the colour of an equal pair', 'For a mixed pair, select the missing colour', 'Use overlapping pairs from the old row and reduce until one remains'],
		sourceRefs: [paperReference(2017, 'Q1(a)')],
		examples: [{ input: 'RGB', output: 'G', explanation: 'RG makes B and GB makes R. The resulting BR makes G.' }, { input: 'RR', output: 'R' }],
		tests: [{ input: 'G', output: 'G' }, { input: 'RBBB', output: 'G' }, { input: 'RGRGBBR', output: 'B' }, { input: 'RRRRRR', output: 'R' }]
	},
	{
		id: 'sequence-digit',
		unitId: 'strings-digits',
		title: 'Sequence digit',
		prompt: `Read two positive integers n and i, each at most 10^15. Imagine writing n, n + 1, n + 2 and so on without spaces. Print the digit at position i in the resulting stream; the first position is 1. The input can be too large to construct the stream.`,
		marks: 4,
		skill: 'Find a one-based position in digit-width blocks',
		difficulty: 'Stretch',
		hints: ['How many characters come from writing all remaining two-digit numbers if you start at 98?', 'Once you locate a block with constant digit width, use a zero-based index within that block. What do the quotient and remainder represent?'],
		rubric: ['Read the starting number and a one-based position', 'Handle positions on both sides of a change in digit width', 'Compute a number and digit offset within a width block', 'Handle large positions without constructing the full sequence'],
		sourceRefs: [paperReference(2024, 'Q1(a)')],
		examples: [{ input: '98 6', output: '0', explanation: 'The stream starts 9899100, where the sixth digit is the first zero of 100.' }, { input: '1 11', output: '0' }],
		tests: [
			{ input: '1 1', output: '1' }, { input: '9 2', output: '1' }, { input: '999 10', output: '0' },
			{ input: '1 192', output: '0' }, { input: '1 1000000000000000', output: '2' },
			{ input: '1000000000000000 1000000000000000', output: '9' }
		]
	},
	{
		id: 'repayment-rounding',
		unitId: 'integer-arithmetic',
		title: 'Repayment rounding',
		prompt: `Read three integers on one line: the starting balance in cents (0 to 10,000), a monthly interest percentage (0 to 20), and the fixed monthly payment in cents (1 to 20,000). At the start of each month add the interest, rounding the interest up to the next whole cent when needed. Then pay that amount or the remaining balance if it is smaller. The payment exceeds the first month's interest whenever the starting balance is positive. Print the total paid in cents until the balance reaches zero.`,
		marks: 4,
		skill: 'Round an integer percentage and cap the final payment',
		difficulty: 'Core',
		hints: ['With a balance of 1 cent and interest of 1%, what is added before paying?', 'For a nonnegative integer numerator x, what could you add before dividing by 100 so the result rounds upward only when needed?'],
		rubric: ['Handle a zero starting balance', 'Use exact arithmetic to round interest upward', 'Compute interest before paying and count each payment', 'Pay only the balance in the final month'],
		sourceRefs: [paperReference(2018, 'Q1(a)')],
		examples: [{ input: '250 10 100', output: '304' }, { input: '120 0 100', output: '120' }],
		tests: [{ input: '0 20 100', output: '0' }, { input: '1 1 100', output: '2' }, { input: '501 5 200', output: '552' }, { input: '1000 3 200', output: '1102' }]
	},
	{
		id: 'letter-recurrence',
		unitId: 'integer-arithmetic',
		title: 'Letter recurrence',
		prompt: `Each uppercase letter represents a value from A = 0 to Z = 25. To encode a message, add each original letter's value to the preceding original letter's value and wrap the sum into 0 to 25. Use 0 as the value before the first letter. Read an encoded string of 1 to 1,000 uppercase letters and print the original string.`,
		marks: 4,
		skill: 'Invert a modular recurrence',
		difficulty: 'Core',
		hints: ['The second code letter represents the sum of the first two original letters. What do you already know after decoding the first one?', 'If subtraction gives a negative value, bring it back into 0 to 25 before turning it into a letter.'],
		rubric: ['Map letters consistently between A = 0 and Z = 25', 'Decode the first letter with an initial previous value of zero', 'Undo the addition and wrap negative differences', 'Carry forward the previous decoded letter'],
		sourceRefs: [paperReference(2022, 'Q1(a)')],
		examples: [{ input: 'BDH', output: 'BCF' }, { input: 'BA', output: 'BZ' }],
		tests: [{ input: 'A', output: 'A' }, { input: 'ZZZ', output: 'ZAZ' }, { input: 'BCFJ', output: 'BBEF' }, { input: 'QAAA', output: 'QKQK' }]
	},
	{
		id: 'fibonacci-sum',
		unitId: 'integer-arithmetic',
		title: 'Fibonacci sum',
		prompt: `Read a positive integer up to 10^15. Starting with the pair 1, 2, make a sequence by adding the previous two terms. Take the largest term that fits into your remaining total and subtract it. Continue until nothing remains. Print the chosen terms in the order you selected them, separated by spaces.`,
		marks: 4,
		skill: 'Generate a sequence and take the largest fitting term',
		difficulty: 'Core',
		hints: ['Write down the sequence up to 13. Which term first fits into 7?', 'After choosing a term, compare the next candidates with the remainder instead of the initial input.'],
		rubric: ['Start the sequence with one 1 followed by 2', 'Generate enough terms to cover the whole input range', 'Choose terms from largest to smallest against the remaining total', 'Print all selected terms and stop at a remainder of zero'],
		sourceRefs: [paperReference(2023, 'Q1(a)')],
		examples: [{ input: '100', output: '89 8 3' }, { input: '7', output: '5 2' }],
		tests: [{ input: '1', output: '1' }, { input: '34', output: '34' }, { input: '35', output: '34 1' }, { input: '1000000000000000', output: '806515533049393 190392490709135 2504730781961 365435296162 139583862445 53316291173 20365011074 7778742049 701408733 63245986 1346269 196418 46368 10946 1597 233 55 3' }]
	},
	{
		id: 'look-and-say',
		unitId: 'strings-digits',
		title: 'Look and say',
		prompt: `Read a number of rounds from 0 to 8 and a nonempty string of at most 30 uppercase letters or digits. In one round, split the current string into consecutive groups of the same character. Replace every group with the number of copies in decimal followed by that character. Join the replacements with no separators. Print the string after all rounds.`,
		marks: 4,
		skill: 'Group runs, rewrite and repeat',
		difficulty: 'Core',
		hints: ['When a run ends, output its count and character. What signals the end of the last run?', 'After one round, use the whole newly produced string as input to the next round. Counts can themselves contain several digits.'],
		rubric: ['Print the original string when there are zero rounds', 'Count consecutive equal characters and include the final group', 'Allow multi-digit run counts', 'Apply each round to the string produced by the previous round'],
		sourceRefs: [paperReference(2020, 'Q1(a)')],
		examples: [{ input: '1 XYYZZZ', output: '1X2Y3Z' }, { input: '2 1112', output: '132112' }],
		tests: [{ input: '0 QW', output: 'QW' }, { input: '1 AAAAAAAAAAAA', output: '12A' }, { input: '3 1', output: '1211' }, { input: '2 AAAA', output: '141A' }]
	},
	{
		id: 'fraction-walk',
		unitId: 'integer-arithmetic',
		title: 'Fraction walk',
		prompt: `Read a string of 1 to 200 letters, all L or R. Begin with lower bound 0/1 and upper bound 1/0. The current fraction has numerator equal to the sum of the bounds' numerators and denominator equal to the sum of their denominators. For L, replace the upper bound with the current fraction. For R, replace the lower bound with the current fraction. After all moves, print the new current value in numerator/denominator form, with no spaces.`,
		marks: 4,
		skill: 'Maintain two fraction bounds with integer arithmetic',
		difficulty: 'Core',
		hints: ['Before the first move, the middle value is 1/1. After L, which bound becomes 1/1?', 'Store a bound as a pair of integers. The starting upper bound 1/0 only participates in addition of the two numerators and of the two denominators.'],
		rubric: ['Use the prescribed starting bounds and compute their middle value', 'Update the upper bound on L and the lower bound on R', 'Use exact integers for every move', 'Print the middle of the final bounds as a fraction with no spaces'],
		sourceRefs: [paperReference(2016, 'Q1(a)')],
		examples: [{ input: 'LRLR', output: '5/8' }, { input: 'RR', output: '3/1' }],
		tests: [{ input: 'L', output: '1/2' }, { input: 'LLLLL', output: '1/6' }, { input: 'RLLR', output: '7/5' }, { input: 'RLRLRLRLRL', output: '144/89' }]
	}
];
