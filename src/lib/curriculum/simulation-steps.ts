import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

interface Step {
	id: string;
	title: string;
	skill: string;
	prompt: string;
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
			prompt: `The numbers on a dial run clockwise from 1 to n. Turning one click clockwise from n reaches 1. Turning one click anticlockwise from 1 reaches n.

Read three space-separated integers on one line: the dial size n (1 to 100), the starting number (1 to n), and the number of clicks (−1,000 to 1,000). Positive clicks go clockwise, negative clicks go anticlockwise. Print the number under the pointer after the turn.`,
			example: ['5 2 -3', '4', 'From 2, the three anticlockwise clicks visit 1, 5 and 4.'],
			tests: [['1 1 -1000', '1'], ['7 7 1', '1'], ['11 1 -1', '11'], ['8 6 0', '6'], ['6 4 18', '4'], ['9 8 -23', '3'], ['100 99 504', '3']],
			hints: ['What follows 1 when the pointer moves anticlockwise?', 'Where does one complete turn leave the pointer?'],
			rubric: ['Starts at the supplied number', 'Handles crossings in both directions and a whole turn'], relatedYear: 2018
		},
		{
			id: 'counter-queue', title: 'The counter queue', skill: 'Serve arrivals in their original order',
			prompt: `An empty counter queue receives two kinds of event. ADD followed by a name puts that person at the back. CALL serves the person at the front. Calling an empty queue does nothing.

Read the number of events (1 to 100) on the first line, followed by one event per line. A name is one uppercase word; names can repeat. Print the names served in order on one line, separated by spaces. If nobody was served, print NONE.`,
			example: ['6\nADD MIA\nADD RAVI\nCALL\nADD BO\nCALL\nCALL', 'MIA RAVI BO', 'The first call serves MIA. BO joins behind RAVI, so the last two calls serve RAVI and then BO.'],
			tests: [['1\nCALL', 'NONE'], ['2\nADD AL\nADD JO', 'NONE'], ['3\nCALL\nADD BEA\nCALL', 'BEA'], ['4\nADD JO\nADD JO\nCALL\nCALL', 'JO JO'], ['5\nADD Z\nCALL\nCALL\nADD A\nCALL', 'Z A'], ['4\nADD Z\nADD A\nADD H\nCALL', 'Z']],
			hints: ['When a new name arrives, which end of the queue changes?', 'Can a CALL when nobody is waiting affect a later arrival?'],
			rubric: ['Serves from the front and adds to the back', 'Preserves repeated names and ignores empty calls'], relatedYear: 2016
		},
		{
			id: 'queue-in-ticks', title: 'Queue at the School', skill: 'Swap neighbouring pairs simultaneously',
			prompt: `People in a queue have blue (B) or green (G) tickets. At a bell, each blue ticket immediately followed by a green ticket trades places with that green ticket. Decide all the swaps from the queue as it was just before the bell. A person can move only one place at a bell.

Read the queue length n and the number of bells t on the first line (each from 1 to 50). The second line gives the n tickets, with the front at the left. Print the final queue as a string of B and G.`,
			example: ['4 2\nBBGG', 'GBGB', 'After the first bell only the middle pair swaps, giving BGBG. The two BG pairs then swap together, giving GBGB.'],
			publishedSample: ['5 1\nBGGBG', 'GBGGB'],
			tests: [['1 10\nG', 'G'], ['3 1\nBGG', 'GBG'], ['3 1\nBBG', 'BGB'], ['4 1\nBGBG', 'GBGB'], ['4 50\nBBGG', 'GGBB'], ['4 2\nGGBB', 'GGBB']],
			hints: ['Which pairs have BG before the bell?', 'Check whether a ticket in your result has moved twice during the same bell.'],
			rubric: ['Evaluates each bell from the previous queue', 'Runs the stated number of bells'],
			relatedYear: 2017, adaptedFrom: { label: 'Codeforces 266B · Queue at the School', url: 'https://codeforces.com/problemset/problem/266/B' }
		},
		{
			id: 'cut-and-deal', title: 'Cut and deal', skill: 'Rotate a shrinking deck',
			prompt: `A deck lies face down. Before each deal, move the top card to the bottom k times. Then remove the top card and record its letter. Continue until the deck is empty; use the same k for every deal.

The first line is a string of 1 to 26 distinct uppercase letters, top card first. The second line gives k, from 0 to 100. Print the letters in the order dealt, without spaces.`,
			example: ['ABCDE\n2', 'CAEBD', 'Two cuts change ABCDE to CDEAB. Deal C. Two more cuts change DEAB to ABDE, so deal A next.'],
			tests: [['Z\n100', 'Z'], ['AGFD\n0', 'AGFD'], ['ABC\n1', 'BAC'], ['ABCD\n4', 'ACDB'], ['XYZ\n10', 'YZX'], ['ABCDE\n3', 'DCEBA']],
			hints: ['After a card leaves, which card is on top?', 'What does a full rotation do when only two cards remain?'],
			rubric: ['Keeps the current order between deals', 'Continues correctly down to one card'], relatedYear: 2026
		}
	],
	'rules-and-ties': [
		{
			id: 'quarter-turn-log', title: 'Quarter turns', skill: 'Update a heading after each turn',
			prompt: `A signpost can point north (N), east (E), south (S) or west (W). Each R turns it a quarter turn clockwise; each L turns it a quarter turn anticlockwise. It stays in the same spot.

Read the starting direction on the first line and a string of 1 to 100 turns on the second. Print the direction immediately after each turn, as one string. Leave out the starting direction.`,
			example: ['W\nRRLLL', 'NENWS', 'From west, the two right turns point north then east. The three left turns point north, west and south.'],
			tests: [['N\nL', 'W'], ['S\nR', 'W'], ['E\nRRRR', 'SWNE'], ['W\nLLLL', 'SENW'], ['S\nLRLR', 'ESES']],
			hints: ['Put the four compass directions in clockwise order. Which one follows W?', 'Does the output include the direction before the first turn?'],
			rubric: ['Changes the current heading for each command', 'Prints all headings in order after their turns'], relatedYear: 2019
		},
		{
			id: 'shortest-checkout', title: 'Choose a checkout', skill: 'Resolve a tie in a fixed order',
			prompt: `Each arriving shopper joins the shortest of checkout queues A, B and C. If two or three queues tie for shortest, choose the first tied queue in the priority order printed on the board. Nobody leaves during the arrivals.

Read three space-separated numbers (0 to 100), giving the initial lengths of A, B and C. The next line contains A, B and C once each, in priority order. The last line gives the number of arrivals (1 to 100). Print the checkout chosen by each arrival as one string of letters.`,
			example: ['2 1 1\nCAB\n4', 'CBCA', 'B and C tie at 1, so C gets the first shopper. B is now shortest. All three then tie at 2, so C goes next; A wins the following tie with B.'],
			tests: [['0 0 0\nABC\n4', 'ABCA'], ['0 0 0\nCBA\n6', 'CBACBA'], ['2 7 5\nBAC\n2', 'AA'], ['1 0 0\nACB\n1', 'C'], ['2 2 1\nBCA\n2', 'CB'], ['1 0 4\nBAC\n4', 'BBAB']],
			hints: ['Which queues are eligible before priority is considered?', 'When does this shopper count towards the queue length?'],
			rubric: ['Checks priority only among the shortest queues', 'Updates the chosen length before the next arrival'], relatedYear: 2025
		}
	],
	'grid-rules': [
		{
			id: 'courier-returns', title: 'Robot Return to Origin', skill: 'Track horizontal and vertical movement separately',
			prompt: `A courier starts at a depot on an endless square street grid. Each letter in the route is a single block of travel. U goes up the map, D down, L left and R right. These directions stay fixed on the map.

Read a single route of 1 to 20,000 letters. Print YES if the final block is the depot and NO otherwise.`,
			example: ['RULDLR', 'YES', 'RU takes the courier one block right and one up. LD brings them home. The last two moves go one block left and straight back.'],
			publishedSample: ['UD', 'YES'],
			tests: [['D', 'NO'], ['LR', 'YES'], ['UURRDDL', 'NO'], ['LLRRDDUU', 'YES'], ['RRDD', 'NO'], ['U'.repeat(10000) + 'D'.repeat(10000), 'YES']],
			hints: ['Which moves affect the horizontal position?', 'Can the courier finish at the starting height but on a different block?'],
			rubric: ['Uses fixed map directions', 'Checks both coordinates after the final move'],
			relatedYear: 2019, adaptedFrom: { label: 'LeetCode 657 · Robot Return to Origin', url: 'https://leetcode.com/problems/robot-return-to-origin/' }
		},
		{
			id: 'open-neighbours', title: 'Open neighbours', skill: 'Check the four edges around one tile',
			prompt: `A tile marked S sits on a rectangular board. Count how many open tiles share a side with S. Open tiles are dots (.) and walls are hashes (#). Diagonals do not share a side. There are no tiles beyond the board.

Read the height and width (each 1 to 50) on the first line, separated by a space. The following lines give the board from top to bottom, one row of characters per line, with exactly one S. Print the count.`,
			example: ['3 4\n..#.\n.S..\n.#..', '3', 'S has open tiles just above, to its left and to its right. Below it is a wall.'],
			tests: [['1 1\nS', '0'], ['1 4\nS.#.', '1'], ['3 1\n.\nS\n.', '2'], ['2 2\nS#\n#.', '0'], ['3 3\n...\n.S.\n...', '4'], ['2 3\n..S\n...', '2']],
			hints: ['Which neighbouring squares have the same row or the same column as S?', 'At a corner, how many board positions are you allowed to inspect?'],
			rubric: ['Checks only the four side neighbours', 'Counts open tiles and respects all four edges'], relatedYear: 2016
		},
		{
			id: 'drop-a-column', title: 'Drop a column', skill: 'Compact tiles while preserving their order',
			prompt: `A vertical rack contains letter tiles and empty slots. All tiles fall as far down as they can. Tiles cannot pass each other.

Read one line of 1 to 100 characters showing the rack from top to bottom. A dot (.) is empty; an uppercase letter is a tile. Print a string of the same length showing the rack after the tiles have fallen, still from top to bottom.`,
			example: ['A..B.C.', '....ABC', 'C lands in the bottom slot, B rests on C, and A rests on B. The four empty slots are now at the top.'],
			tests: [['.', '.'], ['A', 'A'], ['.....', '.....'], ['CBA', 'CBA'], ['..Z', '..Z'], ['Z..', '..Z'], ['B.A.B.', '...BAB']],
			hints: ['Which two things stay the same when all the tiles fall?', 'If the rack has six slots and two tiles, where are its empty slots?'],
			rubric: ['Preserves tile order and duplicates', 'Leaves the correct number of empty slots at the top'], relatedYear: 2009
		},
		{
			id: 'one-ink-tick', title: 'One tick of ink', skill: 'Read neighbours before changing the board',
			prompt: `Ink spreads across a sheet of square cells in ticks. A dry cell turns wet if it shared an edge with a wet cell at the start of the tick. Wet cells stay wet. All the changes for one tick take effect together.

Read the height and width (each 1 to 50) on one line. The next lines give the sheet, with W for wet and a dot (.) for dry. Print the sheet after exactly one tick in the same format, without the dimensions.`,
			example: ['2 4\nW...\n...W', 'WW.W\nW.WW', 'The top-left W reaches one cell right and one down. The bottom-right W reaches one left and one up. Each newly wet cell must wait until the next tick to spread.'],
			tests: [['1 1\n.', '.'], ['1 1\nW', 'W'], ['1 6\nW.....', 'WW....'], ['1 5\n....W', '...WW'], ['3 3\n...\n.W.\n...', '.W.\nWWW\n.W.'], ['2 3\nWWW\nWWW', 'WWW\nWWW'], ['2 3\n...\n...', '...\n...']],
			hints: ['Which cells were already wet before any changes?', 'How far can a single drop travel in one tick?'],
			rubric: ['Spreads across shared edges only', 'Uses the starting board for every cell'], relatedYear: 2009
		}
	],
	'nested-input': [
		{
			id: 'deepest-brackets', title: 'Maximum Nesting Depth of the Parentheses', skill: 'Count how many pairs are open at once',
			prompt: `Read a line of 1 to 100 digits, arithmetic signs (+, -, *, /) and balanced round brackets. A pair is open from its opening bracket until its closing bracket. Print the greatest number of pairs open at the same time. Ignore the values in the expression; if it contains no brackets, print 0.`,
			example: ['(8+(6*(4)))/(3)', '3', 'Three pairs are open around 4. All three have closed before the final pair around 3 begins.'],
			publishedSample: ['(1+(2*3)+((8)/4))+1', '3'],
			tests: [['24+7', '0'], ['()', '1'], ['(3)+(6)-(2)', '1'], ['((((8))))', '4'], ['7+(4)*((1)+(2))', '2'], ['((4))+((7/(9)))', '3'], ['('.repeat(50) + ')'.repeat(50), '50']],
			hints: ['What happens to the number of open pairs at a digit?', 'After a closing bracket, which number do you still need to remember?'],
			rubric: ['Counts open pairs at each position', 'Remembers the maximum across sibling groups'],
			relatedYear: 2024, adaptedFrom: { label: 'LeetCode 1614 · Maximum Nesting Depth of the Parentheses', url: 'https://leetcode.com/problems/maximum-nesting-depth-of-the-parentheses/' }
		},
		{
			id: 'partner-bracket', title: 'Find the partner', skill: 'Distinguish an inner closing bracket from its parent’s',
			prompt: `The first line contains a balanced string of 2 to 1,000 square brackets and uppercase letters. Positions start at 1 and include letters. The second line gives the position of an opening bracket. Print the position of its matching closing bracket.`,
			example: ['[A[B]C][D]\n1', '7', 'The bracket at position 5 closes the group around B. Position 7 closes the group that began at position 1.'],
			tests: [['[]\n1', '2'], ['[[]]\n2', '3'], ['[[]]\n1', '4'], ['AA[B]C[D]\n7', '9'], ['[[A][BCD]]\n5', '9'], ['AB[[C]][D]\n3', '7']],
			hints: ['If another pair opens inside the chosen one, which must close first?', 'Which positions count when you pass a letter?'],
			rubric: ['Matches the requested opening bracket', 'Reports its closing position using one-based character positions'], relatedYear: 2024
		}
	],
	'repeat-state': [
		{
			id: 'follow-the-notes', title: 'Follow the notes', skill: 'Spot the first return to a visited position',
			prompt: `Each locker contains a note naming the locker to visit next. Start at the given locker and keep following notes. Stop the instant you reach a locker you have already visited, even if it is not where you started.

Read n and the starting locker on the first line (1 ≤ n ≤ 100). Lockers are numbered from 1 to n. The next line has n space-separated locker numbers: the first is the destination from locker 1, the second from locker 2, and so on. Print the first repeated locker number and the total number of moves made to reach it, separated by a space.`,
			example: ['5 1\n3 2 4 5 4', '4 4', 'Starting at 1 takes zero moves. Four moves visit 3, 4, 5 and 4. This second visit to 4 ends the walk.'],
			tests: [['1 1\n1', '1 1'], ['4 3\n2 3 4 1', '3 4'], ['4 2\n1 3 4 4', '4 3'], ['5 5\n3 3 2 1 1', '3 4'], ['3 2\n2 2 1', '2 1'], ['6 1\n2 3 4 5 6 4', '4 6']],
			hints: ['Which locker has already been visited before the first move?', 'Does the repeated locker have to be the first locker?'],
			rubric: ['Records the starting locker and every later visit', 'Counts the move that reaches a locker for the second time'], relatedYear: 2014
		},
		{
			id: 'two-step-dial', title: 'Two-step dial', skill: 'Recognise a cycle in position and turn',
			prompt: `A dial has positions 0 through n − 1 in clockwise order. Starting at 0, turn it a clicks clockwise, then b clicks clockwise, then a again, and so on. The state consists of the current position AND which turn is due next. The a-turn and b-turn have different names even when their sizes are equal.

Read n, a and b on one line (1 ≤ n ≤ 100; 0 ≤ a, b ≤ 100). Print the number of turns until the starting state first returns: the pointer must be at 0 with the a-turn due next.`,
			example: ['5 0 2', '10', 'The first turn leaves the pointer at 0, but the b-turn is due. After each pair of turns the pointer is at 2, 4, 1, 3 and finally 0, where the a-turn is due again.'],
			tests: [['1 0 0', '2'], ['6 1 2', '4'], ['8 3 5', '2'], ['7 1 1', '14'], ['6 2 2', '6'], ['9 9 3', '6'], ['100 100 1', '200']],
			hints: ['After an odd number of turns, which turn comes next?', 'At which moments can both parts of the starting state match?'],
			rubric: ['Includes the next turn in the state', 'Counts turns around a complete cycle including zero-size turns'], relatedYear: 2020
		},
		{
			id: 'repeating-route', title: 'Robot Bounded In Circle', skill: 'Decide whether repeated commands stay within a bounded area',
			prompt: `A floor sweeper starts at the origin of an unlimited square floor, pointing north. Its tape contains instructions: G moves it one square forwards, L turns it a quarter turn left and R turns it a quarter turn right. At the end, it restarts the tape from its current position and heading.

Read the tape as a string of 1 to 100 instructions. Print YES if the sweeper stays within some fixed distance of its starting point however long it runs. Print NO if it eventually travels arbitrarily far away.`,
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
