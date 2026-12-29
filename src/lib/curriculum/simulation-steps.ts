import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

interface Step {
	id: string;
	title: string;
	skill: string;
	prompt: string;
	input: string;
	output: string;
	constraints?: string;
	example: [input: string, output: string, explanation: string];
	publishedSample?: [input: string, output: string];
	tests: [input: string, output: string][];
	hints: string[];
	rubric: string[];
	relatedYear: number;
	adaptedFrom?: { label: string; url: string };
}

const stepsByTopic: Record<string, Step[]> = {
	'ordered-state': [
		{
			id: 'numbered-dial', title: 'Numbered dial', skill: 'Wrap a position in either direction',
			prompt: "A dial is numbered clockwise from `1` to `n`. One clockwise click from `n` reaches `1`, and one anticlockwise click from `1` reaches `n`. Find the number under the pointer after the specified turn.",
			input: "One line contains three space-separated integers `n`, `s` and `k`, giving the dial size, the starting number and the signed number of clicks. Positive clicks are clockwise, negative clicks are anticlockwise, and zero means no movement.",
			output: "Print the final number under the pointer.",
			constraints: `- \`1 ≤ n ≤ 100\`
- \`1 ≤ s ≤ n\`
- \`−1,000 ≤ k ≤ 1,000\``,
			example: ['5 2 -3', '4', 'From 2, the three anticlockwise clicks visit 1, 5 and 4.'],
			tests: [['1 1 -1000', '1'], ['7 7 1', '1'], ['11 1 -1', '11'], ['8 6 0', '6'], ['6 4 18', '4'], ['9 8 -23', '3'], ['100 99 504', '3']],
			hints: ['What follows 1 when the pointer moves anticlockwise?', 'Where does one complete turn leave the pointer?'],
			rubric: ['Starts at the supplied number', 'Handles crossings in both directions and a whole turn'], relatedYear: 2018
		},
		{
			id: 'counter-queue', title: 'The counter queue', skill: 'Serve arrivals in their original order',
			prompt: `A service counter starts with an empty queue. Process these events in order.

- \`ADD name\` puts a person at the back. Different people may have the same name.
- \`CALL\` serves and removes the person at the front. It has no effect when the queue is empty.`,
			input: "The first line contains the number of events `n`. The next `n` lines contain one event each. Each name is a single uppercase word.",
			output: "Print the names of everyone served, in order, separated by spaces on one line. Print `NONE` if nobody was served.",
			constraints: "`1 ≤ n ≤ 100`",
			example: ['6\nADD MIA\nADD RAVI\nCALL\nADD BO\nCALL\nCALL', 'MIA RAVI BO', 'The first call serves MIA. BO joins behind RAVI, so the last two calls serve RAVI and then BO.'],
			tests: [
				['1\nCALL', 'NONE'], ['2\nADD AL\nADD JO', 'NONE'], ['3\nCALL\nADD BEA\nCALL', 'BEA'],
				['4\nADD JO\nADD JO\nCALL\nCALL', 'JO JO'], ['5\nADD Z\nCALL\nCALL\nADD A\nCALL', 'Z A'],
				['4\nADD Z\nADD A\nADD H\nCALL', 'Z'], ['4\nADD CALL\nADD ADD\nCALL\nCALL', 'CALL ADD']
			],
			hints: ['When a new name arrives, which end of the queue changes?', 'Can a CALL when nobody is waiting affect a later arrival?'],
			rubric: ['Serves from the front and adds to the back', 'Preserves repeated names and ignores empty calls'], relatedYear: 2016
		},
		{
			id: 'queue-in-ticks', title: 'Queue at the School', skill: 'Swap neighbouring pairs simultaneously',
			prompt: "Everyone in a queue holds either a blue or a green ticket. At each bell, every adjacent pair with a blue ticket in front of a green ticket swaps places. Use the queue just before the bell to decide all swaps, then apply them simultaneously. Each person moves at most one place per bell.",
			input: "The first line contains the queue length `n` and the number of bells `t`, separated by a space. The second line contains exactly `n` characters, each `B` for blue or `G` for green. The front of the queue is at the left.",
			output: "Print the final queue as one string of `B`s and `G`s, with the front at the left.",
			constraints: "`1 ≤ n, t ≤ 50`",
			example: ['4 2\nBBGG', 'GBGB', 'Only the middle pair swaps at bell 1. At bell 2, the two `BG` pairs swap together.\n\n```text\nInitially  B B G G\nBell 1     B G B G\nBell 2     G B G B\n```'],
			publishedSample: ['5 1\nBGGBG', 'GBGGB'],
			tests: [['1 10\nG', 'G'], ['3 1\nBGG', 'GBG'], ['3 1\nBBG', 'BGB'], ['4 1\nBGBG', 'GBGB'], ['4 50\nBBGG', 'GGBB'], ['4 2\nGGBB', 'GGBB']],
			hints: ['Which pairs have BG before the bell?', 'Check whether a ticket in your result has moved twice during the same bell.'],
			rubric: ['Evaluates each bell from the previous queue', 'Runs the stated number of bells'],
			relatedYear: 2017, adaptedFrom: { label: 'Codeforces 266B · Queue at the School', url: 'https://codeforces.com/problemset/problem/266/B' }
		},
		{
			id: 'cut-and-deal', title: 'Cut and deal', skill: 'Rotate a shrinking deck',
			prompt: "Before dealing a card, move the top card to the bottom `k` times, then remove the top card. Repeat this procedure with the remaining deck until it is empty. Use the same value of `k` each time.",
			input: "The first line contains between 1 and 26 distinct uppercase letters, one per card, with the top card first. The second line contains `k`.",
			output: "Print the letters in the order the cards are dealt, without spaces.",
			constraints: "`0 ≤ k ≤ 100`",
			example: ['ABCDE\n2', 'CAEBD', 'Two cuts change ABCDE to CDEAB. Deal C. Two more cuts change DEAB to ABDE, so deal A next.'],
			tests: [['Z\n100', 'Z'], ['AGFD\n0', 'AGFD'], ['ABC\n1', 'BAC'], ['ABCD\n4', 'ACDB'], ['XYZ\n10', 'YZX'], ['ABCDE\n3', 'DCEBA']],
			hints: ['After a card leaves, which card is on top?', 'What does a full rotation do when only two cards remain?'],
			rubric: ['Keeps the current order between deals', 'Continues correctly down to one card'], relatedYear: 2026
		}
	],
	'rules-and-ties': [
		{
			id: 'quarter-turn-log', title: 'Quarter turns', skill: 'Update a heading after each turn',
			prompt: "A signpost can point north, east, south or west. Each `R` turns it a quarter turn clockwise, and each `L` turns it a quarter turn anticlockwise. Record the direction after each turn.",
			input: "The first line contains the starting direction as `N`, `E`, `S` or `W`. The second line contains between 1 and 100 turn commands as a string of `L`s and `R`s.",
			output: "Print the recorded directions in one string of `N`, `E`, `S` and `W`, with no spaces. The starting direction is only printed if a turn produces it.",
			example: ['W\nRRLLL', 'NENWS', 'From west, the two right turns point north then east. The three left turns point north, west and south.'],
			tests: [['N\nL', 'W'], ['S\nR', 'W'], ['E\nRRRR', 'SWNE'], ['W\nLLLL', 'SENW'], ['S\nLRLR', 'ESES']],
			hints: ['Put the four compass directions in clockwise order. Which one follows W?', 'Does the output include the direction before the first turn?'],
			rubric: ['Changes the current heading for each command', 'Prints all headings in order after their turns'], relatedYear: 2019
		},
		{
			id: 'shortest-checkout', title: 'Choose a checkout', skill: 'Resolve a tie in a fixed order',
			prompt: "Each shopper joins the shortest of checkout queues `A`, `B` and `C`. If several queues tie for shortest, the shopper chooses the first of them in a given priority order. The chosen queue grows immediately. Nobody leaves during the arrivals.",
			input: `- Line 1 contains the three initial queue lengths, in \`A\`, \`B\`, \`C\` order, separated by spaces.
- Line 2 contains the three letters once each, with the highest priority first.
- Line 3 contains the number of shoppers \`n\`.`,
			output: "Print the `n` choices in arrival order as a string of checkout letters with no spaces.",
			constraints: `- Each initial queue length is an integer from \`0\` to \`100\`.
- \`1 ≤ n ≤ 100\``,
			example: ['2 1 1\nCAB\n4', 'CBCA', 'B and C tie at 1, so C gets the first shopper. B is now shortest. All three then tie at 2, so C goes next; A wins the following tie with B.'],
			tests: [['0 0 0\nABC\n4', 'ABCA'], ['0 0 0\nCBA\n6', 'CBACBA'], ['2 7 5\nBAC\n2', 'AA'], ['1 0 0\nACB\n1', 'C'], ['2 2 1\nBCA\n2', 'CB'], ['1 0 4\nBAC\n4', 'BBAB']],
			hints: ['Which queues are eligible before priority is considered?', 'When does this shopper count towards the queue length?'],
			rubric: ['Checks priority only among the shortest queues', 'Updates the chosen length before the next arrival'], relatedYear: 2025
		}
	],
	'grid-rules': [
		{
			id: 'courier-returns', title: 'Robot Return to Origin', skill: 'Track horizontal and vertical movement separately',
			prompt: "A courier starts at a depot on an unbounded square grid. Each move is one square in a fixed direction. The direction does not depend on the previous move. Decide whether the courier ends at the depot.",
			input: "One string of 1 to 20,000 move letters. Each is `U` (up), `D` (down), `L` (left) or `R` (right).",
			output: "Print `YES` if the courier is back at the depot after the last move, or `NO` otherwise.",
			example: ['RULDLR', 'YES', 'RU takes the courier one block right and one up. LD brings them home. The last two moves go one block left and straight back.'],
			publishedSample: ['UD', 'YES'],
			tests: [['D', 'NO'], ['LR', 'YES'], ['UURRDDL', 'NO'], ['LLRRDDUU', 'YES'], ['RRDD', 'NO'], ['U'.repeat(10000) + 'D'.repeat(10000), 'YES']],
			hints: ['Which moves affect the horizontal position?', 'Can the courier finish at the starting height but on a different block?'],
			rubric: ['Uses fixed map directions', 'Checks both coordinates after the final move'],
			relatedYear: 2019, adaptedFrom: { label: 'LeetCode 657 · Robot Return to Origin', url: 'https://leetcode.com/problems/robot-return-to-origin/' }
		},
		{
			id: 'open-neighbours', title: 'Open neighbours', skill: 'Check the four edges around one tile',
			prompt: "On a rectangular board, count the open cells that share an edge with the starting cell `S`. A cell diagonally adjacent to `S` does not count, and there are no cells outside the board.",
			input: "The first line contains the height `h` and width `w`, separated by a space. The next `h` lines are the rows from top to bottom, each with `w` characters. A dot `.` is an open cell, `#` is a wall, and exactly one cell is `S`.",
			output: "Print the number of open neighbours of `S`.",
			constraints: "`1 ≤ h, w ≤ 50`",
			example: ['3 4\n..#.\n.S..\n.#..', '3', 'S has open tiles just above, to its left and to its right. Below it is a wall.'],
			tests: [['1 1\nS', '0'], ['1 4\nS.#.', '1'], ['3 1\n.\nS\n.', '2'], ['2 2\nS#\n#.', '0'], ['3 3\n...\n.S.\n...', '4'], ['2 3\n..S\n...', '2']],
			hints: ['Which neighbouring squares have the same row or the same column as S?', 'At a corner, how many board positions are you allowed to inspect?'],
			rubric: ['Checks only the four side neighbours', 'Counts open tiles and respects all four edges'], relatedYear: 2016
		},
		{
			id: 'drop-a-column', title: 'Drop a column', skill: 'Compact tiles while preserving their order',
			prompt: "A vertical rack contains letter tiles and empty slots. The tiles all fall as far down as they can without passing each other.",
			input: "One line of 1 to 100 characters showing the rack from top to bottom. A dot `.` is an empty slot and an uppercase letter is a tile.",
			output: "Print a string of the same length showing the rack after the fall, from top to bottom. Use `.` for each remaining empty slot.",
			example: ['A..B.C.', '....ABC', 'C lands in the bottom slot, B rests on C, and A rests on B. The four empty slots are now at the top.'],
			tests: [['.', '.'], ['A', 'A'], ['.....', '.....'], ['CBA', 'CBA'], ['..Z', '..Z'], ['Z..', '..Z'], ['B.A.B.', '...BAB']],
			hints: ['Which two things stay the same when all the tiles fall?', 'If the rack has six slots and two tiles, where are its empty slots?'],
			rubric: ['Preserves tile order and duplicates', 'Leaves the correct number of empty slots at the top'], relatedYear: 2009
		},
		{
			id: 'one-ink-tick', title: 'One tick of ink', skill: 'Read neighbours before changing the board',
			prompt: "Ink spreads across a rectangular sheet in ticks. In one tick, every dry cell that shares an edge with a cell already wet turns wet. All changes happen simultaneously, and cells that were wet stay wet.",
			input: "The first line contains space-separated height `h` and width `w`. The next `h` lines each contain `w` characters, with `W` for wet and `.` for dry.",
			output: "Print the `h` rows after exactly one tick, in the same order and using the same symbols. Omit the dimensions.",
			constraints: "`1 ≤ h, w ≤ 50`",
			example: ['2 4\nW...\n...W', 'WW.W\nW.WW', 'The top-left W reaches one cell right and one down. The bottom-right W reaches one left and one up. Each newly wet cell must wait until the next tick to spread.'],
			tests: [['1 1\n.', '.'], ['1 1\nW', 'W'], ['1 6\nW.....', 'WW....'], ['1 5\n....W', '...WW'], ['3 3\n...\n.W.\n...', '.W.\nWWW\n.W.'], ['2 3\nWWW\nWWW', 'WWW\nWWW'], ['2 3\n...\n...', '...\n...']],
			hints: ['Which cells were already wet before any changes?', 'How far can a single drop travel in one tick?'],
			rubric: ['Spreads across shared edges only', 'Uses the starting board for every cell'], relatedYear: 2009
		}
	],
	'nested-input': [
		{
			id: 'deepest-brackets', title: 'Maximum Nesting Depth of the Parentheses', skill: 'Count how many pairs are open at once',
			prompt: "The nesting depth at a position is the number of opening brackets that have been read but whose closing brackets have yet to be read. Find the greatest such depth. Treat digits and operators as ordinary characters.",
			input: "One line of 1 to 100 characters consisting of decimal digits, `+`, `-`, `*`, `/`, `(` and `)`. The brackets are balanced.",
			output: "Print the maximum nesting depth. A line with no brackets has depth `0`.",
			example: ['(8+(6*(4)))/(3)', '3', 'Three pairs are open around 4. All three have closed before the final pair around 3 begins.'],
			publishedSample: ['(1+(2*3)+((8)/4))+1', '3'],
			tests: [['24+7', '0'], ['()', '1'], ['(3)+(6)-(2)', '1'], ['((((8))))', '4'], ['7+(4)*((1)+(2))', '2'], ['((4))+((7/(9)))', '3'], ['('.repeat(50) + ')'.repeat(50), '50']],
			hints: ['What happens to the number of open pairs at a digit?', 'After a closing bracket, which number do you still need to remember?'],
			rubric: ['Counts open pairs at each position', 'Remembers the maximum across sibling groups'],
			relatedYear: 2024, adaptedFrom: { label: 'LeetCode 1614 · Maximum Nesting Depth of the Parentheses', url: 'https://leetcode.com/problems/maximum-nesting-depth-of-the-parentheses/' }
		},
		{
			id: 'partner-bracket', title: 'Find the partner', skill: 'Distinguish an inner closing bracket from its parent’s',
			prompt: "Match each opening square bracket with the closing bracket that ends the same group. A nested group must close before its containing group. Find the closing bracket that matches a specified opening bracket.",
			input: "The first line is a balanced string with 2 to 1,000 characters, each an uppercase letter or square bracket. The second line gives the position of an opening bracket. The first character is position `1` and letters count towards positions.",
			output: "Print the one-based position of the matching closing bracket.",
			example: ['[A[B]C][D]\n1', '7', 'The bracket at position 5 closes the group around B. Position 7 closes the group that began at position 1.'],
			tests: [['[]\n1', '2'], ['[[]]\n2', '3'], ['[[]]\n1', '4'], ['AA[B]C[D]\n7', '9'], ['[[A][BCD]]\n5', '9'], ['AB[[C]][D]\n3', '7']],
			hints: ['If another pair opens inside the chosen one, which must close first?', 'Which positions count when you pass a letter?'],
			rubric: ['Matches the requested opening bracket', 'Reports its closing position using one-based character positions'], relatedYear: 2024
		}
	],
	'repeat-state': [
		{
			id: 'follow-the-notes', title: 'Follow the notes', skill: 'Spot the first return to a visited position',
			prompt: "Each locker holds a note giving the locker to visit next. Start at the specified locker and follow the notes until you first reach a locker you have already visited. The starting locker counts as visited before any move is made.",
			input: "The first line contains the number of lockers `n` and the starting locker `s`. The second line has `n` space-separated integers. The integer at position `i` gives the destination written in locker `i`.",
			output: "Print two space-separated integers, the first repeated locker and the number of moves made to reach it.",
			constraints: `- \`1 ≤ n ≤ 100\`
- Lockers are numbered from \`1\` to \`n\`. The starting locker and all destinations are valid locker numbers.`,
			example: ['5 1\n3 2 4 5 4', '4 4', 'Starting at 1 takes zero moves. Four moves visit 3, 4, 5 and 4. This second visit to 4 ends the walk.'],
			tests: [['1 1\n1', '1 1'], ['4 3\n2 3 4 1', '3 4'], ['4 2\n1 3 4 4', '4 3'], ['5 5\n3 3 2 1 1', '3 4'], ['3 2\n2 2 1', '2 1'], ['6 1\n2 3 4 5 6 4', '4 6']],
			hints: ['Which locker has already been visited before the first move?', 'Does the repeated locker have to be the first locker?'],
			rubric: ['Records the starting locker and every later visit', 'Counts the move that reaches a locker for the second time'], relatedYear: 2014
		},
		{
			id: 'two-step-dial', title: 'Two-step dial', skill: 'Recognise a cycle in position and turn',
			prompt: "A dial has `n` positions numbered clockwise from `0` to `n − 1`. Start at `0` and take alternating clockwise turns of `a` clicks and `b` clicks, beginning with the `a` turn. The two turn types are distinct even if their lengths are the same. Find the first return to position `0` with the `a` turn due next.",
			input: "One line contains the space-separated integers `n`, `a` and `b`.",
			output: "Print the number of turns taken to reach the starting state again. Count each turn even if it moves the pointer by zero clicks.",
			constraints: `- \`1 ≤ n ≤ 100\`
- \`0 ≤ a, b ≤ 100\``,
			example: ['5 0 2', '10', 'The first turn leaves the pointer at 0, but the b-turn is due. After each pair of turns the pointer is at 2, 4, 1, 3 and finally 0, where the a-turn is due again.'],
			tests: [['1 0 0', '2'], ['6 1 2', '4'], ['8 3 5', '2'], ['7 1 1', '14'], ['6 2 2', '6'], ['9 9 3', '6'], ['100 100 1', '200']],
			hints: ['After an odd number of turns, which turn comes next?', 'At which moments can both parts of the starting state match?'],
			rubric: ['Includes the next turn in the state', 'Counts turns around a complete cycle including zero-size turns'], relatedYear: 2020
		},
		{
			id: 'repeating-route', title: 'Robot Bounded In Circle', skill: 'Decide whether repeated commands stay within a bounded area',
			prompt: `A floor sweeper starts on an unbounded square grid, pointing north. It repeats the same tape of instructions forever, keeping its current position and direction between repetitions.

- \`G\` moves it one square in the direction it faces.
- \`L\` turns it a quarter turn anticlockwise.
- \`R\` turns it a quarter turn clockwise.

Decide whether its distance from the starting point remains bounded over the entire route.`,
			input: "One string of 1 to 100 instructions, each `G`, `L` or `R`.",
			output: "Print `YES` if there is a fixed distance beyond which the sweeper never travels, or `NO` otherwise.",
			example: ['GGR', 'YES', 'The first pass takes the sweeper two squares north and turns it east. The next three passes draw the other three sides of a square; it then repeats that square.'],
			publishedSample: ['GL', 'YES'],
			tests: [['L', 'YES'], ['GGG', 'NO'], ['GLRG', 'NO'], ['GGLL', 'YES'], ['GRGRGRGR', 'YES'], ['GRRRR', 'NO'], ['LLGLL', 'NO'], ['GLG', 'YES']],
			hints: ['At the end of one pass, what determines the direction of the next pass?', 'If each pass changes your heading, how many passes could bring that heading back?'],
			rubric: ['Keeps both position and heading between passes', 'Recognises when successive passes move further away'],
			relatedYear: 2019, adaptedFrom: { label: 'LeetCode 1041 · Robot Bounded In Circle', url: 'https://leetcode.com/problems/robot-bounded-in-circle/' }
		}
	]
};

export const simulationStepIds: Record<string, string[]> = Object.fromEntries(
	Object.entries(stepsByTopic).map(([topic, steps]) => [topic, steps.map((step) => step.id)])
);

export const simulationSteps: PracticeQuestion[] = Object.entries(stepsByTopic).flatMap(([topic, steps]) =>
	steps.map(({ example: [input, output, explanation], publishedSample, tests, relatedYear, adaptedFrom, ...step }) => {
		const source = paperReference(relatedYear, 'Q2(a)');
		return {
			...step,
			unitId: topic === 'nested-input' ? 'parsing' : 'state-simulation',
			difficulty: 'Core' as const,
			marks: step.rubric.length,
			sourceRefs: [
				...(adaptedFrom ? [{ label: `Adapted from ${adaptedFrom.label}`, url: adaptedFrom.url }] : []),
				{ ...source, label: `Related problem · ${source.label}` }
			],
			examples: [
				{ input, output, explanation },
				...(publishedSample ? [{ input: publishedSample[0], output: publishedSample[1] }] : [])
			],
			tests: tests.map(([input, output]) => ({ input, output }))
		};
	})
);
