import type { PaperReference, PracticeQuestion } from './types';

type FoundationStep = Pick<PracticeQuestion, 'id' | 'title' | 'skill' | 'prompt' | 'hints' | 'rubric'> & {
	example: [input: string, output: string, explanation: string];
	publishedSample?: [input: string, output: string];
	tests: [input: string, output: string][];
	source?: PaperReference;
};

const stepsByTopic: Record<string, FoundationStep[]> = {
	'scan-input': [
		{
			id: 'next-ticket', title: 'Next ticket', skill: 'Read one integer and print one integer',
			prompt: 'A ticket dispenser issues consecutive numbers. Read the number on the most recent ticket, an integer from 0 to 1,000,000. Print the number on the next ticket.',
			example: ['29', '30', 'Ticket 29 has already been issued. The next person receives 30.'],
			tests: [['0', '1'], ['1', '2'], ['9', '10'], ['57', '58'], ['999', '1000'], ['1000000', '1000001']],
			rubric: ['Reads the ticket as an integer', 'Prints its successor, including across a change in digit count'],
			hints: ['What number comes immediately after the one you read?']
		},
		{
			id: 'display-reading', title: 'Display reading', skill: 'Read and print a single integer',
			prompt: 'A meter sends one reading per line. Read a single integer from −999 to 999. Its line may have leading zeroes. Print the same integer in decimal without leading zeroes.',
			example: ['007', '7', 'The two zeroes only pad the reading.'],
			tests: [['000', '0'], ['42', '42'], ['004', '4'], ['-031', '-31'], ['00999', '999'], ['-999', '-999']],
			rubric: ['Reads the entire line as one integer', 'Retains the sign and prints the number without padding'],
			hints: ['What does Python give you when you read one line? Convert it to a number before printing.']
		},
		{
			id: 'two-baskets', title: 'Two baskets', skill: 'Read two integers from the same line',
			prompt: 'One line gives two space-separated integers from 0 to 10,000: the number of apples in the green basket and in the blue basket. Print the total number of apples.',
			example: ['13 8', '21', 'There are 13 apples in the first basket and 8 in the second, for 21 altogether.'],
			tests: [['0 0', '0'], ['0 9', '9'], ['41 0', '41'], ['2 30', '32'], ['9999 1', '10000'], ['10000 10000', '20000']],
			rubric: ['Reads both quantities from one line', 'Adds the values and prints one total'],
			hints: ['Where does the first number end?', 'If the two baskets hold 2 and 3, should the output be 23 or 5?']
		},
		{
			id: 'vote-cards', title: 'Team', skill: 'Apply a decision to each input row',
			prompt: 'Three teammates each vote on whether they can solve a problem. They attempt a problem if at least two vote YES. The first line gives the number of problems, from 1 to 1,000. Each following line gives three votes separated by spaces: 1 means YES and 0 means NO. Print how many problems the team attempts.',
			example: ['4\n0 0 1\n0 1 1\n1 1 1\n1 0 1', '3', 'The four problems receive 1, 2, 3 and 2 YES votes. Only the first entry falls short.'],
			publishedSample: ['2\n1 0 0\n0 1 1', '1'],
			tests: [['1\n0 0 0', '0'], ['1\n0 1 1', '1'], ['2\n1 1 0\n1 0 1', '2'], ['3\n0 1 0\n0 0 1\n1 0 0', '0'], ['4\n1 1 1\n0 0 0\n0 1 1\n0 1 0', '2']],
			rubric: ['Evaluates the three votes for each problem separately', 'Counts each attempted problem exactly once'],
			hints: ['How many YES votes are on the current row?', 'Does a unanimous row count as one problem or three?'],
			source: { label: 'Codeforces 231A · Team', url: 'https://codeforces.com/problemset/problem/231/A' }
		},
		{
			id: 'score-after-each-round', title: 'Running Sum of 1d Array', skill: 'Carry a running total',
			prompt: 'A score starts at zero. Every round changes it by the signed amount on the scoresheet. Read the round count (1 to 1,000) on the first line and that many space-separated changes on the second. Each change is between -1,000,000 and 1,000,000. Print the score after each round on one line, separated by spaces.',
			example: ['4\n5 -7 0 9', '5 -2 -2 7', 'Start at zero. Gain 5, lose 7, stay level and gain 9. The third round still has an entry in the output.'],
			publishedSample: ['4\n1 2 3 4', '1 3 6 10'],
			tests: [['1\n-4', '-4'], ['1\n0', '0'], ['3\n7 0 -7', '7 7 0'], ['5\n-3 -2 -1 0 5', '-3 -5 -6 -6 -1'], ['4\n1000000 1000000 -1000000 -1000000', '1000000 2000000 1000000 0']],
			rubric: ['Accumulates changes from zero', 'Prints one score per round, including zero changes'],
			hints: ['What score do you have immediately before the first change?', 'Which value do you need to carry from one round to the next?'],
			source: { label: 'LeetCode 1480 · Running Sum of 1d Array', url: 'https://leetcode.com/problems/running-sum-of-1d-array/' }
		}
	],
	'integer-rules': [
		{
			id: 'two-even-piles', title: 'Watermelon', skill: 'Check parity and the smallest valid case',
			prompt: 'Read the weight of a watermelon in kilograms, an integer from 1 to 100. Could a single cut divide it into two pieces whose weights are positive even integers? The pieces may have different weights. Print YES or NO.',
			example: ['10', 'YES', 'A cut giving pieces of 2 kg and 8 kg meets both conditions.'],
			publishedSample: ['8', 'YES'],
			tests: [['1', 'NO'], ['2', 'NO'], ['3', 'NO'], ['4', 'YES'], ['5', 'NO'], ['6', 'YES'], ['99', 'NO'], ['100', 'YES']],
			rubric: ['Requires two positive even weights', 'Handles a total weight of 2 kg'],
			hints: ['What is the smallest allowed weight of one piece?', 'What can you say about the sum of two even numbers?'],
			source: { label: 'Codeforces 4A · Watermelon', url: 'https://codeforces.com/problemset/problem/4/A' }
		},
		{
			id: 'packing-trays', title: 'Packing trays', skill: 'Round a count of groups upwards',
			prompt: 'A tray holds up to c cups. Read two integers separated by a space: the number of cups (0 to 1,000,000) and c (1 to 1,000). Print the fewest trays that can hold all the cups. With no cups, you need no trays.',
			example: ['17 4', '5', 'Four full trays hold 16 cups. The remaining cup needs a fifth tray.'],
			tests: [['0 7', '0'], ['1 99', '1'], ['12 4', '3'], ['13 4', '4'], ['11 4', '3'], ['1000000 1', '1000000']],
			rubric: ['Counts every full tray', 'Adds a tray only if cups remain'],
			hints: ['When are the full trays enough?', 'Try one cup more and one cup less than an exact multiple of the capacity.']
		},
		{
			id: 'square-flooring', title: 'Theatre Square', skill: 'Round each dimension before multiplying',
			prompt: 'Cover an n-by-m rectangular floor using whole square tiles of side a. Lay the tiles in rows, with sides parallel to the sides of the floor. Overhang at the outside edges is allowed. Read n, m and a as three space-separated integers between 1 and one billion. Print the minimum number of tiles.',
			example: ['7 13 4', '8', 'Two tile widths cover 7, and four tile widths cover 13. Two rows of four tiles cover the whole floor.'],
			publishedSample: ['6 6 4', '4'],
			tests: [
				['1 1 5', '1'], ['4 8 4', '2'], ['5 5 4', '4'], ['2 20 3', '7'],
				['1000000000 1000000000 1', '1000000000000000000'],
				['999999999 999999999 1', '999999998000000001'],
				['999999999 1000000000 999999999', '2']
			],
			rubric: ['Covers both dimensions, including overhang', 'Multiplies the two tile counts using exact integers'],
			hints: ['Count how many tiles it takes to reach the end of each side.', 'For a 5-by-5 floor and tiles of side 4, could three tiles cover all four corners?'],
			source: { label: 'Codeforces 1A · Theatre Square', url: 'https://codeforces.com/problemset/problem/1/A' }
		}
	],
	'digits-and-symbols': [
		{
			id: 'read-the-label', title: 'Read the label', skill: 'Index a digit while preserving leading zeros',
			prompt: 'A parcel label is a string of 1 to 100 digits and may start with zero. Read the label on the first line. Read a position on the second line, counting from 1 at the left. The position is always on the label. Print the single digit at that position.',
			example: ['00731\n4', '3', 'The two zeros occupy positions 1 and 2, the 7 occupies position 3, and the 3 occupies position 4.'],
			tests: [['0\n1', '0'], ['0005\n1', '0'], ['0005\n4', '5'], ['50901\n3', '9'], ['123450\n6', '0'], ['1' + '0'.repeat(98) + '7\n100', '7']],
			rubric: ['Preserves leading zeros', 'Selects the specified one-based position'],
			hints: ['Does the first zero have a position?', 'Which position in the input names the first character?']
		},
		{
			id: 'shortened-labels', title: 'Way Too Long Words', skill: 'Combine characters with a decimal count',
			prompt: 'A printer changes each word longer than 10 letters into its first letter, the number of letters omitted, and its last letter, with no spaces. Words with 10 letters or fewer are printed in full. Read a word count (1 to 100) followed by one lowercase word per line. Each word has 1 to 100 letters. Print one result per line in the same order.',
			example: ['3\nbridge\nabcdefghij\nabcdefghijkl', 'bridge\nabcdefghij\na10l', 'The ten-letter label is short enough to keep. The twelve-letter label keeps a and l, leaving ten letters between them.'],
			publishedSample: ['4\nword\nlocalization\ninternationalization\npneumonoultramicroscopicsilicovolcanoconiosis', 'word\nl10n\ni18n\np43s'],
			tests: [['1\nx', 'x'], ['2\nabcdefghij\nabcdefghijk', 'abcdefghij\na9k'], ['1\n' + 'q'.repeat(100), 'q98q'], ['3\n' + 's'.repeat(11) + '\na\n' + 'z'.repeat(22), 's9s\na\nz20z']],
			rubric: ['Keeps words of length ten unchanged', 'Prints the correct first letter, omitted count and last letter, one result per line'],
			hints: ['Should the rule change a word of exactly ten letters?', 'How many letters of a long word stay visible?'],
			source: { label: 'Codeforces 71A · Way Too Long Words', url: 'https://codeforces.com/problemset/problem/71/A' }
		},
		{
			id: 'counter-wheels', title: 'Plus One', skill: 'Carry through consecutive nines',
			prompt: 'A mechanical counter shows one digit per wheel. Advance its value by one. If the reading needs another wheel on the left, fit one. Read the number of wheels (1 to 100) on the first line. The next line gives their digits from left to right, separated by spaces. The first digit is nonzero except for the single-wheel reading 0. Print the new digits in the same format.',
			example: ['4\n4 0 9 9', '4 1 0 0', 'The last two wheels both change from 9 to 0. The next wheel increases from 0 to 1; the leftmost 4 stays put.'],
			publishedSample: ['3\n1 2 3', '1 2 4'],
			tests: [['1\n0', '1'], ['1\n9', '1 0'], ['3\n8 7 0', '8 7 1'], ['3\n9 0 9', '9 1 0'], ['4\n9 9 9 9', '1 0 0 0 0'], ['100\n' + Array(100).fill('9').join(' '), '1' + ' 0'.repeat(100)]],
			rubric: ['Carries through the trailing nines', 'Outputs separate digits including a new most-significant digit when needed'],
			hints: ['What should happen to the wheel immediately left of a 9 that rolls over?', 'When must you add a new wheel?'],
			source: { label: 'LeetCode 66 · Plus One', url: 'https://leetcode.com/problems/plus-one/' }
		}
	],
	'simultaneous-updates': [
		{
			id: 'stone-removals', title: 'Stones on the Table', skill: 'Compare consecutive colours',
			prompt: 'A row contains red (R), green (G) and blue (B) stones. Remove as few stones as possible so that every pair still next to each other has different colours. The remaining stones keep their order. Read the row length (1 to 50) on the first line and the row of letters on the second. Print the minimum number removed.',
			example: ['8\nRRRBBGRR', '4', 'Keep one R from the first three, one B from the pair, the G and one of the final two Rs. That leaves RBGR and removes four stones.'],
			publishedSample: ['3\nRRG', '1'],
			tests: [['1\nG', '0'], ['2\nBB', '1'], ['3\nRGR', '0'], ['6\nRGBRGB', '0'], ['7\nGGBBGGG', '4'], ['50\n' + 'R'.repeat(50), '49']],
			rubric: ['Counts redundant stones within each run', 'Keeps stones separated by a different colour'],
			hints: ['How many stones can you keep from four consecutive stones of one colour?', 'Two red stones with blue between them can both stay. Which neighbours matter?'],
			source: { label: 'Codeforces 266A · Stones on the Table', url: 'https://codeforces.com/problemset/problem/266/A' }
		},
		{
			id: 'gaps-between-readings', title: 'Gaps between readings', skill: 'Use every overlapping pair exactly once',
			prompt: 'Read the number of readings n (2 to 100) on the first line and n space-separated integers from -1,000 to 1,000 on the next. For each consecutive pair, print how far apart its numbers are, ignoring the sign of the difference. Print the n − 1 gaps in order on one line, separated by spaces.',
			example: ['4\n2 7 4 4', '5 3 0', 'The pairs are 2 and 7, 7 and 4, then 4 and 4. The middle readings each belong to two pairs.'],
			tests: [['2\n5 2', '3'], ['2\n-3 -3', '0'], ['4\n-5 0 -2 7', '5 2 9'], ['3\n1000 -1000 1000', '2000 2000'], ['5\n1 2 4 8 16', '1 2 4 8']],
			rubric: ['Uses every overlapping pair', 'Outputs a nonnegative distance in the original order'],
			hints: ['Which pairs include the second reading?', 'How many answers come from a row of three numbers?']
		},
		{
			id: 'last-two-digits', title: 'Check If Digits Are Equal in String After Operations I', skill: 'Build the next row from the old row',
			prompt: 'Start with a line of 3 to 100 digits, including any leading zeros. In each round, take every consecutive pair from left to right. Add its digits and keep just the units digit of the sum. Those digits, in order, form a new, shorter line. Stop when only two digits remain. Print YES if they match and NO otherwise.',
			example: ['4774', 'YES', 'The first round produces 1, 4, 1 from the sums 11, 14, 11. The second round produces 5 and 5, so the final digits match.'],
			publishedSample: ['3902', 'YES'],
			tests: [['101', 'YES'], ['102', 'NO'], ['0000', 'YES'], ['0001', 'NO'], ['8321', 'NO'], ['88888', 'YES'], ['3'.repeat(100), 'YES']],
			rubric: ['Calculates a whole round from the previous one', 'Keeps the units digit and compares the final pair'],
			hints: ['Before replacing anything, what new digit comes from the second and third old digits?', 'Which digit of a sum such as 17 survives?'],
			source: { label: 'LeetCode 3461 · Check If Digits Are Equal in String After Operations I', url: 'https://leetcode.com/problems/check-if-digits-are-equal-in-string-after-operations-i/' }
		}
	]
};

export const foundationStepIds: Record<string, string[]> = Object.fromEntries(
	Object.entries(stepsByTopic).map(([topic, steps]) => [topic, steps.map(({ id }) => id)])
);

export const foundationSteps: PracticeQuestion[] = Object.entries(stepsByTopic).flatMap(([topic, steps]) =>
	steps.map(({ source, example: [input, output, explanation], publishedSample, tests, ...step }) => ({
		...step,
		unitId: topic === 'integer-rules' ? 'integer-arithmetic' : 'strings-digits',
		marks: 2,
		difficulty: 'Core' as const,
		examples: [
			{ input, output, explanation },
			...(publishedSample ? [{ input: publishedSample[0], output: publishedSample[1] }] : [])
		],
		tests: tests.map(([input, output]) => ({ input, output })),
		sourceRefs: source ? [{ ...source, label: `Adapted from ${source.label}` }] : []
	}))
);
