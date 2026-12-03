import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const additionalQuestions: PracticeQuestion[] = [
	{
		id: 'deck-translator',
		unitId: 'state-simulation',
		title: 'Deck Translator',
		prompt: `Two rows contain the same distinct uppercase letters in different orders. Use them to translate a message, one letter at a time.

For each letter, rotate both rows left by the same number of positions until that letter is first in the top row. Append the first letter of the bottom row to your output. Then rotate the top row left once and swap the first and last letters of the bottom row. Keep both changed rows for the next letter.

Input consists of three lines: the top row, the bottom row, and the message. Each row has 2 to 26 letters. The message contains 1 to 200 letters chosen from the rows. Print the translated message on one line.`,
		marks: 5,
		skill: 'Sequence simulation',
		difficulty: 'Core',
		hints: [
			'Find the position of the current message letter in the top row. How many left rotations bring it to the front?',
			'Use that same position to rotate the bottom row. Read its first letter before making the two extra updates.',
			'Trace two equal message letters in a row. The second one uses both modified rows.'
		],
		rubric: [
			'Locates the current message letter in the current top row.',
			'Rotates the two rows left by the same amount.',
			'Records the output before applying the extra updates.',
			'Applies both extra updates and carries the rows into the next step.',
			'Prints the accumulated translation as one line.'
		],
		sourceRefs: [paperReference(2026, 'Q2(a)')],
		examples: [{
			input: 'ABC\nBCA\nCAB', output: 'ACA',
			explanation: 'The first C moves the rows to CAB and ABC, so the first output letter is A. Update the rows to ABC and CBA before processing the next letter.'
		}],
		starterCode: `def solve():
    top = input().strip()
    bottom = input().strip()
    message = input().strip()
    # Translate the letters in order.

solve()
`,
		tests: [
			{ input: 'ABC\nBCA\nCAB', output: 'ACA' },
			{ input: 'ABC\nBAC\nAAA', output: 'BBB' },
			{ input: 'AB\nBA\nBBB', output: 'AAA' },
			{ input: 'ABCDE\nEABCD\nABCDEE', output: 'EDEDEE' },
			{ input: 'EDCBA\nBADCE\nDCBEAA', output: 'ABADAA' }
		]
	},
	{
		id: 'board-claims',
		unitId: 'state-simulation',
		title: 'Board Claims',
		prompt: `Red and blue paint edges on a rectangular grid. All edges start unpainted. A command specifies a cell, one of its four edges, and the new colour. The command replaces any earlier colour on that edge.

An interior edge belongs to both adjoining cells. For example, painting the east edge of one cell also paints the west edge of its neighbour. An edge on the outside of the board belongs to a single cell. A cell goes to whichever colour has more of its edges. Ties remain unclaimed.

The first line gives rows, columns, and the number of commands. There are 1 to 40 rows and columns and 0 to 200 commands. Each following line gives a colour (R or B), a zero-based row, a zero-based column, and a direction (N, E, S, or W). Print the number of red cells followed by the number of blue cells.`,
		marks: 5,
		skill: 'Grid state and shared edges',
		difficulty: 'Core',
		hints: [
			'How can the two names for one shared edge refer to a single record?',
			'Try identifying each edge by its two endpoints on the grid lines. Either adjoining cell will find those same endpoints.',
			'Process all the updates first. Then inspect the four final edges of each cell to count the winners.'
		],
		rubric: [
			'Uses the input coordinates and the four directions consistently.',
			'Represents a shared edge once across both adjacent cells.',
			'Overwrites a colour when a later command paints the edge.',
			'Counts final winners and leaves tied cells unclaimed.',
			'Handles boundary edges and an empty command list.'
		],
		sourceRefs: [paperReference(2022, 'Q2(a)')],
		examples: [{
			input: '1 2 2\nR 0 0 E\nB 0 1 W', output: '0 2',
			explanation: 'Both commands target the same interior edge. After the second command, both cells have one blue edge and no red edges.'
		}],
		starterCode: `def solve():
    rows, columns, commands = map(int, input().split())
    claims = [input().split() for _ in range(commands)]
    # Apply the commands, then count the cells for each colour.

solve()
`,
		tests: [
			{ input: '1 2 2\nR 0 0 E\nB 0 1 W', output: '0 2' },
			{ input: '2 2 0', output: '0 0' },
			{ input: '1 1 2\nR 0 0 N\nB 0 0 W', output: '0 0' },
			{ input: '2 2 4\nR 0 0 S\nB 1 0 N\nR 0 1 S\nR 1 1 W', output: '2 1' },
			{ input: '2 3 6\nR 0 0 N\nB 0 2 E\nB 0 2 W\nR 0 1 S\nR 1 1 S\nB 1 1 W', output: '2 2' }
		]
	},
	{
		id: 'safe-regions',
		unitId: 'grid-graphs',
		title: 'Safe Regions',
		prompt: `A map consists of red cells (R), blue cells (B), and walls (#). A region contains all the coloured cells that can reach one another through horizontal or vertical steps. Steps can cross between colours. Walls block movement.

A region is safe for red if every cell in it is red. The same rule applies to blue. A region containing both colours scores for neither side.

The first line gives the height and width, each between 1 and 80. The next lines give the rows with no spaces between characters. Print the number of safe red regions followed by the number of safe blue regions.`,
		marks: 5,
		skill: 'Flood fill',
		difficulty: 'Core',
		hints: [
			'Pick an unvisited coloured cell and find every coloured cell reachable from it.',
			'When looking for neighbours, check the board boundaries and walls. Continue into a cell even if it is a different colour.',
			'Record the colours encountered for the whole region before deciding whether it contributes to either count.'
		],
		rubric: [
			'Visits every coloured cell, including isolated cells.',
			'Uses only horizontal and vertical neighbours within the board.',
			'Traverses mixed-colour regions without crossing walls.',
			'Counts each single-colour region only once.',
			'Prints both counts in the stated order, including zero counts.'
		],
		sourceRefs: [paperReference(2025, 'Q2(a)')],
		examples: [{
			input: '3 4\nRR#B\nR##B\n#R#B', output: '2 1',
			explanation: 'The bottom red cell is only diagonally adjacent to the red region above it. The blue cells form one vertical region.'
		}],
		starterCode: `def solve():
    height, width = map(int, input().split())
    grid = [input().strip() for _ in range(height)]
    # Explore one region at a time.

solve()
`,
		tests: [
			{ input: '3 4\nRR#B\nR##B\n#R#B', output: '2 1' },
			{ input: '2 2\nR#\n#B', output: '1 1' },
			{ input: '2 3\nRBR\n###', output: '0 0' },
			{ input: '3 3\n###\n###\n###', output: '0 0' },
			{ input: '3 5\nRR#BB\n#B#B#\nR#R#B', output: '2 2' }
		]
	},
	{
		id: 'tray-transfers',
		unitId: 'grid-graphs',
		title: 'Tray Transfers',
		prompt: `Three trays hold labelled counters in stacks. Each tray holds at most three counters. A move takes the top counter from a nonempty tray and sets it on top of a different tray that has room.

Input gives the starting arrangement on the first line and the goal on the second. Each arrangement has three space-separated tokens, in tray order. A token lists the counter labels from bottom to top, or is a single hyphen if the tray is empty. There are 1 to 9 distinct uppercase labels and the goal uses the same labels as the start.

Print the fewest moves needed to reach the goal. Print -1 if the goal is unreachable.`,
		marks: 5,
		skill: 'Breadth-first search on states',
		difficulty: 'Stretch',
		hints: [
			'A state must remember the order of the counters inside each of the three trays.',
			'All moves cost one. Think about which search would examine every state at distance 2 before examining one at distance 3.',
			'Some moves reverse a previous move. Store the arrangements you have already added to the queue.'
		],
		rubric: [
			'Represents tray order and the exact stack order inside each tray.',
			'Generates legal single moves with the tray capacity enforced.',
			'Avoids revisiting previously seen arrangements.',
			'Finds a shortest sequence, including a starting state that already matches.',
			'Reports -1 when the search exhausts reachable arrangements.'
		],
		sourceRefs: [paperReference(2023, 'Q3(a)')],
		examples: [{
			input: 'A B C\nB A C', output: '3',
			explanation: 'Put A on top of C, move B to the first tray, then move A to the second tray.'
		}],
		starterCode: `def solve():
    start = tuple('' if tray == '-' else tray for tray in input().split())
    goal = tuple('' if tray == '-' else tray for tray in input().split())
    # Search through arrangements reachable by legal moves.

solve()
`,
		tests: [
			{ input: 'A B C\nB A C', output: '3' },
			{ input: 'AB - -\nA B -', output: '1' },
			{ input: 'AB C -\nAB C -', output: '0' },
			{ input: 'ABC - -\nCBA - -', output: '7' },
			{ input: 'ABC DEF GHI\nDEF ABC GHI', output: '-1' }
		]
	},
	{
		id: 'joined-tiles',
		unitId: 'enumeration-search',
		title: 'Joined Tiles',
		prompt: `Two tile patterns are drawn on separate grids. Move the second pattern by a whole number of rows and columns. A placement is valid when the patterns have no occupied cell in common and at least one cell from the first pattern shares a full edge with a cell from the second.

Count distinct combined shapes. A shape is the set of occupied cells after joining, regardless of which pattern supplied each cell. Translating the entire shape does not make it distinct. Keep the original orientation of each pattern when placing it, and treat differently oriented combined shapes as distinct.

For each of the two patterns, read a line giving its height and width (between 1 and 5), then the grid rows. A # marks an occupied cell and a . marks an empty cell. Each pattern has at least one occupied cell and its occupied cells are edge-connected. Print the number of distinct combined shapes.`,
		marks: 5,
		skill: 'Enumeration and normalisation',
		difficulty: 'Stretch',
		hints: [
			'A valid placement has an occupied cell of the second tile directly next to a cell of the first. Can these pairs give you all candidate movements?',
			'After moving the occupied coordinates, use set intersection to reject an overlap.',
			'To compare two results, subtract the smallest occupied row and smallest occupied column from every occupied coordinate in each union.'
		],
		rubric: [
			'Reads both patterns as occupied coordinates in their given orientation.',
			'Considers every translation that could produce a shared edge.',
			'Rejects overlaps and diagonal-only contacts.',
			'Normalises the joined shapes by translation only.',
			'Deduplicates the normalised shapes and outputs their count.'
		],
		sourceRefs: [paperReference(2023, 'Q2(a)')],
		examples: [{
			input: '1 1\n#\n1 1\n#', output: '2',
			explanation: 'Joining on either side produces the same horizontal pair. Joining above or below produces the same vertical pair.'
		}],
		starterCode: `def read_tile():
    height, width = map(int, input().split())
    return [input().strip() for _ in range(height)]

def solve():
    first = read_tile()
    second = read_tile()
    # Count the distinct shapes that can be made by joining the tiles.

solve()
`,
		tests: [
			{ input: '1 1\n#\n1 1\n#', output: '2' },
			{ input: '1 2\n##\n1 1\n#', output: '5' },
			{ input: '1 2\n##\n1 2\n##', output: '4' },
			{ input: '2 2\n##\n#.\n2 2\n.#\n##', output: '10' },
			{ input: '2 3\n###\n.#.\n3 2\n#.\n##\n#.', output: '12' }
		]
	},
	{
		id: 'one-rise-numbers',
		unitId: 'dynamic-programming',
		title: 'One-Rise Numbers',
		prompt: `A rise occurs when a digit is strictly larger than the digit immediately before it. For example, 55241 has just one rise, from 2 to 4. Equal neighbouring digits do not count.

Read a single integer N, where 0 ≤ N ≤ 10^18. Print how many positive integers from 1 through N have exactly one rise in their ordinary decimal representation. Do not count leading zeros as digits.`,
		marks: 5,
		skill: 'Digit dynamic programming',
		difficulty: 'Stretch',
		hints: [
			'Build a number digit by digit. Once you know the previous digit and the number of rises so far, which earlier digits still matter?',
			'Keep track of whether the digits already placed still match the corresponding prefix of N. That determines the largest next digit you can use.',
			'A short number represented with padding has no previous digit until its first nonzero digit. Give that state a distinct value.'
		],
		rubric: [
			'Counts rises only between strictly increasing adjacent digits.',
			'Handles leading zeros and excludes zero.',
			'Enforces the upper bound N inclusively.',
			'Reuses states that represent equivalent partial numbers.',
			'Produces the count efficiently for bounds up to 10^18.'
		],
		sourceRefs: [paperReference(2026, 'Q3(a)')],
		examples: [{
			input: '25', output: '11',
			explanation: 'There are eight rises from 12 through 19 and three more at 23, 24, and 25.'
		}],
		starterCode: `def solve():
    bound = input().strip()
    # Count valid numbers up to the bound without listing them.

solve()
`,
		tests: [
			{ input: '25', output: '11' },
			{ input: '9', output: '0' },
			{ input: '120', output: '54' },
			{ input: '9999', output: '5631' },
			{ input: '1000000000000000000', output: '33328661691' }
		]
	},
	{
		id: 'word-rank',
		unitId: 'greedy-ranking',
		title: 'Word Rank',
		prompt: `Build words from A, B, C, D, and E. The letters have scores 1 through 5, respectively. The score of a word is the sum of its letter scores. Two neighbouring letters must always be different.

Read a valid word of 1 to 12 letters. Among all valid words with the same score, sort the words alphabetically and print the position of the given word. The first word has position 1. The other words in the sorted list may have any length.`,
		marks: 5,
		skill: 'Lexicographic ranking with counting',
		difficulty: 'Stretch',
		hints: [
			'A word that sorts earlier must have a smaller letter at its first differing position. Count groups of earlier words by that position.',
			'Once you fix a prefix, the count of possible suffixes depends on the remaining score and the last letter of that prefix.',
			'With a remaining score of zero, an empty suffix completes exactly one word.'
		],
		rubric: [
			'Computes the given word’s score from all of its letters.',
			'Counts valid completions by remaining score and previous letter.',
			'Considers only smaller legal letters at each first differing position.',
			'Combines the counts without listing the entire ranking.',
			'Prints the 1-based rank.'
		],
		sourceRefs: [paperReference(2024, 'Q3(a)')],
		examples: [{
			input: 'AC', output: '2',
			explanation: 'The words with score 4 are ABA, AC, CA, and D, in that order.'
		}],
		starterCode: `def solve():
    word = input().strip()
    # Count how many words of equal score appear before this word.

solve()
`,
		tests: [
			{ input: 'AC', output: '2' },
			{ input: 'A', output: '1' },
			{ input: 'E', output: '7' },
			{ input: 'EDCBA', output: '1230' },
			{ input: 'DEDEDEDEDEDE', output: '560990882190' }
		]
	},
	{
		id: 'first-parking-list',
		unitId: 'greedy-ranking',
		title: 'First Parking List',
		prompt: `A line of numbered bays starts empty. Cars arrive in order: car 1, then car 2, and so on. A car starts looking at its preferred bay and parks in the first open bay at or to the right of it. A car passes every bay to the left of its preference without looking.

Read one line containing the cars in their final bay order from left to right. It is a permutation of 1 through N, where N is between 1 and 26. Print one line with the preferred bay for every car, in arrival order, that produces this arrangement. Number bays from 1. If several preference lists work, print the lexicographically smallest list: at the first position where two lists differ, prefer the smaller integer.`,
		marks: 6,
		skill: 'Greedy reconstruction',
		difficulty: 'Core',
		hints: [
			'When car i arrives, which bays are already occupied? You know where each earlier car must end up.',
			'Start at car i’s target bay and inspect the bays to its left. Could a car starting at an earlier empty bay possibly reach the target?',
			'Different preferences that park the current car in the same place leave the same future state. Use that fact to decide how early it can start.'
		],
		rubric: [
			'Maps each car to its target bay.',
			'Processes cars in arrival order.',
			'Maintains exactly which bays are occupied at each arrival.',
			'Finds the leftmost starting bay from which the car reaches its target.',
			'Preserves the target arrangement for every arrival.',
			'Outputs the preferences in car order with 1-based bay numbers.'
		],
		sourceRefs: [paperReference(2022, 'Q3(a)')],
		examples: [{
			input: '2 1 3', output: '2 1 1',
			explanation: 'Car 1 starts at bay 2. Car 2 parks in bay 1. Car 3 can start at bay 1 and pass both occupied bays.'
		}],
		starterCode: `def solve():
    final_order = list(map(int, input().split()))
    # Find the earliest possible starting bay for each arriving car.

solve()
`,
		tests: [
			{ input: '2 1 3', output: '2 1 1' },
			{ input: '1', output: '1' },
			{ input: '1 2 3 4', output: '1 1 1 1' },
			{ input: '4 3 2 1', output: '4 3 2 1' },
			{ input: '2 4 1 3 5', output: '3 1 3 1 1' },
			{ input: '3 1 5 2 4 8 7 6', output: '2 4 1 4 1 8 7 1' }
		]
	}
];
