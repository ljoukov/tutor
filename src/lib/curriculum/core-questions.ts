import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const coreQuestions: PracticeQuestion[] = [
	{
		id: 'longest-run',
		unitId: 'strings-digits',
		title: 'Longest run',
		prompt: 'A run is a consecutive block of copies of the same letter. Find the length of the longest run in the given string.',
		input: 'One line with a string of uppercase English letters.',
		output: 'Print the maximum run length as a single integer.',
		constraints: 'The string contains 1 to 100,000 letters.',
		marks: 4,
		skill: 'Track runs and input boundaries',
		difficulty: 'Core',
		hints: ['Try counting as you read AABCCC from left to right. When does your current count reset?', 'Keep two counts: the length of the current run and the best seen so far.'],
		rubric: ['Read one nonempty line and print one integer', 'Reset the current count when the letter changes', 'Handle a single-letter or all-equal input', 'Include a longest run that ends at the final letter'],
		sourceRefs: [paperReference(2020, 'Q1(a)'), { label: 'CSES · Repetitions', url: 'https://cses.fi/problemset/task/1069/' }],
		examples: [{ input: 'AABCCC', output: '3', explanation: 'The runs are `AA`, `B` and `CCC`, with lengths 2, 1 and 3. The longest has length 3.' }, { input: 'ABABA', output: '1' }],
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
		prompt: 'Start with a row of red, green and blue tiles. In one round, use each overlapping adjacent pair in the old row, from left to right, to create the next row.\n\n- Two tiles of the same colour produce a tile of that colour.\n- Two tiles of different colours produce a tile of the third colour.\n\nRepeat until one tile remains.',
		input: 'One line with a string of colour letters: `R` for red, `G` for green and `B` for blue.',
		output: 'Print the single letter of the remaining tile.',
		constraints: 'The row contains 1 to 300 tiles.',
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
		prompt: 'Write the consecutive integers starting at `n` in decimal, with no separating spaces: `n`, then `n + 1`, then `n + 2`, and so on. Find the digit at position `i` in the resulting stream. The leftmost digit is at position 1.',
		input: 'One line with two space-separated integers `n` and `i`, the first integer in the stream and the requested digit position.',
		output: 'Print the single digit at position `i`.',
		constraints: '`n` and `i` are each between 1 and 10¹⁵, inclusive.',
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
		prompt: 'A debt accrues interest once per month until its balance reaches zero. For each month:\n\n1. Calculate the interest as the given percentage of the current balance. Round the interest up to a whole cent and add it to the balance.\n2. Pay the fixed monthly payment, or the entire balance including interest if that balance is less.\n\nFind the total amount paid.',
		input: 'One line with three space-separated integers `b`, `r` and `p`: the starting balance in cents, the monthly interest rate as a percentage and the fixed payment in cents.',
		output: 'Print the total paid in cents as a single integer.',
		constraints: '- `0 ≤ b ≤ 10,000`, `0 ≤ r ≤ 20`, `1 ≤ p ≤ 20,000`.\n- For a positive starting balance, the fixed payment is greater than the first month’s rounded interest.',
		marks: 4,
		skill: 'Round an integer percentage and cap the final payment',
		difficulty: 'Core',
		hints: ['With a balance of 1 cent and interest of 1%, what is added before paying?', 'For a nonnegative integer numerator x, what could you add before dividing by 100 so the result rounds upward only when needed?'],
		rubric: ['Handle a zero starting balance', 'Use exact arithmetic to round interest upward', 'Compute interest before paying and count each payment', 'Pay only the balance in the final month'],
		sourceRefs: [paperReference(2018, 'Q1(a)')],
		examples: [{
			input: '250 10 100', output: '304',
			explanation: 'The first three months add 25, 18 and 10 cents of interest. A 100-cent payment in each month leaves balances of 175, 93 and 3 cents. The final month adds one cent, so the last payment is 4 cents and the total is 304.'
		}, { input: '120 0 100', output: '120' }],
		tests: [{ input: '0 20 100', output: '0' }, { input: '1 1 100', output: '2' }, { input: '501 5 200', output: '552' }, { input: '1000 3 200', output: '1102' }]
	},
	{
		id: 'letter-recurrence',
		unitId: 'integer-arithmetic',
		title: 'Letter recurrence',
		prompt: 'Assign letters their alphabet positions starting at `A = 0` and ending at `Z = 25`. To encode a letter, add its original value to the value of the preceding original letter and take the remainder after division by 26. Use a preceding value of 0 for the first letter. Recover the original message from the encoded one.',
		input: 'One line with the encoded message, a string of uppercase English letters.',
		output: 'Print the original message as a single line of uppercase English letters.',
		constraints: 'The message contains 1 to 1,000 letters.',
		marks: 4,
		skill: 'Invert a modular recurrence',
		difficulty: 'Core',
		hints: ['The second code letter represents the sum of the first two original letters. What do you already know after decoding the first one?', 'If subtraction gives a negative value, bring it back into 0 to 25 before turning it into a letter.'],
		rubric: ['Map letters consistently between A = 0 and Z = 25', 'Decode the first letter with an initial previous value of zero', 'Undo the addition and wrap negative differences', 'Carry forward the previous decoded letter'],
		sourceRefs: [paperReference(2022, 'Q1(a)')],
		examples: [{
			input: 'BDH', output: 'BCF',
			explanation: '`B`, `C` and `F` have values 1, 2 and 5. Encoding them gives 1 + 0 = 1, 2 + 1 = 3 and 5 + 2 = 7, which are `B`, `D` and `H`.'
		}, { input: 'BA', output: 'BZ' }],
		tests: [
			{ input: 'A', output: 'A' }, { input: 'ZZZ', output: 'ZAZ' }, { input: 'BCFJ', output: 'BBEF' },
			{ input: 'QAAA', output: 'QKQK' }, { input: 'BAZ', output: 'BZA' }
		]
	},
	{
		id: 'fibonacci-sum',
		unitId: 'integer-arithmetic',
		title: 'Fibonacci sum',
		prompt: 'The sequence begins `1, 2, 3, 5, 8, …`. Every term after the first two is the sum of the two preceding terms. Starting from `n`, repeatedly choose the largest term no greater than the amount remaining and subtract it. Stop when the remainder is zero.',
		input: 'One line with the positive integer `n`.',
		output: 'Print the chosen terms on one line in the order they were chosen, separated by spaces.',
		constraints: '`n` is at most 10¹⁵.',
		marks: 4,
		skill: 'Generate a sequence and take the largest fitting term',
		difficulty: 'Core',
		hints: ['Write down the sequence up to 13. Which term first fits into 7?', 'After choosing a term, compare the next candidates with the remainder instead of the initial input.'],
		rubric: ['Start the sequence with one 1 followed by 2', 'Generate enough terms to cover the whole input range', 'Choose terms from largest to smallest against the remaining total', 'Print all selected terms and stop at a remainder of zero'],
		sourceRefs: [paperReference(2023, 'Q1(a)')],
		examples: [{
			input: '100', output: '89 8 3',
			explanation: 'The largest term that fits into 100 is 89, leaving 11. The largest that fits into 11 is 8, leaving 3. Choosing 3 uses up the remainder.'
		}, { input: '7', output: '5 2' }],
		tests: [{ input: '1', output: '1' }, { input: '34', output: '34' }, { input: '35', output: '34 1' }, { input: '1000000000000000', output: '806515533049393 190392490709135 2504730781961 365435296162 139583862445 53316291173 20365011074 7778742049 701408733 63245986 1346269 196418 46368 10946 1597 233 55 3' }]
	},
	{
		id: 'look-and-say',
		unitId: 'strings-digits',
		title: 'Look and say',
		prompt: 'In each round, divide the current string into maximal consecutive blocks of one repeated character. Replace each block with its number of characters in decimal, followed immediately by the repeated character. Join the replacements in the original order without separators. Find the string at the end of the given number of rounds.',
		input: 'One line with the number of rounds `r` and the starting string `s`, separated by a space. The string contains only uppercase English letters and decimal digits.',
		output: 'Print the final string on one line. With zero rounds, print `s` unchanged.',
		constraints: '- `0 ≤ r ≤ 8`.\n- `s` contains 1 to 30 characters.',
		marks: 4,
		skill: 'Group runs, rewrite and repeat',
		difficulty: 'Core',
		hints: ['When a run ends, output its count and character. What signals the end of the last run?', 'After one round, use the whole newly produced string as input to the next round. Counts can themselves contain several digits.'],
		rubric: ['Print the original string when there are zero rounds', 'Count consecutive equal characters and include the final group', 'Allow multi-digit run counts', 'Apply each round to the string produced by the previous round'],
		sourceRefs: [paperReference(2020, 'Q1(a)')],
		examples: [{
			input: '1 XYYZZZ', output: '1X2Y3Z',
			explanation: 'The blocks `X`, `YY` and `ZZZ` become `1X`, `2Y` and `3Z`. Joining them gives `1X2Y3Z`.'
		}, { input: '2 1112', output: '132112' }],
		tests: [{ input: '0 QW', output: 'QW' }, { input: '1 AAAAAAAAAAAA', output: '12A' }, { input: '3 1', output: '1211' }, { input: '2 AAAA', output: '141A' }]
	},
	{
		id: 'fraction-walk',
		unitId: 'integer-arithmetic',
		title: 'Fraction walk',
		prompt: 'Start with a lower bound of `0/1` and an upper bound of `1/0`. The middle fraction is formed by adding the two numerators and adding the two denominators separately. For each move, use the current middle fraction:\n\n- `L` replaces the upper bound with the middle fraction.\n- `R` replaces the lower bound with the middle fraction.\n\nFind the middle fraction of the final bounds.',
		input: 'One line with a string of moves, each `L` or `R`, in the order to perform them.',
		output: 'Print the final middle fraction as `numerator/denominator` on one line, with no spaces.',
		constraints: 'The string contains 1 to 200 moves.',
		marks: 4,
		skill: 'Maintain two fraction bounds with integer arithmetic',
		difficulty: 'Core',
		hints: ['Before the first move, the middle value is 1/1. After L, which bound becomes 1/1?', 'Store a bound as a pair of integers. The starting upper bound 1/0 only participates in addition of the two numerators and of the two denominators.'],
		rubric: ['Use the prescribed starting bounds and compute their middle value', 'Update the upper bound on L and the lower bound on R', 'Use exact integers for every move', 'Print the middle of the final bounds as a fraction with no spaces'],
		sourceRefs: [paperReference(2016, 'Q1(a)')],
		examples: [{
			input: 'LRLR', output: '5/8',
			explanation: 'The starting middle fraction is `1/1`. Each move gives a new middle fraction. After the first `L` it is `1/2`, then `2/3`, then `3/5`, and finally `5/8`.'
		}, { input: 'RR', output: '3/1' }],
		tests: [{ input: 'L', output: '1/2' }, { input: 'LLLLL', output: '1/6' }, { input: 'RLLR', output: '7/5' }, { input: 'RLRLRLRLRL', output: '144/89' }]
	}
];
