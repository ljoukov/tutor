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

export const ipscPractice: PracticeQuestion[] = [
	{
		id: 'ipsc-left-to-right-calculator',
		unitId: 'parsing',
		title: 'Left-to-right calculator',
		prompt: 'Simulate a calculator that acts on each operation as it is read. The first line contains the number of expressions. Each expression is on its own line, may be preceded by a blank line and may contain spaces. An expression starts with a non-negative integer, then alternates one of +, -, * and / with another non-negative integer, and ends with =. Apply the operations from left to right, even when multiplication follows addition. Division rounds down. Each intermediate value is non-negative and divisors are positive. Print the final value of each expression on its own line.',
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
			{ input: '3\n\n3 + 4 * 2 =\n\n17/6=\n\n9 - 9 =', output: '14\n2\n0' },
			{ input: '2\n\n0 =\n\n20-2*5/4=', output: '0\n22' }
		],
		starterCode: 'import sys\n\nlines = sys.stdin.read().splitlines()\n# Read each expression and print its final value.\n',
		tests: [
			{ input: '3\n\n12+34=\n\n55/10+2*10=\n\n99-90*0=', output: '46\n70\n0' },
			...fixtures.calculator
		]
	},
	{
		id: 'ipsc-counting-shortest-sorts',
		unitId: 'dynamic-programming',
		title: 'Counting shortest sorts',
		prompt: 'For each permutation, count how many different shortest sequences of swaps put its values in ascending order. A swap exchanges two distinct positions, and sequences are different when their ordered lists of position pairs differ. Input starts with the number of cases, followed by a length n (1 to 10) and a line with a permutation of 1 through n for each case. Ignore blank lines. Print one count per case, modulo 1,000,000,009. The empty sequence is the unique shortest sequence for a permutation that is already sorted.',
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
			{ input: '3\n\n1\n1\n\n4\n4 2 3 1\n\n5\n2 3 1 5 4', output: '1\n1\n9' },
			{ input: '2\n\n4\n2 3 4 1\n\n5\n2 1 3 5 4', output: '16\n2' }
		],
		starterCode: 'import sys\n\nvalues = iter(map(int, sys.stdin.read().split()))\ntest_count = next(values)\n# Process the permutations.\n',
		tests: [
			{ input: '2\n\n2\n2 1\n\n6\n2 3 1 5 6 4', output: '1\n54' },
			...fixtures.countingSwaps
		]
	},
	{
		id: 'ipsc-last-in-queue',
		unitId: 'state-simulation',
		title: 'Last in the queue',
		prompt: 'People numbered 1 to n stand in ascending order from front to back. Every event moves its named person to the front and preserves the order of everyone else. Print the number of the last person after all the events. Input starts with the number of cases. Each case has n and e on one line, then e single-person events. Here n and e are between 1 and 100,000, and the same person can move many times. Blank lines carry no information. Print one answer per case.',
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
			{ input: '2\n\n5 2\n5\n2\n\n4 5\n4\n3\n2\n1\n4', output: '4\n3' },
			{ input: '1\n\n1 3\n1\n1\n1', output: '1' }
		],
		starterCode: 'import sys\n\nvalues = iter(map(int, sys.stdin.read().split()))\ntest_count = next(values)\n# Process the queue events.\n',
		tests: [
			{ input: '2\n\n3 3\n3\n3\n3\n\n3 4\n2\n1\n3\n2', output: '2\n1' },
			...fixtures.queue
		]
	}
];
