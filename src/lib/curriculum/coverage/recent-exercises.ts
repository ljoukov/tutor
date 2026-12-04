import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

function cases(...pairs: [input: string, output: string, explanation?: string][]) {
	return pairs.map(([input, output, explanation]) => ({ input, output, ...(explanation ? { explanation } : {}) }));
}

export const training2022To2026: PracticeQuestion[] = [
	{
		id: 'parking-preference-rank', title: 'Parking preference rank',
		unitId: 'greedy-ranking', marks: 8, difficulty: 'Stretch',
		skill: 'Unrank a product of independent choice sets',
		prompt: "There are `N` bays numbered 1 through `N`. Cars 1 through `N` arrive in that order. Each car starts looking at its preferred bay and parks in the first vacant bay with that number or a higher one. If there is no such bay, it cannot park.\n\nA preference list gives one bay per car, in car order. Consider only lists that produce the given final parking arrangement. Order those lists by the number at their first differing car, smaller numbers first. Find the preference list of rank `K`, counting from 1.",
		input: "- The first line contains the `N` car numbers in bay order from 1 to `N`. They are a permutation of 1 through `N`. The number of entries gives `N`.\n- The second line contains `K`, the requested rank.",
		output: "Print the preferred bay of each car in car order on one line, separated by spaces. If there is no list with rank `K`, print `NONE`.",
		constraints: "$1 \\le N \\le 20$ and $1 \\le K \\le 10^{22}$.",
		hints: [
			'With earlier cars in their required bays, how far left can the current car start without parking too early?',
			'Every legal preference for this car leads to the same board for the next arrival. How many suffix vectors are in each group?'
		],
		rubric: ['Identify all legal preferences for each arriving car', 'Count equal-sized suffix groups', 'Use 1-based ranks and reject nonexistent lists'],
		sourceRefs: [paperReference(2022, 'Q3(a)')],
		examples: cases(['2 1 3\n3', '2 1 3', 'Car 1 must prefer bay 2 and car 2 must prefer bay 1. For car 3, any preference leads to the remaining bay 3. The third list is `2 1 3`.'], ['4 3 2 1\n2', 'NONE']),
		tests: cases(
			['1\n1', '1'], ['1 2 3 4\n24', '1 2 3 4'], ['2 4 1 3 5\n12', '3 1 4 1 2'],
			['2 4 1 3 5\n13', '3 1 4 1 3'], ['4 1 6 2 5 3\n9', 'NONE'],
			['1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20\n2432902008176640000', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20']
		)
	},
	{
		id: 'separated-picks', title: 'Separated picks',
		unitId: 'dynamic-programming', marks: 6, difficulty: 'Stretch',
		skill: 'Count nonconsecutive selections with a forbidden index',
		prompt: "Positions 1 through `N` form a row. Choose exactly `K` positions. Position `F` is forbidden, and no two chosen positions can be adjacent. Count the different selections. The empty selection counts once.",
		input: "A single line contains `N K F`, the row length, number of positions to choose and forbidden position.",
		output: "Print the exact number of selections as one integer.",
		constraints: "$1 \\le N \\le 200$, $0 \\le K \\le N$ and $1 \\le F \\le N$.",
		hints: ['The forbidden position divides the row into two independent shorter rows.', 'Either count by last position and selections left, or shift a row’s selected indices to remove the separation requirement.'],
		rubric: ['Exclude F and adjacent selected indices', 'Account for every split of the K picks', 'Use exact integer counts, including zero'],
		sourceRefs: [paperReference(2023, 'Q1(c)'), paperReference(2023, 'Q1(d)')],
		examples: cases(['5 2 3', '4', 'Position 3 cannot be chosen. Choose one of 1 and 2 and one of 4 and 5. All four combinations are allowed.'], ['1 0 1', '1']),
		tests: cases(['1 1 1', '0'], ['8 3 1', '10'], ['8 3 5', '13'], ['20 7 9', '2269'], ['200 50 112', '22588582448670526461321586150187580388608'])
	},
	{
		id: 'shape-cavities', title: 'Shape cavities',
		unitId: 'grid-graphs', marks: 5, difficulty: 'Core',
		skill: 'Distinguish enclosed regions from the exterior',
		prompt: "A rectangular map contains occupied and empty cells. Empty cells belong to the same region if they are connected by a path through empty cells. A step may cross a shared horizontal or vertical edge. A hole is an empty region that touches none of the four borders of the map.\n\nCount the holes and the total area they cover.",
		input: "- The first line contains `H W`, the map’s height and width.\n- Each of the next `H` lines contains `W` consecutive characters. `#` marks an occupied cell and `.` marks an empty one.",
		output: "Print the number of holes and the total number of cells in them on one line, separated by a space.",
		constraints: "$1 \\le H,W \\le 70$.",
		hints: ['Which empty cells can you rule out by starting a flood fill at the border?', 'After marking empty cells reachable from outside, visit each remaining component once.'],
		rubric: ['Respect only edge neighbours', 'Exclude any empty region touching the border', 'Count both regions and their total area'],
		sourceRefs: [paperReference(2023, 'Q2(d)')],
		examples: cases(['3 3\n###\n#.#\n###', '1 1', 'The centre cell is empty and enclosed by occupied cells. It forms one hole of area one.'], ['3 5\n#####\n#.#.#\n#####', '2 2']),
		tests: cases(
			['4 5\n#####\n#...#\n#.#.#\n#####', '1 5'], ['3 3\n#.#\n#.#\n###', '0 0'],
			['3 3\n###\n#.#\n##.', '1 1'], ['1 1\n.', '0 0'], ['2 2\n##\n##', '0 0'],
			['70 70\n' + '#'.repeat(70) + '\n' + ('#' + '.'.repeat(68) + '#\n').repeat(68) + '#'.repeat(70), '1 4624']
		)
	},
	{
		id: 'bounded-packs', title: 'Bounded packs',
		unitId: 'dynamic-programming', marks: 7, difficulty: 'Stretch',
		skill: 'Count bounded compositions using exact integer arithmetic',
		prompt: "Pack exactly `T` identical items into `N` numbered bins. A bin can hold anything from zero items up to its capacity. Two packs differ if some bin holds a different number of items.\n\nCount the possible packs.",
		input: "- The first line contains `N T`, the number of bins and the number of items.\n- The second line contains `N` space-separated bin capacities in bin order.",
		output: "Print the exact number of packs as one integer. Print `0` if none are possible.",
		constraints: "- $1 \\le N \\le 40$ and $0 \\le T \\le 1000$.\n- Each capacity is an integer from 0 through 1000.",
		hints: ['After some bins have been considered, count ways for each possible total so far.', 'For a fixed total in the next row, its contributions are a consecutive window in the previous row.'],
		rubric: ['Treat bins as labelled and items as identical', 'Respect capacity bounds', 'Use exact arithmetic and get the zero-item case right'],
		sourceRefs: [paperReference(2023, 'Q3(d)')],
		examples: cases(['3 3\n1 2 3', '6', 'When the first bin is empty, the second bin can hold 0, 1 or 2 items, and the third takes the remainder. The same three second-bin choices work when the first bin holds one item. That gives six packs.'], ['4 6\n1 2 3 4', '20']),
		tests: cases(
			['4 8\n2 3 4 5', '49'], ['3 0\n4 5 6', '1'], ['3 7\n1 2 3', '0'],
			['2 2\n0 2', '1'],
			['40 1000\n' + Array(40).fill('1000').join(' '), '105874276643986989622292783355757895936331589882839167750835440592989216'],
			['40 1000\n' + Array.from({ length: 40 }, (_, index) => 11 + index * 2).join(' '), '4253031023084273355500720914284591010919595388007036857059036882']
		)
	},
	{
		id: 'stream-fragment', title: 'Stream fragment',
		unitId: 'strings-digits', marks: 6, difficulty: 'Core',
		skill: 'Find overlapping substring occurrences across integer boundaries',
		prompt: "Write the decimal representations of the integers from `L` to `R` in order, with no leading zeroes or separators. Find a given digit string in the resulting stream. A match can cross number boundaries, and two matches can overlap.\n\nFind the first match’s starting position and count all matches.",
		input: "- The first line contains `L R`, the first and last integers in the stream.\n- The second line is the target digit string. It may start with zero.",
		output: "Print the 1-based position of the first match and the number of matches on one line, separated by a space. If there are no matches, print `-1 0`.",
		constraints: "$1 \\le L \\le R \\le 100000$. The target contains 1 to 100 decimal digits.",
		hints: ['A match is allowed to cross any number boundary. How can part of a previous number still be available for matching?', 'After a match, a following match may start one digit later. Do not jump over the entire previous match.'],
		rubric: ['Concatenate all required integers in order', 'Include crossing and overlapping instances', 'Use one-based indices and handle no match'],
		sourceRefs: [paperReference(2024, 'Q1(c)')],
		examples: cases(['8 12\n8910', '1 1', 'Joining 8, 9, 10, 11 and 12 gives `89101112`. The target `8910` occurs once, starting at position 1.'], ['11 11\n1', '1 2']),
		tests: cases(['98 103\n010', '7 1'], ['98 104\n0010', '6 1'], ['99 105\n10', '3 6'], ['1 12\n22', '-1 0'], ['111 111\n11', '1 2'])
	},
	{
		id: 'mirror-change', title: 'Mirror change',
		unitId: 'strings-digits', marks: 7, difficulty: 'Stretch',
		skill: 'Optimise a sum of palindromes with deterministic tie-breaking',
		prompt: "A mirror coin has a positive value whose usual decimal representation reads the same forwards and backwards. Unlimited coins of every such value are available.\n\nFind a collection of mirror coins with the required total and the fewest possible coins. Compare any tied collections as lists sorted from least to greatest. At the first differing entry, prefer the smaller numerical value.",
		input: "A single line contains the required total as an integer.",
		output: "Print the selected coin values in nondecreasing order, on one line separated by spaces.",
		constraints: "The total is from 1 to 5000 inclusive.",
		hints: ['Check whether a one-coin solution exists before comparing pairs.', 'When two lists have the same number of coins, order their values before comparing. You can also keep the best list for each smaller total.'],
		rubric: ['Generate valid palindromes without leading zeroes', 'Minimise the number of coins', 'Allow repeated values and resolve ties lexicographically'],
		sourceRefs: [paperReference(2025, 'Q1(a)')],
		examples: cases(['18', '7 11', 'The total 18 is not a mirror coin. Both `7 11` and `9 9` use the minimum of two coins. The first list wins because 7 is smaller than 9.'], ['21', '1 9 11']),
		tests: cases(['1', '1'], ['11', '11'], ['32', '1 9 22'], ['51', '7 44'], ['1030', '101 929'], ['5000', '6 4994'])
	},
	{
		id: 'ring-draft', title: 'Ring draft',
		unitId: 'state-simulation', marks: 6, difficulty: 'Core',
		skill: 'Simulate circular selection with large jumps and removed positions',
		prompt: "Seats 1 through `N` form a ring in ascending order. Red and green alternate turns, starting with red. On a turn, red takes the `R`th seat counted and green takes the `G`th seat counted.\n\nStart the first count at seat 1. After each removal, start the next count at the first available seat after the one removed. In both cases, count the starting seat as 1. Skip seats already taken, and wrap around as often as needed. Continue until every seat has a colour.",
		input: "A single line contains `N R G`, the number of seats and the two players’ counts.",
		output: "Print a single word of `N` letters, using `R` for red and `G` for green, in original seat order.",
		constraints: "$1 \\le N \\le 5000$ and $1 \\le R,G \\le 10^{18}$.",
		hints: ['Where should the next count start after deleting a seat from your available list?', 'A full pass over the remaining list leaves the same position. Reduce the count by the number of remaining seats.'],
		rubric: ['Skip previously taken seats', 'Handle first and final removals and wrapping', 'Return colours in seat rather than turn order'],
		sourceRefs: [paperReference(2025, 'Q2(b)'), paperReference(2025, 'Q2(c)')],
		examples: cases(['6 3 3', 'GGRRRG', 'The seats are taken in the order 3, 6, 4, 2, 5 and 1. Red owns 3, 4 and 5, and green owns 1, 2 and 6.'], ['6 4 2', 'RGGRRG']),
		tests: cases(['1 12 13', 'R'], ['9 1 2', 'RRGRRGRGG'], ['10 11 13', 'RGRRGGGRGR'], ['7 1000000000000000000 2', 'RRGGGRR'], ['8 4 9', 'GRRRGGRG'])
	},
	{
		id: 'safe-transfer', title: 'Safe transfer',
		unitId: 'state-simulation', marks: 7, difficulty: 'Stretch',
		skill: 'Compare candidate board changes using connected components and fixed ties',
		prompt: "Red can transfer one piece to an edge-adjacent green cell. The source becomes empty, and the destination becomes red. A component includes all occupied cells connected by paths across horizontal or vertical edges. A component is safe for red if it contains only red cells.\n\nFind a transfer that results in a safe red component. Number cells from 1, left to right across each row and top to bottom across the board. Among qualifying transfers choose the smallest source number, then the smallest destination number.",
		input: "- The first line contains `H W`, the board height and width.\n- Each of the next `H` lines contains `W` characters. `R` means red, `G` means green and `.` means empty. The starting board has no safe red component.",
		output: "Print the source and destination cell numbers on one line, separated by a space. If no transfer qualifies, print `NONE`.",
		constraints: "$1 \\le H,W \\le 8$.",
		hints: ['List source and destination candidates in numerical order.', 'Try each move on the original board, not on the board produced by a failed candidate.', 'When checking a component, follow occupied neighbours of both colours.'],
		rubric: ['Generate only valid adjacent transfers', 'Keep trial moves independent', 'Test for a single-colour component after each move', 'Resolve ties by cell number'],
		sourceRefs: [paperReference(2025, 'Q2(d)')],
		examples: cases(['3 3\nRRG\nGR.\nRGG', '2 3', 'The move from cell 1 to cell 4 leaves every red cell connected to green. Moving from cell 2 to cell 3 isolates a red cell at the top right, so `2 3` is the first qualifying move.'], ['1 3\nG.G', 'NONE']),
		tests: cases(['1 2\nRG', '1 2'], ['1 3\nRRG', '2 3'], ['2 2\nRG\nGR', 'NONE'], ['3 3\nRGR\n.G.\nGR.', '8 7'])
	},
	{
		id: 'clock-intervals', title: 'Clock intervals',
		unitId: 'enumeration-search', marks: 7, difficulty: 'Stretch',
		skill: 'Enumerate event schedules and deduplicate elapsed intervals',
		prompt: "Several independent countdown clocks start stopped. Each may run once for its full duration, without interruption. Start any subset of unused clocks at time zero or whenever a running clock finishes.\n\nA schedule’s marks are time zero and all its finish times. Its intervals are the nonnegative differences between two marks of that schedule, including zero. Across all possible schedules, how many different interval lengths can you obtain?",
		input: "- The first line contains `N`, the number of clocks.\n- The second line contains `N` space-separated positive integer durations, one per clock.",
		output: "Print the number of distinct interval lengths as one integer.",
		constraints: "$1 \\le N \\le 9$. Each duration is at most $10^9$.",
		hints: [
			'Follow a stopping time backwards through the clock starts that led to it. What kind of sum represents that time?',
			'Starting two chains of distinct clocks together can make a difference of two subset sums.'
		],
		rubric: ['Model possible marks, including simultaneous starts and stops', 'Count differences from the same schedule', 'Deduplicate elapsed times and include zero'],
		sourceRefs: [paperReference(2025, 'Q3(a)'), paperReference(2025, 'Q3(c)')],
		examples: cases(['2\n1 2', '4', 'Starting a clock at zero can mark time 1 or time 2. Running them in sequence can mark time 3. No interval is longer than 3, so the possible lengths are 0, 1, 2 and 3.'], ['3\n2 3 7', '12']),
		tests: cases(
			['1\n9', '2'], ['3\n2 2 2', '4'], ['5\n1 2 4 8 16', '32'], ['5\n3 3 3 3 3', '6'],
			['5\n5 7 11 13 19', '48'], ['5\n20 37 44 46 87', '111'], ['9\n1 3 9 27 81 243 729 2187 6561', '9842']
		)
	},
	{
		id: 'tile-address', title: 'Tile address',
		unitId: 'integer-arithmetic', marks: 6, difficulty: 'Core',
		skill: 'Encode and decode coordinates with nested base-three digits',
		prompt: "A square is divided into a 3 × 3 grid of blocks. Every block is divided the same way until the blocks contain single tiles. At every level the labels are arranged as follows, with `A` at the top left.\n\n```text\nA B C\nD E F\nG H I\n```\n\nAfter `L` divisions, the whole square is $3^L$ tiles on each side. A tile’s address is the sequence of `L` labels that locate it, starting with the largest block. The bottom-left tile has coordinates $(0,0)$. The $x$ coordinate increases to the right, and the $y$ coordinate increases upwards.\n\nConvert one tile address to coordinates, or one coordinate pair to an address.",
		input: "A single line contains one of the following commands.\n\n- `DECODE address`, where `address` has `L` letters from `A` through `I`. Its length gives `L`.\n- `ENCODE L x y`, where `L` is the number of divisions and `x y` are the tile coordinates.",
		output: "For `DECODE`, print `x y` on one line. For `ENCODE`, print all `L` letters of the address in order, with no spaces.",
		constraints: "$1 \\le L \\le 16$ and $0 \\le x,y < 3^L$.",
		hints: ['At each step, select a horizontal and vertical subdivision independently.', 'The letters are written top-to-bottom, but y is measured bottom-to-top. Convert between the two at each level.'],
		rubric: ['Use base-three arithmetic for both dimensions', 'Respect the lower-left origin and output order', 'Read and write the requested number of levels'],
		sourceRefs: [paperReference(2026, 'Q1(a)'), paperReference(2026, 'Q1(b)')],
		examples: cases(['DECODE AI', '2 6', 'Two divisions give a 9 × 9 square. The top-left block, `A`, covers columns 0–2 and rows 6–8. Its bottom-right tile, `I`, is at `2 6`.'], ['ENCODE 3 13 5', 'HEB', 'In the 27 × 27 square, $(13,5)$ is in the bottom-middle block `H`. Within that block it is in the middle block `E`. The final tile is `B`, at the top of the middle column.']),
		tests: cases(
			['DECODE A', '0 2'], ['DECODE IGAE', '55 7'], ['DECODE CGE', '19 19'],
			['ENCODE 3 0 0', 'GGG'], ['ENCODE 3 26 26', 'CCC'], ['ENCODE 3 8 13', 'DFF'],
			['DECODE ' + 'A'.repeat(16), '0 43046720'], ['ENCODE 16 43046720 0', 'IIIIIIIIIIIIIIII']
		)
	},
	{
		id: 'shuffle-and-split', title: 'Shuffle and split',
		unitId: 'state-simulation', marks: 7, difficulty: 'Stretch',
		skill: 'Apply a fixed shuffle repeatedly by tracking permutation cycles',
		prompt: "A row of cards contains two copies of every letter used. Apply the following shuffle `S` times.\n\n1. Divide the current row into equal halves.\n2. Interleave the halves in order, taking the first card from the right half, then the first from the left, and so on.\n3. Rotate the interleaved row left by `R` positions, moving cards that pass its left end around to the right end.\n\nThen scan from left to right. Put the first appearance of each letter on a first row and the second appearance on a second row. Preserve scan order within each row.",
		input: "- The first line is the starting row, a string of uppercase letters. Each letter used occurs exactly twice.\n- The second line contains `R S`, the rotation amount and number of shuffles.",
		output: "Print the first-appearance row on the first line and the second-appearance row on the second line. Write each row as a single word.",
		constraints: "The starting row has 4 to 52 letters, and $0 \\le R,S \\le 10^{12}$.",
		hints: ['One shuffle always moves a card at a given position to the same destination, whatever letter it has.', 'Mark positions you have already placed in a cycle, then reduce S modulo the cycle length.'],
		rubric: ['Use right-first interleaving and left rotation', 'Handle huge counts, including zero', 'Preserve order when splitting appearances'],
		sourceRefs: [paperReference(2026, 'Q2(a)')],
		examples: cases(['AABBCCDD\n1 2', 'ADCB\nACDB', 'The first shuffle makes `ACADBDBC` and the second makes `ADCBACDB`. The first appearances give `ADCB`, and the second appearances give `ACDB`.'], ['AABB\n0 0', 'AB\nAB']),
		tests: cases(['AABB\n0 1', 'BA\nBA'], ['AABBCC\n9 1', 'ACB\nBAC'], ['ABACBDCD\n0 43', 'BADC\nBADC'], ['AABBCCDD\n7 1000000000000', 'ABCD\nABCD'])
	},
	{
		id: 'single-drop-rank', title: 'Single-drop rank',
		unitId: 'greedy-ranking', marks: 8, difficulty: 'Stretch',
		skill: 'Unrank digit strings by counting suffixes of a fixed length',
		prompt: "Look at positive integers written in base six, using digits 0 through 5 without leading zeroes. A drop occurs when a digit is strictly smaller than the digit immediately before it. Equal neighbours do not create a drop.\n\nOrder the numbers that have exactly one drop by increasing numerical value. Find the one at rank `K`, counting from 1.",
		input: "A single line contains `K`, a rank written as a decimal integer.",
		output: "Print the base-six digits of the number of rank `K`, without spaces.",
		constraints: "$1 \\le K \\le 10^{10}$.",
		hints: [
			'Numerical order uses shorter representations before longer ones. For a fixed length, which digit order applies?',
			'Count completions by remaining digit positions, previous digit and whether the required drop already happened. Use this count to skip whole prefix groups.'
		],
		rubric: ['Exclude leading zeroes and count strict drops correctly', 'Count completions without enumerating candidates', 'Unrank in length-first numerical order with 1-based K'],
		sourceRefs: [paperReference(2026, 'Q3(b)'), paperReference(2026, 'Q3(c)')],
		examples: cases(['1', '10', 'No one-digit number has a drop. The next number in base six is `10`, whose second digit is smaller than its first. It has rank 1.'], ['57', '250']),
		tests: cases(['16', '100'], ['100', '422'], ['900', '11425'], ['2500', '44135'], ['10000000000', '2444444445555001111112223333344455'])
	},
	{
		id: 'hex-edge-rounds', title: 'Hex edge rounds',
		unitId: 'state-simulation', marks: 8, difficulty: 'Stretch',
		skill: 'Simulate shared hexagon edges, circular movement and ordered claims',
		prompt: "A board contains hexagonal tiles at zero-based coordinates (`row`, `column`). Each tile has six sides, numbered 0 through 5. From a tile, the neighbouring offsets in side order are $(-1,0)$, $(-1,1)$, $(0,1)$, $(1,0)$, $(1,-1)$ and $(0,-1)$. If a neighbour is on the board, the two tiles share the edge. Side $s$ on one is side $(s+3) \\bmod 6$ on the other. All edges start unmarked.\n\nRed moves first in each round, then blue. Tile order is row by row from the top left. Both players’ markers start on the first tile.\n\n- In the first `P` rounds, move your marker forward by your jump along the cyclic tile order and choose the resulting tile.\n- In the next `Q` rounds, consider tiles with fewer than six edges of your colour. Choose the tile with the most edges of your colour, breaking ties by earlier tile order. If there is no such tile, skip the turn.\n\nOn the chosen tile, mark its lowest-numbered unmarked edge with your colour. If all six are marked, overwrite the lowest-numbered edge of the other colour, if one exists.\n\nAfter all rounds, a tile scores one point for whichever colour marks more of its edges. Tied tiles score zero.",
		input: "- The first line contains `H W`, the height and width of the board.\n- The second line contains the red and blue jumps, in that order.\n- The third line contains `P Q`, the number of rounds in each phase.",
		output: "Print the red and blue tile scores on one line, separated by a space.",
		constraints: "- $1 \\le H,W \\le 12$.\n- Each jump is from 1 to $10^9$ and each round count is from 0 to 200.",
		hints: ['When both tiles can name an edge, the two names must lead to the same colour.', 'In later rounds, pick the tile before applying the edge priority.'],
		rubric: ['Resolve all six opposite sides correctly', 'Update red and blue separately in fixed order', 'Apply both phases, tile and edge tie-breaks, and final scoring'],
		sourceRefs: [paperReference(2022, 'Q2(a)')],
		examples: cases(['1 2\n1 1\n4 2', '1 1', 'After the final round, the left tile has two red edges and four blue edges. The right tile has five red edges and one blue edge. Each colour scores one tile.'], ['2 2\n2 1\n5 3', '2 1']),
		tests: cases(['1 1\n1 1\n0 0', '0 0'], ['1 1\n1 2\n3 0', '0 0'], ['1 2\n1 3\n1 0', '0 0'], ['3 4\n17 5\n19 7', '5 1'], ['4 3\n6 8\n3 21', '3 4'])
	},
	{
		id: 'shape-assembly', title: 'Shape assembly',
		unitId: 'enumeration-search', marks: 8, difficulty: 'Stretch',
		skill: 'Enumerate tile poses and normalise under the full square symmetry group',
		prompt: "Two patterns are made of edge-connected unit squares. You can translate either pattern by whole cells, rotate it by a multiple of 90° or reflect it. Join the patterns without any overlap and with at least one full edge shared between them.\n\nCount the distinct shapes the joins can produce. Only the combined set of occupied squares matters. Treat two results as the same shape if one can be translated, rotated or reflected to match the other.",
		input: "- The first line contains the first pattern’s height and width. The following lines give its rows.\n- The next line contains the second pattern’s height and width. The remaining lines give its rows.\n\nEach row is a string of the given width. `#` marks an occupied square and `.` marks an empty square. Each pattern has at least one occupied square, and its occupied squares are edge-connected.",
		output: "Print the number of distinct joined shapes as one integer.",
		constraints: "Every height and width is from 1 to 6.",
		hints: ['Hold one pattern fixed. A global rotation or reflection can always bring it back to its input orientation.', 'Once a placement is valid, produce a representation of its union for each of the eight orientations. Choose one canonical representation.'],
		rubric: ['Consider all relative orientations and contacting translations', 'Reject overlap and diagonal-only contact', 'Normalise and deduplicate the combined occupied sets under every allowed symmetry'],
		sourceRefs: [paperReference(2023, 'Q2(a)'), paperReference(2023, 'Q2(c)')],
		examples: cases(['1 1\n#\n1 1\n#', '1', 'Two unit squares can share an edge horizontally or vertically. A quarter turn maps one result to the other, so there is one distinct shape.'], ['1 2\n##\n1 1\n#', '2']),
		tests: cases(
			['1 2\n##\n1 2\n##', '4'], ['2 2\n##\n#.\n1 2\n##', '8'],
			['2 3\n###\n.#.\n2 2\n##\n#.', '21'], ['2 2\n##\n##\n2 2\n##\n##', '2'],
			['2 3\n###\n#..\n2 3\n###\n#..', '64'],
			['2 2\n##\n##\n1 1\n#', '1'], ['4 3\n##.\n.##\n..#\n..#\n3 3\n###\n#..\n#..', '71']
		)
	},
	{
		id: 'river-claims', title: 'River claims',
		unitId: 'state-simulation', marks: 8, difficulty: 'Stretch',
		skill: 'Simulate alternating transfers with component priorities and tie rules',
		prompt: "A grid has red, green and blocked cells. A territory is a maximal group of nonblocked cells connected across horizontal or vertical edges. A mixed territory has both colours. Red and green take turns, starting with red, until there are no mixed territories.\n\nOn your turn:\n\n1. Choose the mixed territory with the fewest opposing cells. If tied, choose the one with the most cells of your colour. If still tied, choose the one containing the earliest cell in grid order, read left to right and top to bottom.\n2. In that territory, find the earliest cell of your colour that shares an edge with an opposing cell. Make your chosen cell blocked and change its earliest edge-adjacent opposing cell to your colour.\n3. Recompute the territories after the changes.",
		input: "- The first line contains `H W`, the grid height and width.\n- Each of the next `H` lines contains `W` characters. `R` is red, `G` is green and `#` is blocked.",
		output: "Print the number of red-only territories and the number of green-only territories on one line, separated by a space.",
		constraints: "$1 \\le H,W \\le 12$.",
		hints: ['Represent each component by its cells and the count of each colour. Which tuple gives the chosen ordering?', 'One cell is blocked on every move. What property guarantees termination?'],
		rubric: ['Recompute components after each board mutation', 'Use the correct key for components and both cells', 'Alternate turns and score only final monochromatic components'],
		sourceRefs: [paperReference(2025, 'Q2(a)')],
		examples: cases(['1 4\nRGRG', '1 0', 'The single row changes from `RGRG` to `#RRG` on red’s turn, then to `#RG#` on green’s turn. Red’s final move gives `##R#`, with one red territory and no green territories.'], ['3 3\nRRG\nGR#\nRGG', '2 1']),
		tests: cases(
			['1 1\n#', '0 0'], ['1 2\nRG', '1 0'], ['2 4\nRRG#\n#GRG', '1 1'],
			['4 4\nRGG#\nR#GR\nGRG#\nRRGG', '1 4'], ['3 4\n#R#G\n#R#G\n#R#G', '1 1'],
			['1 7\nRGRGRRG', '2 1'], ['1 7\nRRG#RGR', '3 1'],
			['1 7\nRGRG#RG', '2 1'], ['1 7\nRRRG#RG', '2 1']
		)
	},
	{
		id: 'duet-scheduler', title: 'Duet scheduler',
		unitId: 'enumeration-search', marks: 9, difficulty: 'Stretch',
		skill: 'Branch on exact event times with simultaneous finishes and acceleration',
		prompt: "Each job requires a positive amount of work. A job can start with one worker, processing one unit of work per unit of time, or with two workers, processing twice as fast. A running job with one worker may gain a second worker once. Jobs can never slow down, pause or restart. Workers on different jobs are independent.\n\nAt time zero and whenever any jobs finish, decide which unused jobs to start and which running one-worker jobs to upgrade. Apply all these decisions at that instant. Simultaneous finishes produce one mark. The schedule’s marks are time zero and the finish times.\n\nA length is measurable if it is a positive difference between two marks in one valid schedule. Count the distinct measurable lengths over all schedules, including fractions.",
		input: "- The first line contains `N`, the number of jobs.\n- The second line contains `N` space-separated positive integers, giving the work required by each job.",
		output: "Print the number of distinct positive measurable lengths as one integer.",
		constraints: "There are 1 to 4 jobs. Each has 1 to 5000 units of work.",
		hints: [
			'Jump directly to the earliest finish time; there are no new decisions between finishes.',
			'A possible upgrade halves the remaining time. How many factors of two can a schedule introduce, given at most N job finishes?',
			'For each schedule, compare each new finish with every earlier mark. You can reuse results for equivalent remaining-work states.'
		],
		rubric: ['Handle unused, one-worker, two-worker and completed jobs distinctly', 'Advance to the exact next event and finish simultaneous jobs together', 'Enumerate choices only at a mark', 'Deduplicate positive intervals without floating-point error'],
		sourceRefs: [paperReference(2025, 'Q3(a)')],
		examples: cases(['1\n2', '2', 'The only job requires two units of work. Starting it at time zero with one worker gives a span of 2. Starting it with two workers gives a span of 1.'], ['2\n2 3', '11']),
		tests: cases(['2\n3 4', '13'], ['3\n1 2 3', '31'], ['3\n1 1 1', '15'], ['4\n2 3 7 8', '159'], ['4\n1 1 1 1', '34'], ['4\n1 2 4 8', '132'])
	}
];
