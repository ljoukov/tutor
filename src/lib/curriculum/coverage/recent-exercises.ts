import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

function cases(...pairs: [input: string, output: string][]) {
	return pairs.map(([input, output]) => ({ input, output }));
}

export const training2022To2026: PracticeQuestion[] = [
	{
		id: 'parking-preference-rank', title: 'Parking preference rank',
		unitId: 'greedy-ranking', marks: 8, difficulty: 'Stretch',
		skill: 'Unrank a product of independent choice sets',
		prompt: 'Cars 1 through N arrive in that order. Each car takes the first vacant bay at or after its preferred bay. If there is no such bay, the car cannot park. Bays are numbered 1 through N.\n\nThe first line gives the N car numbers in their target bay order, as a permutation of 1 through N, where 1 ≤ N ≤ 20. The second line gives a rank K, from 1 to 10^22. List every preference vector that produces the target, in lexicographic order by car 1’s preference, then car 2’s, and so on. Print the Kth vector, or NONE if it does not exist.',
		hints: [
			'With earlier cars in their required bays, how far left can the current car start without parking too early?',
			'Every legal preference for this car leads to the same board for the next arrival. How many suffix vectors are in each group?'
		],
		rubric: ['Identify all legal preferences for each arriving car', 'Count equal-sized suffix groups', 'Use 1-based ranks and reject nonexistent lists'],
		sourceRefs: [paperReference(2022, 'Q3(a)')],
		examples: cases(['2 1 3\n3', '2 1 3'], ['4 3 2 1\n2', 'NONE']),
		starterCode: 'order = list(map(int, input().split()))\nrank = int(input())\n',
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
		prompt: 'Positions 1 through N are arranged in a line. Select exactly K positions, with no two selected positions consecutive and with position F forbidden. Read N, K and F on one line, where 1 ≤ N ≤ 200, 0 ≤ K ≤ N and 1 ≤ F ≤ N. Print the exact number of selections. An empty selection counts once.',
		hints: ['The forbidden position divides the row into two independent shorter rows.', 'Either count by last position and selections left, or shift a row’s selected indices to remove the separation requirement.'],
		rubric: ['Exclude F and adjacent selected indices', 'Account for every split of the K picks', 'Use exact integer counts, including zero'],
		sourceRefs: [paperReference(2023, 'Q1(c)'), paperReference(2023, 'Q1(d)')],
		examples: cases(['5 2 3', '4'], ['1 0 1', '1']),
		starterCode: 'length, picks, forbidden = map(int, input().split())\n',
		tests: cases(['1 1 1', '0'], ['8 3 1', '10'], ['8 3 5', '13'], ['20 7 9', '2269'], ['200 50 112', '22588582448670526461321586150187580388608'])
	},
	{
		id: 'shape-cavities', title: 'Shape cavities',
		unitId: 'grid-graphs', marks: 5, difficulty: 'Core',
		skill: 'Distinguish enclosed regions from the exterior',
		prompt: 'A rectangular map contains occupied cells (#) and empty cells (.). A hole is a connected component of empty cells that does not touch the map boundary. Use horizontal and vertical neighbours only.\n\nRead the height and width, each from 1 to 70, then the map rows. Print the number of holes followed by the total number of cells inside those holes.',
		hints: ['Which empty cells can you rule out by starting a flood fill at the border?', 'After marking empty cells reachable from outside, visit each remaining component once.'],
		rubric: ['Respect only edge neighbours', 'Exclude any empty region touching the border', 'Count both regions and their total area'],
		sourceRefs: [paperReference(2023, 'Q2(d)')],
		examples: cases(['3 3\n###\n#.#\n###', '1 1'], ['3 5\n#####\n#.#.#\n#####', '2 2']),
		starterCode: 'rows, columns = map(int, input().split())\ngrid = [input().strip() for _ in range(rows)]\n',
		tests: cases(
			['4 5\n#####\n#...#\n#.#.#\n#####', '1 5'], ['3 3\n#.#\n#.#\n###', '0 0'],
			['3 3\n###\n#.#\n##.', '1 1'], ['1 1\n.', '0 0'], ['2 2\n##\n##', '0 0']
		)
	},
	{
		id: 'bounded-packs', title: 'Bounded packs',
		unitId: 'dynamic-programming', marks: 7, difficulty: 'Stretch',
		skill: 'Count bounded compositions using exact integer arithmetic',
		prompt: 'There are N differently labelled bins, each with a maximum capacity. Count the distinct vectors of occupancies using exactly T identical items. Each occupancy may be zero.\n\nRead N and T on the first line, where 1 ≤ N ≤ 40 and 0 ≤ T ≤ 1,000. The next line gives N capacities, each from 0 to 1,000. Print the exact count.',
		hints: ['After some bins have been considered, count ways for each possible total so far.', 'For a fixed total in the next row, its contributions are a consecutive window in the previous row.'],
		rubric: ['Treat bins as labelled and items as identical', 'Respect capacity bounds', 'Use exact arithmetic and get the zero-item case right'],
		sourceRefs: [paperReference(2023, 'Q3(d)')],
		examples: cases(['3 3\n1 2 3', '6'], ['4 6\n1 2 3 4', '20']),
		starterCode: 'bins, total = map(int, input().split())\ncapacity = list(map(int, input().split()))\n',
		tests: cases(
			['4 8\n2 3 4 5', '49'], ['3 0\n4 5 6', '1'], ['3 7\n1 2 3', '0'],
			['2 2\n0 2', '1'],
			['40 1000\n' + Array(40).fill('1000').join(' '), '105874276643986989622292783355757895936331589882839167750835440592989216']
		)
	},
	{
		id: 'stream-fragment', title: 'Stream fragment',
		unitId: 'strings-digits', marks: 6, difficulty: 'Core',
		skill: 'Find overlapping substring occurrences across integer boundaries',
		prompt: 'Join the decimal representations of every integer from L to R, in increasing order, without separators. Find a given nonempty string of decimal digits in this stream. An occurrence may begin in one number and finish in another. Count overlapping matches separately.\n\nRead L and R on the first line, with 1 ≤ L ≤ R ≤ 100,000. Read a target of at most 100 digits on the second line. Print the 1-based index of its first occurrence and the number of occurrences. Use -1 0 if there are none.',
		hints: ['A match is allowed to cross any number boundary. How can part of a previous number still be available for matching?', 'After a match, a following match may start one digit later. Do not jump over the entire previous match.'],
		rubric: ['Concatenate all required integers in order', 'Include crossing and overlapping instances', 'Use one-based indices and handle no match'],
		sourceRefs: [paperReference(2024, 'Q1(c)')],
		examples: cases(['8 12\n8910', '1 1'], ['11 11\n1', '1 2']),
		starterCode: 'first, last = map(int, input().split())\nneedle = input().strip()\n',
		tests: cases(['98 103\n010', '7 1'], ['98 104\n0010', '6 1'], ['99 105\n10', '3 6'], ['1 12\n22', '-1 0'], ['111 111\n11', '1 2'])
	},
	{
		id: 'mirror-change', title: 'Mirror change',
		unitId: 'strings-digits', marks: 7, difficulty: 'Stretch',
		skill: 'Optimise a sum of palindromes with deterministic tie-breaking',
		prompt: 'A mirror coin has a positive face value whose decimal digits read identically in both directions. Coins of every such value are available, with unlimited copies of each.\n\nRead an integer from 1 through 5,000. Print a nondecreasing list of mirror coin values adding to it. Use as few coins as possible. Among equal-length lists, print the lexicographically smallest one, comparing the coin values numerically.',
		hints: ['Check whether a one-coin solution exists before comparing pairs.', 'When two lists have the same number of coins, order their values before comparing. You can also keep the best list for each smaller total.'],
		rubric: ['Generate valid palindromes without leading zeroes', 'Minimise the number of coins', 'Allow repeated values and resolve ties lexicographically'],
		sourceRefs: [paperReference(2025, 'Q1(a)')],
		examples: cases(['18', '7 11'], ['21', '1 9 11']),
		starterCode: 'amount = int(input())\n',
		tests: cases(['1', '1'], ['11', '11'], ['32', '1 9 22'], ['51', '7 44'], ['1030', '101 929'], ['5000', '6 4994'])
	},
	{
		id: 'ring-draft', title: 'Ring draft',
		unitId: 'state-simulation', marks: 6, difficulty: 'Core',
		skill: 'Simulate circular selection with large jumps and removed positions',
		prompt: 'Seats 1 through N form a ring. Red and green take turns, beginning with red. The next count starts at seat 1, or later at the successor of the seat just taken. Count only available seats, including a revisit if the circle wraps. Red takes the Rth seat and green takes the Gth. Remove each taken seat from future counts.\n\nRead N, R and G, with 1 ≤ N ≤ 5,000 and 1 ≤ R, G ≤ 10^18. Print the assigned colours as a word of N letters R or G, in the original seat order.',
		hints: ['Where should the next count start after deleting a seat from your available list?', 'A full pass over the remaining list leaves the same position. Reduce the count by the number of remaining seats.'],
		rubric: ['Skip previously taken seats', 'Handle first and final removals and wrapping', 'Return colours in seat rather than turn order'],
		sourceRefs: [paperReference(2025, 'Q2(b)'), paperReference(2025, 'Q2(c)')],
		examples: cases(['6 3 3', 'GGRRRG'], ['6 4 2', 'RGGRRG']),
		starterCode: 'seats, red_jump, green_jump = map(int, input().split())\n',
		tests: cases(['1 12 13', 'R'], ['9 1 2', 'RRGRRGRGG'], ['10 11 13', 'RGRRGGGRGR'], ['7 1000000000000000000 2', 'RRGGGRR'], ['8 4 9', 'GRRRGGRG'])
	},
	{
		id: 'safe-transfer', title: 'Safe transfer',
		unitId: 'state-simulation', marks: 7, difficulty: 'Stretch',
		skill: 'Compare candidate board changes using connected components and fixed ties',
		prompt: 'A rectangular board contains red cells (R), green cells (G), and empty cells (.). Red may make one move by vacating one R cell and turning an edge-adjacent G cell into R. After the move, a safe red component is a connected component of nonempty cells that contains only R. Connections are horizontal and vertical.\n\nRead the height and width, both from 1 through 8, then the board rows. Find the first legal move whose resulting board contains a safe red component. Compare moves by ascending source cell number, then ascending destination cell number. Cells are numbered from 1 in row-major order. Print the two numbers, or NONE. The original board has no safe red component.',
		hints: ['List source and destination candidates in numerical order.', 'Try each move on the original board, not on the board produced by a failed candidate.', 'When checking a component, follow occupied neighbours of both colours.'],
		rubric: ['Generate only valid adjacent transfers', 'Keep trial moves independent', 'Test for a single-colour component after each move', 'Resolve ties by cell number'],
		sourceRefs: [paperReference(2025, 'Q2(d)')],
		examples: cases(['3 3\nRRG\nGR.\nRGG', '2 3'], ['1 3\nG.G', 'NONE']),
		starterCode: 'rows, columns = map(int, input().split())\ngrid = [input().strip() for _ in range(rows)]\n',
		tests: cases(['1 2\nRG', '1 2'], ['1 3\nRRG', '2 3'], ['2 2\nRG\nGR', 'NONE'], ['3 3\nRGR\n.G.\nGR.', '8 7'])
	},
	{
		id: 'clock-intervals', title: 'Clock intervals',
		unitId: 'enumeration-search', marks: 7, difficulty: 'Stretch',
		skill: 'Enumerate event schedules and deduplicate elapsed intervals',
		prompt: 'Several independent countdown clocks are initially stopped. Each can run one time for its full duration. You may start any subset at time 0 or whenever another clock stops. A running clock continues uninterrupted. The marks are time 0 and each stopping time, and an interval is the nonnegative time between two marks from the same schedule. Count zero as an interval.\n\nThe first line gives N, from 1 to 9. The next line gives N positive integer durations, each at most 10^9. Over all schedules, print the number of distinct interval lengths.',
		hints: [
			'Follow a stopping time backwards through the clock starts that led to it. What kind of sum represents that time?',
			'Starting two chains of distinct clocks together can make a difference of two subset sums.'
		],
		rubric: ['Model possible marks, including simultaneous starts and stops', 'Count differences from the same schedule', 'Deduplicate elapsed times and include zero'],
		sourceRefs: [paperReference(2025, 'Q3(a)'), paperReference(2025, 'Q3(c)')],
		examples: cases(['2\n1 2', '4'], ['3\n2 3 7', '12']),
		starterCode: 'count = int(input())\ndurations = list(map(int, input().split()))\n',
		tests: cases(
			['1\n9', '2'], ['3\n2 2 2', '4'], ['5\n1 2 4 8 16', '32'], ['5\n3 3 3 3 3', '6'],
			['5\n5 7 11 13 19', '48'], ['5\n20 37 44 46 87', '111'], ['9\n1 3 9 27 81 243 729 2187 6561', '9842']
		)
	},
	{
		id: 'tile-address', title: 'Tile address',
		unitId: 'integer-arithmetic', marks: 6, difficulty: 'Core',
		skill: 'Encode and decode coordinates with nested base-three digits',
		prompt: 'Divide a square into a 3×3 grid labelled ABC on the top row, DEF in the middle, and GHI on the bottom. Recursively divide each cell the same way. An address is one letter per level, from the largest cell down to the smallest. Coordinates are zero-based from the bottom-left, with x increasing right and y increasing up.\n\nRead one line, either DECODE followed by a valid address of 1 to 16 letters, or ENCODE followed by the number of levels L (1 to 16) and valid coordinates x and y in a square of side 3^L. For DECODE print x y. For ENCODE print the complete L-letter address, retaining any leading subdivision letters.',
		hints: ['At each step, select a horizontal and vertical subdivision independently.', 'The letters are written top-to-bottom, but y is measured bottom-to-top. Convert between the two at each level.'],
		rubric: ['Use base-three arithmetic for both dimensions', 'Respect the lower-left origin and output order', 'Read and write the requested number of levels'],
		sourceRefs: [paperReference(2026, 'Q1(a)'), paperReference(2026, 'Q1(b)')],
		examples: cases(['DECODE AI', '2 6'], ['ENCODE 3 13 5', 'HEB']),
		starterCode: 'command, *arguments = input().split()\n',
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
		prompt: 'A row of cards has two copies of each letter that appears in it. A shuffle divides it into equal halves, interleaves the halves starting with the right half, then rotates the new row left by R positions. Repeat that exact shuffle S times. Finally scan left to right: place each letter’s first appearance in one output row and its second appearance in a second output row, keeping scan order in both.\n\nThe first input line gives the starting row: 4 to 52 uppercase letters, each used letter appearing exactly twice. The second line gives R and S, from 0 to 10^12. Print the two resulting rows, one per line, with the row of first occurrences first.',
		hints: ['One shuffle always moves a card at a given position to the same destination, whatever letter it has.', 'Mark positions you have already placed in a cycle, then reduce S modulo the cycle length.'],
		rubric: ['Use right-first interleaving and left rotation', 'Handle huge counts, including zero', 'Preserve order when splitting appearances'],
		sourceRefs: [paperReference(2026, 'Q2(a)')],
		examples: cases(['AABBCCDD\n1 2', 'ADCB\nACDB'], ['AABB\n0 0', 'AB\nAB']),
		starterCode: 'cards = input().strip()\nrotation, rounds = map(int, input().split())\n',
		tests: cases(['AABB\n0 1', 'BA\nBA'], ['AABBCC\n9 1', 'ACB\nBAC'], ['ABACBDCD\n0 43', 'BADC\nBADC'], ['AABBCCDD\n7 1000000000000', 'ABCD\nABCD'])
	},
	{
		id: 'single-drop-rank', title: 'Single-drop rank',
		unitId: 'greedy-ranking', marks: 8, difficulty: 'Stretch',
		skill: 'Unrank digit strings by counting suffixes of a fixed length',
		prompt: 'Look at positive integers written in base six, using digits 0 through 5 without leading zeroes. A drop is an index where a digit is strictly smaller than the digit immediately before it. Equal neighbours do not drop. Take the integers with exactly one drop in increasing numerical order.\n\nRead a decimal rank K, where 1 ≤ K ≤ 10^10, and print the base-six representation of the Kth integer in this list. The first valid representation has rank 1.',
		hints: [
			'Numerical order uses shorter representations before longer ones. For a fixed length, which digit order applies?',
			'Count completions by remaining digit positions, previous digit and whether the required drop already happened. Use this count to skip whole prefix groups.'
		],
		rubric: ['Exclude leading zeroes and count strict drops correctly', 'Count completions without enumerating candidates', 'Unrank in length-first numerical order with 1-based K'],
		sourceRefs: [paperReference(2026, 'Q3(b)'), paperReference(2026, 'Q3(c)')],
		examples: cases(['1', '10'], ['57', '250']),
		starterCode: 'rank = int(input())\n',
		tests: cases(['16', '100'], ['100', '422'], ['900', '11425'], ['2500', '44135'], ['10000000000', '2444444445555001111112223333344455'])
	},
	{
		id: 'hex-edge-rounds', title: 'Hex edge rounds',
		unitId: 'state-simulation', marks: 8, difficulty: 'Stretch',
		skill: 'Simulate shared hexagon edges, circular movement and ordered claims',
		prompt: 'A grid of H rows and W columns contains hexagonal tiles with zero-based coordinates. Number a tile’s sides 0 to 5, with neighbouring coordinate differences (-1,0), (-1,1), (0,1), (1,0), (1,-1), (0,-1), in that order. If the neighbour is on the board, its opposite side is the same edge. All edges start unmarked.\n\nEach round red takes a turn, then blue. Both markers start at the first tile, with tiles listed in row-major order. In each of the first P rounds a player advances its own marker by its jump J along that cyclic list and chooses its destination tile. In the next Q rounds, it instead chooses among tiles on which it does not own all six sides. Choose the tile with the most sides of its own colour, breaking ties by earlier row-major position.\n\nOn the chosen tile, mark the lowest-numbered unmarked edge with your colour. If none are unmarked, overwrite the lowest-numbered edge of the other colour. If no such edge or tile exists, do nothing. After all rounds, a tile scores for whichever colour owns more of its edges. Ties do not score.\n\nThe input lines are H W, the red and blue jump sizes, and P Q. Each dimension is from 1 to 12, each jump from 1 to 10^9 and each round count from 0 to 200. Print the red and blue tile scores.',
		hints: ['When both tiles can name an edge, the two names must lead to the same colour.', 'In later rounds, pick the tile before applying the edge priority.'],
		rubric: ['Resolve all six opposite sides correctly', 'Update red and blue separately in fixed order', 'Apply both phases, tile and edge tie-breaks, and final scoring'],
		sourceRefs: [paperReference(2022, 'Q2(a)')],
		examples: cases(['1 2\n1 1\n4 2', '1 1'], ['2 2\n2 1\n5 3', '2 1']),
		starterCode: 'height, width = map(int, input().split())\nred_jump, blue_jump = map(int, input().split())\nwandering, local = map(int, input().split())\n',
		tests: cases(['1 1\n1 1\n0 0', '0 0'], ['1 1\n1 2\n3 0', '0 0'], ['1 2\n1 3\n1 0', '0 0'], ['3 4\n17 5\n19 7', '5 1'], ['4 3\n6 8\n3 21', '3 4'])
	},
	{
		id: 'shape-assembly', title: 'Shape assembly',
		unitId: 'enumeration-search', marks: 8, difficulty: 'Stretch',
		skill: 'Enumerate tile poses and normalise under the full square symmetry group',
		prompt: 'Two patterns each occupy an edge-connected set of unit grid cells. Translate, rotate by multiples of 90 degrees, or reflect either pattern. A join is valid only when the occupied sets do not overlap and at least one edge is shared by the two sets.\n\nCount distinct unions of the occupied cells. Two unions are the same if translation, rotation or reflection maps one to the other. The origin of individual cells no longer matters after joining.\n\nRead the height and width of the first pattern, then its rows of # and . characters. Read the second pattern in the same format. Dimensions are from 1 through 6 and each pattern contains at least one occupied cell. Print the count.',
		hints: ['Hold one pattern fixed. A global rotation or reflection can always bring it back to its input orientation.', 'Once a placement is valid, produce a representation of its union for each of the eight orientations. Choose one canonical representation.'],
		rubric: ['Consider all relative orientations and contacting translations', 'Reject overlap and diagonal-only contact', 'Normalise and deduplicate the combined occupied sets under every allowed symmetry'],
		sourceRefs: [paperReference(2023, 'Q2(a)'), paperReference(2023, 'Q2(c)')],
		examples: cases(['1 1\n#\n1 1\n#', '1'], ['1 2\n##\n1 1\n#', '2']),
		starterCode: 'def panel():\n    rows, columns = map(int, input().split())\n    return [input().strip() for _ in range(rows)]\n\nfirst = panel()\nsecond = panel()\n',
		tests: cases(
			['1 2\n##\n1 2\n##', '4'], ['2 2\n##\n#.\n1 2\n##', '8'],
			['2 3\n###\n.#.\n2 2\n##\n#.', '21'], ['2 2\n##\n##\n2 2\n##\n##', '2'],
			['2 2\n##\n##\n1 1\n#', '1'], ['4 3\n##.\n.##\n..#\n..#\n3 3\n###\n#..\n#..', '71']
		)
	},
	{
		id: 'river-claims', title: 'River claims',
		unitId: 'state-simulation', marks: 8, difficulty: 'Stretch',
		skill: 'Simulate alternating transfers with component priorities and tie rules',
		prompt: 'A grid contains red cells (R), green cells (G) and blocked cells (#). A territory is an edge-connected component of nonblocked cells; a mixed territory contains both colours. Red and green alternate turns, starting with red, until no territory is mixed.\n\nOn each turn choose the mixed territory with the fewest opposing cells. Break a tie in favour of the territory with more cells of the current player’s colour, then the one containing the earliest cell in row-major order. Within the chosen territory, find the earliest current-player cell bordering an enemy. Make this cell blocked and recolour its earliest adjacent enemy cell to the current player’s colour. Recompute territories after every move.\n\nRead H W, from 1 through 12, then H rows. Print the counts of red-only and green-only territories in that order.',
		hints: ['Represent each component by its cells and the count of each colour. Which tuple gives the chosen ordering?', 'One cell is blocked on every move. What property guarantees termination?'],
		rubric: ['Recompute components after each board mutation', 'Use the correct key for components and both cells', 'Alternate turns and score only final monochromatic components'],
		sourceRefs: [paperReference(2025, 'Q2(a)')],
		examples: cases(['1 4\nRGRG', '1 0'], ['3 3\nRRG\nGR#\nRGG', '2 1']),
		starterCode: 'height, width = map(int, input().split())\nboard = [list(input().strip()) for _ in range(height)]\n',
		tests: cases(['1 1\n#', '0 0'], ['1 2\nRG', '1 0'], ['2 4\nRRG#\n#GRG', '1 1'], ['4 4\nRGG#\nR#GR\nGRG#\nRRGG', '1 4'], ['3 4\n#R#G\n#R#G\n#R#G', '1 1'])
	},
	{
		id: 'duet-scheduler', title: 'Duet scheduler',
		unitId: 'enumeration-search', marks: 9, difficulty: 'Stretch',
		skill: 'Branch on exact event times with simultaneous finishes and acceleration',
		prompt: 'Each of N jobs has an integer amount of work. A job can start with one worker (one unit of work per unit of time) or two workers (two units per unit of time). A job with one worker may gain a second worker later but cannot slow down, pause, or restart. Jobs have independent workers, so their allocations do not constrain each other.\n\nAt time zero and immediately after any job finishes, decide independently which unused jobs to start and which running one-worker jobs to upgrade. Decide all changes together at that instant. Jobs finishing at the same instant produce just one mark. The marks are time zero and the finish instants. A length is measurable if it is the positive difference between two marks in one valid schedule.\n\nRead N (1 to 4), then N job lengths (1 to 5,000). Over all valid schedules, count distinct positive measurable lengths. Use exact arithmetic.',
		hints: [
			'Jump directly to the earliest finish time; there are no new decisions between finishes.',
			'A possible upgrade halves the remaining time. How many factors of two can a schedule introduce, given at most N job finishes?',
			'For each schedule, compare each new finish with every earlier mark. You can reuse results for equivalent remaining-work states.'
		],
		rubric: ['Handle unused, one-worker, two-worker and completed jobs distinctly', 'Advance to the exact next event and finish simultaneous jobs together', 'Enumerate choices only at a mark', 'Deduplicate positive intervals without floating-point error'],
		sourceRefs: [paperReference(2025, 'Q3(a)')],
		examples: cases(['1\n2', '2'], ['2\n2 3', '11']),
		starterCode: 'jobs = int(input())\nlengths = list(map(int, input().split()))\n',
		tests: cases(['2\n3 4', '13'], ['3\n1 2 3', '31'], ['3\n1 1 1', '15'], ['4\n2 3 7 8', '159'], ['4\n1 1 1 1', '34'], ['4\n1 2 4 8', '132'])
	}
];
