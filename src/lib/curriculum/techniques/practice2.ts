import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

export const practice2: PracticeQuestion[] = [
	{
		id: 'parity-switches',
		unitId: 'state-simulation',
		title: 'Parity switches',
		skill: 'Resume a walk using the history of each exit',
		adaptive: { skillId: 'ordered-state', role: 'application', context: 'station-exit-counters' },
		marks: 6,
		difficulty: 'Core',
		prompt: `A tram travels between stations labelled with capital letters. Each exit leads to one station. Its counter records departures through that exit, including test runs. A light shows \`1\` for an odd count and \`0\` for an even count. Only the lights are visible.

At the current station, the visit number is one more than the sum of its exit counters. Choose an exit as follows.

- On an odd visit, take the first exit in alphabetical order of destination.
- On an even visit, find the first exit in that order whose light is \`1\`. Take the exit immediately after it. If the lit exit is last, take that exit itself.

Increase the chosen counter by one, then move to the destination. A return trip uses a separate counter. After \`M\` moves, find where the tram is, where it would go next and which lights are on.`,
		input: `The first line contains \`N S M\` separated by spaces. There are \`N\` stations named with the first \`N\` uppercase English letters. The tram starts at station \`S\` and makes \`M\` moves.

The next \`N\` lines describe the stations in alphabetical order. Each line gives the exit destinations in alphabetical order as one word, a space and a string of \`0\`s and \`1\`s giving the initial lights in the same order.`,
		output: `On the first line print the current station and the next destination separated by a space. Leave that next move unplayed.

Then print one string of lights per station on \`N\` further lines, in the same station and exit order as the input.`,
		constraints: `- \`2 ≤ N ≤ 26\` and \`0 ≤ M ≤ 100,000\`.
- Each station has at least one exit. Its destinations are distinct stations other than itself. Exits can be one-way.
- The initial lights can be any pattern. Test runs can use exits independently of the normal rules.`,
		hints: [
			'What can the number of lit exits tell you about the sum of all the exit counts?',
			'On a departure, which single light changes? Keep the panels of the two stations separate.'
		],
		rubric: [
			'Recover the visit parity from the current station’s lights.',
			'Apply the correct exit rule, including a first lit exit in last position.',
			'Update exactly one counter per move and report the next choice without taking it.'
		],
		sourceRefs: [paperReference(2020, 'Q2(a)'), paperReference(2020, 'Q2(c)')],
		examples: [
			{
				input: '4 A 4\nBCD 110\nA 0\nA 0\nA 0',
				output: 'A B\n011\n1\n0\n1',
				explanation: 'At A two lights are on, so the previous departure count is even. The tram takes the first exit to B, leaving `010` at A. It returns to A. The first lit exit now leads to C, so it takes the following exit to D, leaving `011`. D sends it back to A. The next exit would lead to B. Both return trips turned on a light.'
			},
			{
				input: '3 B 0\nB 0\nAC 01\nA 1',
				output: 'B C\n0\n01\n1',
				explanation: 'At B the only lit exit leads to C. It is last, so the next move would take it. With zero moves, every light stays as given.'
			}
		],
		tests: [
			{ input: '2 B 0\nB 0\nA 0', output: 'B A\n0\n0' },
			{ input: '2 A 1\nB 1\nA 1', output: 'B A\n0\n1' },
			{ input: '3 A 11\nBC 00\nAC 01\nAB 11', output: 'B A\n00\n11\n11' },
			{ input: '4 C 6\nBC 10\nAD 11\nABD 111\nB 1', output: 'D B\n01\n00\n001\n1' },
			{ input: '5 C 3\nBCE 111\nC 1\nAE 01\nA 0\nBD 11', output: 'C A\n111\n0\n00\n0\n01' },
			{ input: '6 F 65\nBCDEF 11001\nCD 00\nDF 01\nABCE 1010\nADF 110\nABDE 1111', output: 'D A\n01110\n00\n01\n0110\n101\n0100' },
			{
				input: '26 Z 100000\n' + [...'BCDEFGHIJKLMNOPQRSTUVWXYZA'].map((s) => s + ' 0').join('\n'),
				output: 'D E\n1\n1\n1\n' + '0\n'.repeat(22) + '1'
			}
		]
	},
	{
		id: 'drifting-trail',
		unitId: 'state-simulation',
		title: 'Drifting trail',
		skill: 'Recognise a repeated walk even when its position has shifted',
		adaptive: { skillId: 'repeat-state', role: 'transfer', context: 'moving-trail-with-expiry' },
		marks: 8,
		difficulty: 'Stretch',
		prompt: `A robot starts at \`(0,0)\` facing north on an infinite square grid with no marks. East increases \`x\` and north increases \`y\`. Its tape repeats from the first letter after the last.

For each move, use the next tape letter.

1. Turn left by 90° for \`L\`, right by 90° for \`R\` or keep facing the same way for \`F\`.
2. If the square ahead is marked, turn right by 90° and try again. Stop if all four directions are blocked.
3. Move one square in the first clear direction, keeping that heading. Mark the square just left, then erase any mark whose lifetime has ended.

A mark lasts for \`T\` completed moves **including the move that made it**. For example, if \`T = 4\`, the first mark can block move 4 and disappears at the end of move 4.

Compare the initial state at time 0 and the states after each completed move. A state repeats when all three conditions hold.

- The robot faces the same compass direction.
- The same position on the tape comes next, even if several positions contain the same letter.
- The two states have equally many marks. From oldest to newest, the offsets of those marks from the robot agree in both states.

Find the first repeat or report that the robot stops.`,
		input: 'One line contains the integer lifetime `T` and the tape, separated by a space.',
		output: `If the robot stops, print \`STOP m\` where \`m\` is the number of successful moves.

Otherwise print \`REPEAT a b dx dy\`. Time \`b\` is the earliest time matching an earlier time \`a\`. The displacement \`dx dy\` is the robot’s position at \`b\` minus its position at \`a\`. Print one line with single spaces between fields.`,
		constraints: `- \`1 ≤ T ≤ 64\`. The tape consists of 1 to 12 letters from \`F\`, \`L\` and \`R\`.
- A stop or repeat is guaranteed after at most 2,000 successful moves.`,
		hints: [
			'Describe each mark by its coordinates relative to the robot. Which order preserves the ages?',
			'After erasing expired marks, record the time and absolute position of each new state. Remember to compare against time zero.'
		],
		rubric: [
			'Use the successful retry heading and expire marks after moving.',
			'Compare headings, tape positions and the full age-ordered trail up to translation.',
			'Report a blocked move or the earliest repeated state with its time and displacement.'
		],
		sourceRefs: [paperReference(2019, 'Q2(d)')],
		examples: [
			{
				input: '2 F',
				output: 'REPEAT 1 2 0 1',
				explanation: 'At time 1 the robot is at `(0,1)` with one mark directly behind it. At time 2 it is at `(0,2)` and the first mark has vanished. Again it faces north with just one fresh mark behind it and the same instruction next. Time 0 had no marks.'
			},
			{
				input: '12 RF',
				output: 'STOP 8',
				explanation: 'The first six moves go east twice, south twice and west twice. Move 7 reaches `(0,-1)`. Move 8 faces the marked origin, so the robot turns right and reaches `(1,-1)`. Its four neighbours are all marked.'
			}
		],
		tests: [
			{ input: '1 L', output: 'REPEAT 0 4 0 0' },
			{ input: '1 FF', output: 'REPEAT 0 2 0 2' },
			{ input: '3 L', output: 'REPEAT 2 6 0 0' },
			{ input: '4 L', output: 'REPEAT 3 9 0 0' },
			{ input: '4 LR', output: 'REPEAT 3 5 -1 1' },
			{ input: '8 FL', output: 'REPEAT 7 63 0 0' },
			{ input: '64 FLRLL', output: 'STOP 17' },
			{ input: '64 FRFRRLLLFLRF', output: 'STOP 53' },
			{ input: '47 RRRLFFLRLRFR', output: 'REPEAT 49 145 0 0' },
			{ input: '49 LFFLRFLRFLFR', output: 'REPEAT 48 1584 0 0' }
		]
	},
	{
		id: 'triangle-patrol',
		unitId: 'state-simulation',
		title: 'Triangle patrol',
		skill: 'Track two positions on a changing outer perimeter',
		adaptive: { skillId: 'grid-rules', role: 'transfer', context: 'clockwise-triangle-patrol' },
		marks: 10,
		difficulty: 'Stretch',
		prompt: `Red and Blue patrol the edge of a growing patch of filled triangles. Each flag stands on one unit edge. Both flags may stand on the same edge.

The infinite grid consists of equilateral triangles. Increasing \`x\` by one moves a vertex one unit right. Increasing \`y\` by one moves it one unit up and right, at 60° to the horizontal. For each integer pair \`(x,y)\`, the two triangles \`ABC\` and \`BCD\` have the corners shown.

\`\`\`text
    C-------D
   / \\     /
  /   \\   /
 /     \\ /
A-------B

A = (x,y)     B = (x+1,y)
C = (x,y+1)   D = (x+1,y+1)
\`\`\`

An empty triangle is outside if it can reach arbitrarily far by crossing shared sides between empty triangles. Touching at a vertex gives no passage. The outer perimeter consists of edges between filled triangles and outside triangles. Follow it clockwise with the filled patch on your right. Each unit edge counts separately, even along a straight line.

Initially only \`ABC\` for \`(x,y) = (0,0)\` is filled. Both flags start on \`A → C\`. The first clockwise step would reach \`C → B\`.

Red and Blue take turns, starting with Red. Each turn has a distance \`k\`. Carry out these actions in order.

1. Remember the active flag’s starting edge. Move that flag \`k\` edges clockwise around the current perimeter, going round as often as needed.
2. Fill the outside triangle across the **starting** edge.
3. Check both flags. Any flag whose edge has left the outer perimeter moves to the clockwise edge starting at the highest perimeter vertex, choosing the leftmost in a tie. That vertex has the greatest \`y\`, then the smallest \`x\`.

Find the final perimeter length and both flag positions.`,
		input: 'Line one gives the number of turns `N`. Line two gives the `N` nonnegative integer distances in turn order, separated by spaces.',
		output: `Print the outer perimeter length on the first line. Print Red’s edge on the second line and Blue’s edge on the third.

For each edge print four space-separated integers \`x1 y1 x2 y2\`, giving its start and end vertices in clockwise order.`,
		constraints: '`1 ≤ N ≤ 64` and `0 ≤ k ≤ 1,000,000,000` on each turn.',
		hints: [
			'Represent a position by the two endpoints of a directed edge. What changes after a whole lap?',
			'You can recover the outside by visiting empty triangles from a frame around the patch. Orient the sides of each filled triangle clockwise and keep only those facing the outside.',
			'Match the end of one outside edge to the start of the next. After a fill, an entire section of the old perimeter can disappear around a newly enclosed pocket.'
		],
		rubric: [
			'Count clockwise unit steps on the perimeter before the fill.',
			'Fill across the starting edge and exclude edges facing enclosed empty cells.',
			'Check both flags after every fill and reset displaced flags at the correct vertex.',
			'Report both directed edges in the required order.'
		],
		sourceRefs: [paperReference(2021, 'Q2(a)')],
		examples: [
			{
				input: '1\n1',
				output: '4\n0 1 1 0\n-1 1 0 1',
				explanation: 'Red moves from `A → C` to `C → B`. Filling across `A → C` adds the vertex `(-1,1)`. Two outer edges replace one, giving four in total. Red stays on `C → B`. Blue has lost its edge and resets at `(-1,1)`, heading to `(0,1)`.'
			},
			{
				input: '2\n3 0',
				output: '5\n-1 2 0 1\n-1 2 0 1',
				explanation: 'Red makes a full lap. The fill removes the edge under both flags, so they reset together on the new top edge. Blue moves zero steps and fills above that edge. Both flags reset again, this time at `(-1,2)`.'
			}
		],
		tests: [
			{ input: '1\n0', output: '4\n-1 1 0 1\n-1 1 0 1' },
			{ input: '1\n2', output: '4\n1 0 0 0\n-1 1 0 1' },
			{ input: '2\n1 1', output: '5\n0 1 1 0\n0 1 1 0' },
			{ input: '3\n1 1 1', output: '6\n1 0 0 0\n-1 2 0 1' },
			{ input: '4\n4 9 7 9', output: '7\n0 0 -1 1\n1 0 0 0' },
			{ input: '8\n1 0 2 4 0 7 5 3', output: '11\n0 0 -1 0\n0 3 0 2' },
			{ input: '11\n1 7 3 7 2 0 2 4 6 1 1', output: '11\n-2 3 -1 3\n1 0 1 -1' },
			{ input: '64\n' + Array(64).fill('1000000000').join(' '), output: '36\n0 -1 -1 0\n1 -2 0 -1' }
		]
	},
	{
		id: 'three-stamps',
		unitId: 'state-simulation',
		title: 'Three stamps',
		skill: 'Count distinct prints and decide when a third piece must bridge the others',
		adaptive: { skillId: 'grid-rules', role: 'transfer', context: 'three-stamp-connectivity' },
		marks: 8,
		difficulty: 'Stretch',
		prompt: `Use three stamps A, B and C once each on an infinite square grid. A stamp inks the cells marked \`#\`. Its other cells are transparent. Slide each stamp by any whole number of rows and columns, keeping its original orientation. No cell may receive ink twice.

Two stamps touch if a cell inked by one shares a side with a cell inked by the other. The finished print must be connected, so it must be possible to travel between any two inked cells by crossing shared sides of inked cells. A and B may be apart if C touches both.

Two prints are the same if sliding one makes all its inked cells match the other. Ignore which stamp supplied each cell. Rotations and reflections are separate unless a slide alone makes the prints match.

Count the different connected prints. Also count how many **require** C to bridge A and B. A print requires this if there is no way to produce that same print with A touching B.`,
		input: `The input describes A, B and C in order, with no blank lines. Each description starts with its height \`H\` and width \`W\` separated by a space. Each of the next \`H\` lines contains \`W\` characters, using \`#\` for ink and \`.\` for transparent cells.`,
		output: 'Print two space-separated integers on one line. Give the total number of different prints first, then the number requiring C as a bridge.',
		constraints: `- For each stamp, \`1 ≤ H, W ≤ 5\`. It inks 1 to 5 cells, all connected by shared sides.
- Stamps may be identical and may have transparent borders.`,
		hints: [
			'If A and B do not touch in a connected print, which stamp must touch A? Try both possible partners for A.',
			'Shift every finished print to the same top row and left column before comparing its occupied cells.',
			'Keep track of every print you can make with A touching B. A second placement with A and B apart cannot make that print require a bridge.'
		],
		rubric: [
			'Include all connected placements without overlap or changes of orientation.',
			'Count a print once across translations and different assignments of inked cells.',
			'Exclude a print from the bridge count whenever any placement allows A and B to touch.'
		],
		sourceRefs: [paperReference(2023, 'Q2(c)')],
		examples: [
			{
				input: '1 1\n#\n1 1\n#\n1 1\n#',
				output: '6 0',
				explanation: 'Three single cells can form a straight line in two directions or a corner in four orientations. In all six prints, A can occupy the middle cell with B next to it. None requires C in the middle.'
			},
			{
				input: '1 1\n#\n1 1\n#\n1 2\n##',
				output: '18 6',
				explanation: 'The two single cells and the horizontal pair make 18 prints, six of which need the pair as a bridge. For instance, in a print with rows `#.`, `##`, `.#`, C must take the middle row. The single cells at opposite ends cannot touch.'
			}
		],
		tests: [
			{ input: '1 1\n#\n1 2\n##\n1 1\n#', output: '18 0' },
			{ input: '1 2\n##\n1 2\n##\n1 2\n##', output: '20 0' },
			{ input: '1 1\n#\n1 1\n#\n2 1\n#\n#', output: '18 6' },
			{ input: '2 2\n#.\n##\n1 2\n##\n2 2\n##\n.#', output: '167 53' },
			{ input: '2 2\n#.\n##\n2 2\n##\n.#\n2 1\n#\n#', output: '167 45' },
			{ input: '2 3\n#.#\n###\n2 3\n###\n.#.\n1 1\n#', output: '225 30' },
			{ input: '2 2\n##\n##\n2 2\n##\n##\n2 3\n#.#\n###', output: '171 63' },
			{ input: '3 3\n#..\n##.\n.##\n5 5\n....#\n....#\n....#\n....#\n....#\n3 3\n.#.\n###\n.#.', output: '463 122' }
		]
	},
	{
		id: 'prefix-families',
		unitId: 'parsing',
		title: 'Prefix families',
		skill: 'Compare the first entries of lists made by different groupings',
		adaptive: { skillId: 'nested-input', role: 'transfer', context: 'grouped-list-prefixes' },
		marks: 8,
		difficulty: 'Stretch',
		prompt: `A recipe describes an endless list of positive integers. Positions start at 1. The three one-letter recipes are the following.

- \`E\` lists the even numbers, starting \`2, 4, 6, 8, …\`
- \`O\` lists the odd numbers, starting \`1, 3, 5, 7, …\`
- \`T\` lists each positive integer as many times as its value, starting \`1, 2, 2, 3, 3, 3, 4, 4, 4, 4, …\`

Given any recipes \`L\` and \`R\`, put them side by side in that order and enclose the pair in parentheses to make a new recipe \`(LR)\`. These are the only ways to make recipes. Letters can repeat. For example, \`((EO)T)\` and \`(E(OT))\` are different recipes with three letters each.

Write \`L[i]\` for the entry at position \`i\` in list \`L\`. The value of \`(LR)\` at position \`i\` is \`R[L[R[i]]]\`. For example, \`(OE)\` starts with \`6\` because \`E[1] = 2\`, \`O[2] = 3\` and \`E[3] = 6\`.

The prefix of a recipe is its first \`K\` entries in order. Count the recipes with at most \`N\` letters whose prefix contains \`X\` at least once. Then count the different prefixes among these recipes. Two prefixes are equal if all \`K\` entries agree, regardless of any later values.`,
		input: 'One line contains three space-separated integers `N K X`, giving the letter limit, prefix length and target value.',
		output: 'Print the number of matching recipes followed by the number of distinct matching prefixes on one line, separated by a space. Print `0 0` if there are no matches.',
		constraints: '`1 ≤ N ≤ 4`, `1 ≤ K ≤ 64` and `1 ≤ X ≤ 3,000,000`. Parentheses do not count as letters.',
		hints: [
			'For each number of letters, try each positive split between the two child recipes. Include each ordering of the children.',
			'An inner lookup may need a position beyond K. Evaluate a recipe at a requested position instead of truncating its children.',
			'Keep the count of matching recipes separate from the set of matching ordered prefixes.'
		],
		rubric: [
			'Generate each ordered grouping and choice of letters once, including shorter recipes.',
			'Compose one-based lookups in the correct order, including the repeated entries of T.',
			'Count each matching recipe once and compare only the first K entries for prefix equality.'
		],
		sourceRefs: [paperReference(2024, 'Q2(c)')],
		examples: [
			{
				input: '2 2 1',
				output: '6 3',
				explanation: 'The prefix `1, 2` comes from `T`, `(OT)` and `(TT)`. The prefix `1, 3` comes from `O` and `(TO)`. The prefix `1, 9` comes from `(OO)` alone. These are all the recipes with a 1 in the first two entries, giving six recipes and three prefixes.'
			},
			{
				input: '1 1 1',
				output: '2 1',
				explanation: 'Both `O` and `T` start with 1. Their second entries differ, but the prefix ends after the first entry.'
			}
		],
		tests: [
			{ input: '1 64 128', output: '1 1' },
			{ input: '2 2 2', output: '5 3' },
			{ input: '3 5 1', output: '22 12' },
			{ input: '3 5 3', output: '19 9' },
			{ input: '4 1 1', output: '102 1' },
			{ input: '4 2 1', output: '102 25' },
			{ input: '4 18 11', output: '30 26' },
			{ input: '4 64 20', output: '22 19' },
			{ input: '4 64 2097152', output: '1 1' },
			{ input: '4 64 3000000', output: '0 0' }
		]
	}
];
