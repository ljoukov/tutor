import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const additionalQuestions: PracticeQuestion[] = [
	{
		id: 'deck-translator',
		unitId: 'state-simulation',
		title: 'Deck Translator',
		prompt: 'Two rows contain the same set of distinct uppercase letters. Translate a message one letter at a time using the current state of the rows:\n\n1. Rotate both rows left by the same amount until the message letter is first in the top row. In a left rotation, the first letter wraps around to the end.\n2. Append the first letter of the bottom row to the translation.\n3. Rotate the top row left once more. Swap the first and last letters of the bottom row.\n\nKeep both updated rows for the next message letter.',
		input: '- Line 1 contains the starting letters of the top row.\n- Line 2 contains the starting letters of the bottom row.\n- Line 3 contains the message. Every message letter appears in both rows.',
		output: 'Print the translated message as one line of uppercase letters, with no spaces.',
		constraints: '- Each row contains 2 to 26 distinct uppercase English letters. The rows start with the same letters in different orders.\n- The message contains 1 to 200 letters.',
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
			explanation: 'For `C`, rotate the rows to `CAB` and `ABC`, giving `A`. The updates leave `ABC` and `CBA`. The next letter, `A`, is already first and gives `C`. The updates now leave `BCA` and `ABC`, so `B` gives `A`.'
		}],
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
		prompt: 'Red and blue paint edges of the cells on a rectangular board. The edges start unpainted. Each command paints one edge, replacing any colour already there. An interior edge is shared by both adjacent cells, regardless of which cell was named in the command.\n\nAfter all the commands, a cell belongs to the colour that has more of its four edges. Unpainted edges contribute to neither colour. A tied cell is unclaimed.',
		input: '- Line 1 contains the row count `h`, column count `w` and number of commands `n`, separated by spaces.\n- Each of the next `n` lines contains four space-separated fields: a colour (`R` for red or `B` for blue), the cell’s row and column, and the edge direction (`N`, `E`, `S` or `W`). The top-left cell is at row 0, column 0.',
		output: 'Print the number of red cells and then the number of blue cells, separated by a space on one line.',
		constraints: '- `1 ≤ h, w ≤ 40`.\n- `0 ≤ n ≤ 200`.\n- Each command names a cell inside the board.',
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
		prompt: 'A region contains all the coloured cells reachable from one another by moving horizontally or vertically. You may move between colours but cannot step through walls. A region is safe for red when every cell in it is red, and safe for blue when every cell is blue. Count the safe regions for each colour.',
		input: '- Line 1 contains the map height `h` and width `w`, separated by a space.\n- Each of the next `h` lines contains `w` characters with no spaces: `R` for red, `B` for blue and `#` for a wall.',
		output: 'Print the number of safe red regions and then the number of safe blue regions, separated by a space on one line.',
		constraints: '`1 ≤ h, w ≤ 80`.',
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
		tests: [
			{ input: '3 4\nRR#B\nR##B\n#R#B', output: '2 1' },
			{ input: '2 2\nR#\n#B', output: '1 1' },
			{ input: '2 3\nRBR\n###', output: '0 0' },
			{ input: '3 3\n###\n###\n###', output: '0 0' },
			{ input: '3 5\nRR#BB\n#B#B#\nR#R#B', output: '2 2' },
			{ input: '80 80\n' + Array(80).fill('R'.repeat(80)).join('\n'), output: '1 0' }
		]
	},
	{
		id: 'tray-transfers',
		unitId: 'grid-graphs',
		title: 'Tray Transfers',
		prompt: 'Three trays hold stacks of labelled counters. A move lifts the top counter from a nonempty tray and places it on top of a different tray. Each tray can hold at most three counters. Find the fewest moves to change the start arrangement into the goal arrangement.',
		input: '- Line 1 contains the starting arrangement.\n- Line 2 contains the goal arrangement.\n\nEach line has three space-separated entries in tray order. An entry lists the counter labels from bottom to top, or is `-` when the tray is empty.',
		output: 'Print the minimum number of moves as a single integer, or `-1` if the goal is unreachable.',
		constraints: 'There are 1 to 9 counters, each labelled by a different uppercase English letter. Both arrangements contain the same counters and respect the tray capacities.',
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
		tests: [
			{ input: 'A B C\nB A C', output: '3' },
			{ input: 'AB - -\nA B -', output: '1' },
			{ input: 'AB C -\nAB C -', output: '0' },
			{ input: 'ABC - -\nCBA - -', output: '7' },
			{ input: 'ACB - ED\nBCD A E', output: '8' },
			{ input: 'ABC DEF GHI\nDEF ABC GHI', output: '-1' }
		]
	},
	{
		id: 'joined-tiles',
		unitId: 'enumeration-search',
		title: 'Joined Tiles',
		prompt: 'Join two patterns by sliding the second one by a whole number of rows and columns. Keep both patterns in their given orientations. A placement is valid if the patterns do not overlap and an occupied cell in the first pattern shares an edge with an occupied cell in the second.\n\nCount the distinct combined shapes, ignoring which pattern supplied each cell. Two results are the same if sliding one makes its occupied cells match the other. Rotating or reflecting a shape does not count as sliding it.',
		input: 'The input gives the first pattern, followed by the second. Each pattern starts with a line containing the height `h` and width `w`, separated by a space. The next `h` lines each contain `w` characters with no spaces: `#` marks an occupied cell and `.` marks an empty one.',
		output: 'Print the number of distinct combined shapes as a single integer.',
		constraints: '- `1 ≤ h, w ≤ 5` for each pattern.\n- Each pattern has at least one occupied cell. All occupied cells of a pattern connect by shared edges.',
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
		prompt: 'A rise occurs when a digit is strictly greater than the digit immediately to its left. Count the positive integers up to and including `n` that have exactly one rise in their ordinary decimal digits. Leading zeroes are never part of a number’s digits.',
		input: 'One line with the integer upper bound `n`.',
		output: 'Print the count as a single integer.',
		constraints: '`n` is between 0 and 10¹⁸, inclusive.',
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
			explanation: 'The numbers `12` through `19` each rise from 1 to their second digit. The numbers `23`, `24` and `25` do the same from 2. That gives 8 + 3 = 11 numbers.'
		}],
		tests: [
			{ input: '25', output: '11' },
			{ input: '9', output: '0' },
			{ input: '120', output: '54' },
			{ input: '9999', output: '5631' },
			{ input: '555555555555555555', output: '16768609941' },
			{ input: '1000000000000000000', output: '33328661691' }
		]
	},
	{
		id: 'word-rank',
		unitId: 'greedy-ranking',
		title: 'Word Rank',
		prompt: 'A valid word uses only `A`, `B`, `C`, `D` and `E`, with no two consecutive letters equal. These letters have scores 1, 2, 3, 4 and 5 respectively. A word’s score is the sum of its letter scores. Sort all the words of the same score as the given word in lexicographic order, including words of different lengths. Find the position of the given word in that list, counting from 1.',
		input: 'One line with a valid word.',
		output: 'Print the one-based position of the given word as a single integer.',
		constraints: 'The given word contains 1 to 12 letters.',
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
		prompt: 'A row of parking bays starts empty. The bays are numbered from 1 at the left. Cars arrive in order of their number, beginning with car 1. Each car begins at its preferred bay and parks at the first open bay at or to its right.\n\nGiven the final arrangement, find the lexicographically smallest preference list that produces it. Compare lists at the first car whose preferences differ and choose the smaller bay number there.',
		input: 'One line with the car numbers in final bay order from left to right, separated by spaces. The cars are a permutation of `1` through `n`, where `n` is the number of integers on that line.',
		output: 'Print `n` space-separated preferred bay numbers on one line, in car arrival order.',
		constraints: '`1 ≤ n ≤ 26`.',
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
		tests: [
			{ input: '1', output: '1' },
			{ input: '1 2 3 4', output: '1 1 1 1' },
			{ input: '4 3 2 1', output: '4 3 2 1' },
			{ input: '3 1 5 2 4 8 7 6', output: '2 4 1 4 1 8 7 1' },
			{
				input: '13 26 2 10 3 6 17 23 15 9 5 1 8 22 14 19 24 16 11 7 20 21 25 12 18 4',
				output: '12 3 5 26 11 5 20 11 10 3 19 24 1 15 9 18 3 24 15 18 18 9 3 3 3 1'
			}
		]
	}
];
