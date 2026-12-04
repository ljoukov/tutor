import { paperReference } from './papers';
import type { PaperReference, PracticeQuestion } from './types';

const uniformImage = (colour: number) => Array(50).fill(Array(50).fill(colour).join(' ')).join('\n');

interface PlatformStep extends Omit<PracticeQuestion, 'marks' | 'sourceRefs' | 'tests'> {
	after: string;
	source: PaperReference;
	relatedPaper?: PaperReference;
	tests: [string, string][];
}

const entries: PlatformStep[] = [
	{
		id: 'cf-144a-arrival-of-the-general', after: 'shortest-checkout', unitId: 'state-simulation', title: 'Arrival of the General',
		skill: 'Choose among tied endpoints and count adjacent swaps',
		prompt: 'A line is ready for inspection when a tallest person stands at the front and a shortest person stands at the back. Several people may be tied for either height. Each second, you may swap two neighbours. Find the fewest seconds needed to make the line ready.',
		input: '- Line 1 contains the number of people `n`.\n- Line 2 contains `n` space-separated integer heights in order from front to back.',
		output: 'Print the minimum number of seconds as a single integer.',
		constraints: '- `2 ≤ n ≤ 100`.\n- Each height is between 1 and 100, inclusive.',
		difficulty: 'Core',
		hints: ['Which of several equally tall people can reach the front fastest?', 'If the shortest and tallest people pass each other, how much progress can that one exchange make?'],
		rubric: ['Handle ties at both ends', 'Account for a pair that crosses', 'Recognise a line that is already ready'],
		source: { label: 'Codeforces 144A · Arrival of the General', url: 'https://codeforces.com/problemset/problem/144/A' },
		examples: [
			{ input: '5\n3 1 5 1 4', output: '3', explanation: 'Move 5 to the front in two exchanges. Swapping the final 1 and 4 once leaves 5 first and 1 last.' },
			{ input: '3\n2 1 3', output: '2', explanation: 'Exchange 1 with 3, then 2 with 3. The same first exchange helps both endpoints.' }
		],
		tests: [['2\n7 7','0'],['2\n1 100','1'],['4\n8 2 2 8','1'],['6\n3 8 8 4 2 2','1'],['6\n3 8 8 2 2 6','2'],['4\n1 3 3 2','3'],['4\n4 3 2 1','0'],['4\n1 2 3 4','5'],['7\n9 1 9 1 4 7 2','3']]
	},
	{
		id: 'lc-1275-tic-tac-toe', after: 'shortest-checkout', unitId: 'state-simulation', title: 'Find Winner on a Tic Tac Toe Game',
		skill: 'Distinguish a win, a draw and an unfinished game',
		prompt: 'Players A and B alternate moves on an initially empty three-by-three board. A moves first. On a move, the player takes an empty square. A player wins as soon as they own every square in a row, column or either long diagonal. If the board fills without a winner, the game is a draw.',
		input: '- Line 1 contains the number of moves `n`.\n- The next `n` lines give the moves in order. Each contains two space-separated integers, the row and then the column of the chosen square. The top-left square is row 0, column 0.',
		output: 'Print one of the following on a single line:\n\n- `A` or `B` if that player won.\n- `Draw` if the board is full without a winner.\n- `Pending` if the game is unfinished.',
		constraints: '- `1 ≤ n ≤ 9`.\n- Rows and columns are numbered 0 to 2. The moves are legal and game play ends at the first win or when the board is full.',
		difficulty: 'Core',
		hints: ['Who owns the third square in the list of moves?', 'A move fills the last empty square and completes a line. What should the game report?'],
		rubric: ['Track ownership in alternating turn order', 'Check straight lines in all four directions', 'Distinguish a draw from an unfinished game'],
		source: { label: 'LeetCode 1275 · Find Winner on a Tic Tac Toe Game', url: 'https://leetcode.com/problems/find-winner-on-a-tic-tac-toe-game/' },
		examples: [
			{ input: '5\n0 0\n0 1\n1 0\n0 2\n2 0', output: 'A', explanation: 'A takes all three squares in column 0 on moves 1, 3 and 5.' },
			{ input: '6\n1 1\n0 0\n1 0\n0 2\n2 2\n0 1', output: 'B', explanation: 'B completes row 0 on the sixth move.' }
		],
		tests: [
			['1\n2 2','Pending'],['4\n0 2\n2 0\n0 1\n2 2','Pending'],
			['6\n0 0\n0 2\n1 0\n1 1\n2 2\n2 0','B'],['5\n2 0\n0 0\n1 1\n0 1\n0 2','A'],
			['9\n1 1\n1 2\n2 0\n0 2\n2 2\n0 0\n0 1\n2 1\n1 0','Draw'],
			['8\n0 0\n1 1\n0 1\n0 2\n2 0\n1 0\n1 2\n2 1','Pending'],
			['9\n0 0\n0 1\n0 2\n1 0\n1 1\n1 2\n2 1\n2 0\n2 2','A']
		]
	},
	{
		id: 'lc-733-flood-fill', after: 'one-ink-tick', unitId: 'grid-graphs', title: 'Flood Fill',
		skill: 'Find every cell in one connected colour region', difficulty: 'Core',
		prompt: 'A paint tool starts at a selected pixel. It paints that pixel and every pixel reachable from it by stepping up, down, left or right through pixels of the selected pixel’s original colour. The remaining pixels keep their original colours.',
		input: '- Line 1 contains the image height `h` and width `w`, separated by a space.\n- Each of the next `h` lines contains `w` space-separated integer colours.\n- The last line contains three space-separated integers: the selected row, the selected column and the replacement colour. The top-left pixel is at row 0, column 0.',
		output: 'Print the resulting image as `h` lines, with exactly `w` space-separated colours on each line.',
		constraints: '- `1 ≤ h, w ≤ 50`.\n- The selected pixel is inside the image.\n- All colour values are between 0 and 65,535, inclusive.',
		hints: ['Which colour determines membership in the region before you start painting?', 'Can a chain of edge-neighbours reach a matching pixel on the other side of a different colour?'],
		rubric: ['Follows paths through cells of the original colour across shared edges', 'Handles a selection already painted the replacement colour', 'Prints the entire image with other regions intact'],
		relatedPaper: paperReference(2025, 'Q2(a)'),
		source: { label: 'LeetCode 733 · Flood Fill', url: 'https://leetcode.com/problems/flood-fill/' },
		examples: [
			{ input: '3 4\n4 4 8 4\n8 4 8 4\n4 4 8 4\n0 1 2', output: '2 2 8 4\n8 2 8 4\n2 2 8 4', explanation: 'From row 0, column 1, the paint reaches the bottom-left 4 through the middle row. The rightmost column is cut off by 8s.' },
			{ input: '2 3\n9 9 1\n9 1 9\n0 0 9', output: '9 9 1\n9 1 9', explanation: 'The selected region already has colour 9.' }
		],
		tests: [
			['1 1\n0\n0 0 65535', '65535'],
			['3 3\n1 0 1\n0 1 0\n1 0 1\n1 1 5', '1 0 1\n0 5 0\n1 0 1'],
			['1 6\n7 7 9 7 7 7\n0 4 9', '7 7 9 9 9 9'],
			['5 1\n3\n3\n8\n3\n3\n4 0 0', '3\n3\n8\n0\n0'],
			['2 4\n7 7 7 7\n7 7 7 7\n1 3 7', '7 7 7 7\n7 7 7 7'],
			['3 5\n1 1 1 1 1\n1 0 0 0 1\n1 1 1 1 1\n2 4 0', '0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0'],
			['2 4\n8 1 1 8\n8 8 1 8\n1 2 0', '8 0 0 8\n8 8 0 8'],
			['3 3\n1 1 1\n1 1 0\n1 0 1\n1 1 2', '2 2 2\n2 2 0\n2 0 1'],
			[`50 50\n${uniformImage(0)}\n0 0 65535`, uniformImage(65535)]
		]
	},
	{
		id: 'lc-394-decode-string', after: 'partner-bracket', unitId: 'parsing', title: 'Decode String',
		skill: 'Expand nested repetitions while preserving the text around them', difficulty: 'Stretch',
		prompt: 'Decode a message made of lowercase letters and repetitions. A letter stands for itself. An expression of the form `k[text]` stands for `k` copies of the text inside the brackets. The bracketed text can contain more repetitions. Join neighbouring pieces in their original order.',
		input: 'One line containing the encoded message, using only lowercase English letters, decimal digits and square brackets. The message is valid.',
		output: 'Print the decoded message on one line, with no separators between the letters.',
		constraints: '- The encoded message contains 1 to 30 characters.\n- Each repetition count is between 1 and 300, inclusive.\n- The decoded message contains at most 10,000 letters.',
		hints: ['When an inner bracket closes, which repeat count belongs to it?', 'What must survive while you decode a bracketed group that follows some ordinary letters?'],
		rubric: ['Reads a complete decimal count before its group', 'Expands nested groups from the inside out', 'Preserves the order of literal text and consecutive groups'],
		relatedPaper: paperReference(2024, 'Q2(a)'),
		source: { label: 'LeetCode 394 · Decode String', url: 'https://leetcode.com/problems/decode-string/' },
		examples: [
			{ input: 'x2[ab3[c]]y', output: 'xabcccabcccy', explanation: 'Three copies of c finish the group abccc. Two copies of that group go between x and y.' },
			{ input: '2[go]od', output: 'gogood', explanation: 'Only go is repeated. The final od lies outside the brackets.' }
		],
		tests: [
			['a', 'a'], ['ordinary', 'ordinary'], ['10[z]', 'zzzzzzzzzz'],
			['q1[r]st', 'qrst'], ['2[a]3[bc]z', 'aabcbcbcz'],
			['2[a2[b2[c]]d]e', 'abccbccdabccbccde'],
			['xy12[m]2[n]', 'xy' + 'm'.repeat(12) + 'nn'],
			['1[2[3[xy]]]t', 'xyxyxyxyxyxyt'],
			['300[x]', 'x'.repeat(300)], ['50[100[ab]]', 'ab'.repeat(5000)],
			['3[a2[c]]', 'accaccacc']
		]
	},
	{
		id: 'cf-633a-ebony-and-ivory', after: 'bell-events', unitId: 'enumeration-search',
		title: 'Ebony and Ivory', skill: 'Find a nonnegative combination of two step sizes', difficulty: 'Core',
		prompt: 'Starting at zero, add either of two fixed amounts on each move. You may use either amount any number of times, including zero. Decide whether you can reach the target exactly.',
		input: 'One line with three space-separated integers `a`, `b` and `c`: the two amounts you can add and the target.',
		output: 'Print `Yes` if the target is reachable, or `No` otherwise.',
		constraints: '- `1 ≤ a, b ≤ 100`.\n- `1 ≤ c ≤ 10,000`.',
		hints: ['If you use only the second move, which targets can you reach?', 'After choosing how many times to use the first move, what remains for the second?'],
		rubric: ['Allows zero uses of either move', 'Checks for an exact nonnegative combination, even when both move sizes divide a common factor'],
		source: { label: 'Codeforces 633A · Ebony and Ivory', url: 'https://codeforces.com/problemset/problem/633/A' },
		examples: [
			{ input: '7 9 32', output: 'Yes', explanation: 'Two moves of 7 and two moves of 9 total 32.' },
			{ input: '6 10 14', output: 'No', explanation: 'With no 10, the total must be a multiple of 6. With one 10, the remaining 4 cannot be made. Two 10s already exceed 14.' }
		],
		tests: [
			['100 99 1', 'No'], ['6 11 6', 'Yes'], ['17 9 36', 'Yes'], ['1 100 9999', 'Yes'],
			['100 100 10000', 'Yes'], ['8 8 15', 'No'], ['4 6 15', 'No'], ['3 2 7', 'Yes'], ['6 10 14', 'No']
		]
	},
	{
		id: 'lc-494-target-sum', after: 'three-blue-flags', unitId: 'dynamic-programming',
		title: 'Target Sum', skill: 'Count sign assignments that give the same total', difficulty: 'Core',
		prompt: 'Put either a plus or a minus sign before each value in a sequence. Count the assignments of signs for which the signed sum equals the target. Two assignments count separately if they give different signs to any position, including a position containing zero.',
		input: '- Line 1 contains two space-separated integers: the number of values `n` and the target `t`.\n- Line 2 contains `n` space-separated nonnegative integers.',
		output: 'Print the number of assignments that give the target as a single integer.',
		constraints: '- `1 ≤ n ≤ 20`.\n- `−1,000 ≤ t ≤ 1,000`.\n- The sum of the original values is at most 1,000.',
		hints: ['Can two different sign choices reach the same running total?', 'If four different prefixes reach one total, how many ways does that contribute when you give the next number a minus sign?'],
		rubric: ['Gives every position exactly one sign', 'Adds all the ways to reach a total, including both sign choices for a zero'],
		source: { label: 'LeetCode 494 · Target Sum', url: 'https://leetcode.com/problems/target-sum/' },
		examples: [
			{ input: '3 -1\n0 1 2', output: '2', explanation: 'The last two signs must give +1 − 2. Either +0 or −0 can go before them.' },
			{ input: '5 3\n1 1 1 1 1', output: '5', explanation: 'The sum is 3 precisely when one of the five positions has a minus sign.' }
		],
		tests: [
			['1 1\n1', '1'], ['3 0\n1 1 2', '2'], ['1 0\n0', '2'], ['1 -1000\n1000', '1'],
			['1 999\n1000', '0'], ['4 2\n0 0 4 6', '4'], ['3 5\n2 4 6', '0'], ['5 -4\n2 3 5 7 11', '2'],
			['20 0\n0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0', '1048576']
		]
	},
	{
		id: 'lc-1284-minimum-flips', after: 'ring-lights', unitId: 'enumeration-search',
		title: 'Minimum Number of Flips to Convert Binary Matrix to Zero Matrix', skill: 'Minimise moves across board configurations', difficulty: 'Stretch',
		prompt: 'A board contains zeroes and ones. On a move, choose a cell. Toggle that cell and each cell that shares an edge with it: a zero becomes a one, and a one becomes a zero. Find the fewest moves that make every cell zero.',
		input: '- Line 1 contains the row count `h` and column count `w`, separated by a space.\n- Each of the next `h` lines contains `w` space-separated values, each `0` or `1`.',
		output: 'Print the minimum number of moves as a single integer, or `-1` if the board cannot be cleared.',
		constraints: '`1 ≤ h, w ≤ 3`.',
		hints: ['Which cells change when you press a corner, and which change when you press the centre?', 'If two sequences of moves produce the same board, what information about the shorter sequence is useful?'],
		rubric: ['Toggles only the chosen cell and its in-bounds edge neighbours', 'Distinguishes an already clear board from an unreachable one and finds the minimum for reachable boards'],
		relatedPaper: paperReference(2013, 'Q3(a)'),
		source: { label: 'LeetCode 1284 · Minimum Number of Flips to Convert Binary Matrix to Zero Matrix', url: 'https://leetcode.com/problems/minimum-number-of-flips-to-convert-binary-matrix-to-zero-matrix/' },
		examples: [
			{ input: '2 3\n0 1 0\n1 1 1', output: '1', explanation: 'Pressing the middle cell in the bottom row toggles exactly the four ones.' },
			{ input: '2 2\n0 0\n0 1', output: '3', explanation: 'Press the bottom-left, top-right and bottom-right cells. Checking each possible first move shows that neither one nor two presses can clear this board.' }
		],
		tests: [
			['1 1\n0', '0'], ['1 1\n1', '1'], ['1 2\n1 0', '-1'], ['2 1\n1\n1', '1'],
			['2 3\n1 0 0\n1 0 0', '-1'], ['3 3\n1 0 1\n0 1 0\n1 0 1', '9'],
			['3 3\n1 1 1\n1 1 1\n1 1 1', '5'], ['3 3\n0 0 1\n0 1 1\n0 0 1', '1']
		]
	},
];

export const platformStepIds: Record<string, string[]> = {};
export const platformSteps: PracticeQuestion[] = entries.map(({ after, source, relatedPaper, tests, ...question }) => {
	(platformStepIds[after] ??= []).push(question.id);
	return {
		...question,
		marks: question.rubric.length,
		sourceRefs: relatedPaper ? [source, relatedPaper] : [source],
		tests: tests.map(([input, output]) => ({ input, output }))
	};
});
