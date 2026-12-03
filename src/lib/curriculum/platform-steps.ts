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
		prompt: 'A line is ready for inspection when its first person has the greatest height in the line and its last person has the smallest height. More than one person can share either height. In one second you may exchange two neighbours.\n\nRead N (2 to 100), then N space-separated heights (1 to 100) in order from front to back. Print the fewest seconds needed.',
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
		prompt: 'Start with an empty three-by-three board. The first move belongs to A, the second to B, then the players alternate. A player wins by owning a complete row, column or either long diagonal. Play stops immediately at a win or when the board fills.\n\nRead the number of moves (1 to 9). Each following line contains the row and column of an empty square, both numbered from 0 to 2. The moves form a legal game. Print A or B if there is a winner, Draw for a full board without a winner, or Pending for an unfinished game.',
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
		prompt: `A pixel is joined to the pixel above, below, left or right when they have the same colour. A paint tool recolours the selected pixel and every pixel reachable from it by such joins. All other pixels keep their colours.

	Read the height h and width w on the first line (1 to 50 each). The next h lines each give w space-separated pixel colours. The last line gives the selected row, selected column and replacement colour, in that order. Rows start at 0 at the top, and columns start at 0 at the left. The selection is inside the image. All colours are integers from 0 to 65,535 inclusive.

	Print the resulting image in h lines, with the w colours on each line separated by spaces.`,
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
		prompt: `In an encoded message, a lowercase letter stands for itself. A positive integer followed by square brackets repeats everything inside those brackets that many times. Repetitions can contain further repetitions. For example, 2[z]x stands for zzx.

	Read one line of 1 to 30 characters containing only lowercase English letters, decimal digits and square brackets. Every count is between 1 and 300 inclusive, and occurs immediately before its opening bracket. Brackets match and the message is valid. The decoded message contains at most 10,000 letters.

	Print the decoded message on one line, without spaces or brackets.`,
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
		prompt: 'Starting at zero, each move adds either a or b to your total. You may use each move any number of times, including zero. Can you finish on exactly c?\n\nRead three space-separated integers a, b and c on one line. Both move sizes are between 1 and 100 inclusive. The target c is between 1 and 10,000 inclusive. Print Yes if the target can be reached, or No otherwise.',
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
		prompt: 'Put a plus or minus sign before every number in a sequence, keeping the numbers in their original order. Count the sign assignments that give the target total. Two assignments differ if a sign differs at any position, even on a zero.\n\nThe first line contains n and the target. The second line contains n space-separated nonnegative integers. There are 1 to 20 numbers. Each number is at most 1,000, their sum is at most 1,000, and the target lies between −1,000 and 1,000 inclusive. Print the number of matching assignments.',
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
		prompt: 'A board contains zeros and ones. Choose a cell to toggle it and every cell touching it along an edge. Each toggled zero becomes one and each toggled one becomes zero. Find the fewest moves needed to leave only zeros.\n\nRead the row count and column count on the first line. Both are between 1 and 3 inclusive. Each following line contains one row of space-separated zeros and ones. Print the minimum move count, or −1 if no sequence clears the board.',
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
