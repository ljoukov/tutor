import fixtures from './platform-drills.ipsc.json';
import type { PracticeQuestion } from '../types';

// Adapted from IPSC under CC BY-SA 3.0 and 4.0. See platform-drills.ipsc.LICENSE.md.
const license3 = {
	label: 'IPSC material · CC BY-SA 3.0',
	url: 'https://creativecommons.org/licenses/by-sa/3.0/'
};
const license4 = {
	label: 'IPSC material · CC BY-SA 4.0',
	url: 'https://creativecommons.org/licenses/by-sa/4.0/'
};

const largestQueueSize = 100_000;
const reverseQueueMoves = Array.from({ length: 8_000 }, (_, index) => largestQueueSize - index);

export const ipscPractice: PracticeQuestion[] = [
	{
		id: 'ipsc-left-to-right-calculator',
		unitId: 'parsing',
		title: 'Left-to-right calculator',
		prompt: "A calculator keeps a running value for each expression. Start with the first number. For each operator and the number immediately after it, apply that operation to the running value. Evaluate operations in the order they appear. Division rounds down to an integer.",
		input: "- The first line contains `T`, the number of expressions.\n- Read the next `T` nonblank lines, one expression per line. Each starts with a nonnegative integer, followed by zero or more pairs of an operator (`+`, `-`, `*` or `/`) and a nonnegative integer. Each expression ends with `=`. Spaces may occur between tokens.",
		output: "Print each expression’s final value on its own line, in input order.",
		constraints: "All divisors are positive, and every intermediate result is nonnegative.",
		marks: 5,
		skill: 'Tokenization and left-to-right state updates',
		difficulty: 'Core',
		hints: ['What two pieces of state are needed just before reading the next number?', 'Try scanning one whole number when you encounter its first digit.'],
		rubric: ['Read all expressions regardless of spaces and blank lines.', 'Use integer division.', 'Respect the input order of operators.', 'Print one integer per expression.'],
		sourceRefs: [
			{ label: 'Adapted from IPSC 2009 A · Jozef Šiška and Michal Nánási', url: 'https://ipsc.ksp.sk/2009/real/problems/a.html' },
			{ label: 'IPSC A2 published input', url: 'https://ipsc.ksp.sk/2009/real/problems/a2.in', answerUrl: 'https://ipsc.ksp.sk/2009/real/solutions/a2.out' },
			license3
		],
		examples: [
			{ input: '3\n\n3 + 4 * 2 =\n\n17/6=\n\n9 - 9 =', output: '14\n2\n0', explanation: 'The first expression adds 3 and 4 before multiplying by 2, giving 14. Then 17 divided by 6 rounds down to 2, and 9 minus 9 gives 0.' },
			{ input: '2\n\n0 =\n\n20-2*5/4=', output: '0\n22' }
		],
		tests: [
			{ input: '3\n\n12+34=\n\n55/10+2*10=\n\n99-90*0=', output: '46\n70\n0' },
			...fixtures.calculator
		]
	},
	{
		id: 'ipsc-counting-shortest-sorts',
		unitId: 'dynamic-programming',
		title: 'Counting shortest sorts',
		prompt: "Sort each permutation into increasing order using as few swaps as possible. A swap exchanges the values at any two distinct positions. Determine how many different shortest sequences of swaps there are.\n\nA swap is identified by its pair of positions, regardless of which position is named first. Executing the same swaps in a different order gives a different sequence. If the permutation is already sorted, the empty sequence is its unique shortest sequence.",
		input: "The first line contains `T`, the number of cases. Ignore blank lines between input lines. Each case then has two lines.\n\n- The first line contains `N`, the length of the permutation.\n- The second line contains a permutation of 1 through `N` as `N` space-separated integers.",
		output: "Print the count for each case modulo $1\\,000\\,000\\,009$, one per line, in input order.",
		constraints: "$1 \\le N \\le 10$.",
		marks: 10,
		skill: 'Shortest-path counts and permutation cycles',
		difficulty: 'Stretch',
		hints: ['On four positions, can you represent every permutation as a graph vertex?', 'Which choice of two positions reduces the number of swaps still needed?', 'If the permutation splits into independent parts, how many orders can interleave their swaps?'],
		rubric: ['Handle an already sorted permutation.', 'Count every shortest sequence including different orders of the same swaps.', 'Use a small-state reference and a bound-aware method for the largest cases.', 'Apply the modulus to the count.'],
		sourceRefs: [
			{ label: 'Adapted from IPSC 2016 C · Michal Forišek and Jakub Šafín', url: 'https://ipsc.ksp.sk/2016/real/problems/c.html' },
			{ label: 'IPSC C1 published input', url: 'https://ipsc.ksp.sk/2016/real/problems/c1.in', answerUrl: 'https://ipsc.ksp.sk/2016/real/solutions/c1.out' },
			license3
		],
		examples: [
			{ input: '3\n\n1\n1\n\n4\n4 2 3 1\n\n5\n2 3 1 5 4', output: '1\n1\n9', explanation: 'The first case needs no swaps. The second only swaps positions 1 and 4. In the third case, there are three ways to sort the first three positions in two swaps. The swap of positions 4 and 5 can go before, between or after those two swaps, giving nine sequences.' },
			{ input: '2\n\n4\n2 3 4 1\n\n5\n2 1 3 5 4', output: '16\n2' }
		],
		tests: [
			{ input: '2\n\n2\n2 1\n\n6\n2 3 1 5 6 4', output: '1\n54' },
			...fixtures.countingSwaps
		]
	},
	{
		id: 'ipsc-last-in-queue',
		unitId: 'state-simulation',
		title: 'Last in the queue',
		prompt: "People numbered 1 through `N` form a queue, ordered from smallest number at the front to largest at the back. Every event moves one person to the front. The order of everyone else stays the same. A person can move more than once.\n\nFind the last person in the queue after all events.",
		input: "The first line contains `T`, the number of cases. Skip blank lines between input lines. Each case is formatted as follows.\n\n- The first line contains `N E`, the number of people and number of events.\n- Each of the next `E` lines contains the number of the person who moves to the front. Process the events in input order.",
		output: "Print the number of the last person in each case, one per line, in input order.",
		constraints: "$1 \\le N,E \\le 100000$. Every event names a person from 1 through `N`.",
		marks: 6,
		skill: 'Order-preserving updates and repeated state changes',
		difficulty: 'Core',
		hints: ['Where are the people who have never moved relative to the people who have moved?', 'When every person has moved, which event about each person still matters?'],
		rubric: ['Keep the order of people who never move.', 'Use the latest event for someone who moves repeatedly.', 'Handle one person and cases where every person moves.', 'Avoid repeatedly scanning the whole queue when the inputs are large.'],
		sourceRefs: [
			{ label: 'Adapted from IPSC 2017 Q · Michal Forišek', url: 'https://ipsc.ksp.sk/2017/practice/problems/q.html' },
			{ label: 'IPSC Q1 published input', url: 'https://ipsc.ksp.sk/2017/practice/problems/q1.in', answerUrl: 'https://ipsc.ksp.sk/2017/practice/solutions/q1.out' },
			license4
		],
		examples: [
			{ input: '2\n\n5 2\n5\n2\n\n4 5\n4\n3\n2\n1\n4', output: '4\n3', explanation: 'In the first case the queue becomes `5 1 2 3 4` and then `2 5 1 3 4`. In the second case the first four moves restore `1 2 3 4`, then moving 4 gives `4 1 2 3`.' },
			{ input: '1\n\n1 3\n1\n1\n1', output: '1' }
		],
		tests: [
			{ input: '2\n\n3 3\n3\n3\n3\n\n3 4\n2\n1\n3\n2', output: '2\n1' },
			...fixtures.queue,
			{
				input: ['1', `${largestQueueSize} ${reverseQueueMoves.length}`, ...reverseQueueMoves].join('\n'),
				output: String(largestQueueSize - reverseQueueMoves.length)
			}
		]
	}
];
