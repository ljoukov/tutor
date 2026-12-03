import { paperReference } from '../papers';
import type { PracticeQuestion, Track } from '../types';

type Case = [input: string, output: string];

// Expected results were checked with independent Python implementations.
const cases = {
	'tagged-chip-score': [
		["12 3\n2 4 6 6 8", "3"],
		["7 2\n1 6 3 4", "2"],
		["20 3\n4 4 4 4", "6"],
		["14 2\n7 7 7 7", "12"],
		["9 1\n9 2 9 1", "3"],
		["6 4\n6 6", "1"],
		["20 10\n2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2", "43911"],
	],
	'ring-exchange': [
		["1 A\nA.AABBB", "AA.ABBB B"],
		["1 B\nA.AABBB", "ABAABB. A"],
		["0 A\n.ABABAB", ".ABABAB A"],
		["4 A\n.AAABBB", "B.AABBA A"],
		["100 B\nAB.ABAB", "DRAW"],
		["100 A\nA.BAABB", "DRAW"],
		["100 B\nBABB.AA", "LOSE A"],
		["0 B\nABABAB.", "ABABAB. B"],
	],
	'rewritten-prefix-counts': [
		["2 4\nPR", "1 0 2 1"],
		["0 2\nSSQP", "0 0 0 2"],
		["4 6\nQ", "0 1 3 2"],
		["3 0\nRPQ", "0 0 0 0"],
		["2 15\nQ", "0 1 1 0"],
		["5 18\nSPRP", "0 0 9 9"],
		["40 1099511627776\nR", "0 0 549755813888 549755813888"],
		["45 32000000001\nPRRS", "0 1 16000000001 15999999999"],
	],
	'prime-gap-pairs': [
		["3\n26 0\n26 25\n13 13", "1\n3\n1"],
		["3\n4 0\n5 1\n5 0", "1\n1\n0"],
		["3\n0 1\n3 6\n8 3", "0\n0\n1"],
		["2\n20 30\n21 19", "2\n1"],
		["2\n1000 900\n999 995", "23\n1"],
		["2\n100000 100000\n99991 5000", "810\n0"],
	],
	'rotor-roundtrip': [
		["0\nABCDEF\nABCDEF\nABCF", "DEFC"],
		["5\nBDFACE\nFEABCD\nAAABF", "BFFFE"],
		["1\nBDFACE\nFEABCD\nB", "F"],
		["6\nFABDCE\nCDEBFA\nAAAAAAA", "DEEFBFD"],
		["35\nFABCED\nABDFEC\nFEDCBABCDEF", "DCABFDDABBD"],
		["999999999999\nBDFACE\nFEABCD\nABCCCBABBAABDE", "BFEADDECCBCCEC"],
	],
	'shelf-cycle-distance': [
		["ABCDEF", "0"],
		["BCDAEF", "1"],
		["ABDEFC", "1"],
		["DCBAFE", "5"],
		["FEDCBA", "5"],
		["FBDCAE", "-1"],
		["BADCFE", "7"],
	],
	'pattern-in-trail': [
		["ANA\nBANANA", "4"],
		["CAR\nCART", "1"],
		["BBC\nBC", "0"],
		["BEE\nBEBEBEEE", "19"],
		["AAAA\nAAAAAAAAAA", "210"],
		["CAB\nCCCAAAABBBB", "48"],
		["AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "59870908646972742699313758"],
	],
	'one-click-fall': [
		["3 3 1\nAAB\nBCB\nABC\nC\nA\nAC", "CAC\nBCA\nABC\n4"],
		["2 2 3\nAB\nBA\nAC\nB", "AB\nBA\n0"],
		["2 1 2\nA\nA\nBCB", "C\nB\n2"],
		["3 2 4\nAB\nBA\nBA\nABC\nCAC", "CA\nBC\nBC\n20"],
		["3 3 3\nAAB\nBCB\nABC\nAC\nB\nBC", "ABC\nBCB\nABC\n4"],
		["1 3 25\nAAA\nA\nA\nA", "AAA\n75"],
	],
	'rank-composition': [
		["R\n1 2", "2"],
		["K\n7 31", "4 2 1"],
		["R\n2 1", "3"],
		["R\n1", "1"],
		["R\n4", "6"],
		["R\n2 4 1 1 2", "147"],
		["R\n4 4 4 4 4 4 4 4 4 4 4 4 4 4 4", "275226847611046"],
		["K\n1 1", "1"],
		["K\n4 4", "2 1 1"],
		["K\n10 147", "2 4 1 1 2"],
		["K\n60 275226847611046", "4 4 4 4 4 4 4 4 4 4 4 4 4 4 4"],
	],
	'base-multiplier-catalogue': [
		["10 125874", "2"],
		["10 1002", "NONE"],
		["2 512", "NONE"],
		["6 115", "NONE"],
		["6 245", "5"],
		["16 645", "NONE"],
		["10 142857", "2 3 4 5 6"],
		["16 1002003004", "NONE"],
		["16 291", "NONE"],
		["16 260", "4"],
	],
	'labelled-cube-walk': [
		["2 2 0\n12\n30", "0 0 E 1"],
		["2 2 1\n12\n30", "0 1 W 4"],
		["2 2 7\n12\n30", "1 0 W 6"],
		["1 1 5\n0", "0 0 W 5"],
		["1 3 8\n230", "0 0 W 3"],
		["3 3 30\n012\n230\n111", "1 1 E 5"],
		["2 4 150\n0000\n3333", "1 3 N 4"],
	],
	'sealed-jugs': [
		["4 9 6\n4 1 -1", "4"],
		["2 4 6\n1 -1 -1", "-1"],
		["3 5 7\n0 0 0", "0"],
		["7 11 13\n-1 11 -1", "1"],
		["5 8 11\n1 8 0", "7"],
		["6 7 11\n2 3 4", "-1"],
		["25 24 19\n0 2 19", "9"],
	],
} satisfies Record<string, Case[]>;

type TrainingSpec = Omit<PracticeQuestion, 'id' | 'marks' | 'examples' | 'tests' | 'sourceRefs'> & {
	id: keyof typeof cases;
};

function training(year: number, track: Track, spec: TrainingSpec): PracticeQuestion {
	const testCases = cases[spec.id].map(([input, output]) => ({ input, output }));
	return {
		...spec,
		marks: 4,
		sourceRefs: [paperReference(year, `Q${track}(a)`)],
		examples: testCases.slice(0, 2),
		tests: testCases.slice(2)
	};
}

export const training2007To2010: PracticeQuestion[] = [
	training(2007, 1, {
		id: 'tagged-chip-score',
		unitId: 'integer-arithmetic',
		title: 'Tagged chip score',
		prompt: `The first line contains a target T (1–500) and a group size K (1–18). The second line lists 1 to 18 chips, each tagged with a value from 1 to 50. Two chips at different positions are distinct even when their values match.

Award one point for each pair of equal-valued chips, and one point for each choice of exactly K chips whose values sum to T. A choice can contribute under both rules. Print the total score.`,
		skill: 'Count indexed subsets alongside equal-value pairs',
		difficulty: 'Core',
		hints: ['If 7 appears four times, how many ways can you choose two of those positions?', 'What changes if K is one, or K is larger than the number of available chips?'],
		rubric: ['Count equal-valued pairs by their positions', 'Count each group of K positions once', 'Let both rules contribute for the same group', 'Return zero for the group rule when K exceeds the chip count'],
		starterCode: `target, size = map(int, input().split())
values = list(map(int, input().split()))

# Print the score from both rules.
`
	}),
	training(2007, 2, {
		id: 'ring-exchange',
		unitId: 'state-simulation',
		title: 'Ring exchange',
		prompt: `The first line gives a number of turns (0–100) and the starting player A or B. The second line has seven characters: the centre at index 0 followed by six ring positions in clockwise order. It contains three As, three Bs and one dot for the vacancy.

A player moves one of their own tokens into the vacancy. A ring token can slide to a neighbouring ring vacancy, with positions 1 and 6 neighbours. A centre token can move to any ring vacancy. A ring token can move to the vacant centre only if at least one of its ring neighbours belongs to the other player.

On each turn, prefer a move that leaves the other player with no move. Otherwise prefer any move after which the other player cannot immediately leave you with no move. Otherwise consider every legal move. Within the best available category, choose the lowest source index. Alternate players after each move.

Before each requested move, if the player has no legal move, print LOSE and the player's letter. If a board and player recur before a requested move, print DRAW. Otherwise finish the requested moves and print the final board, a space, and the next player's letter.`,
		skill: 'Enumerate tactical ring moves and detect repeated turn states',
		difficulty: 'Stretch',
		hints: ['On A.AABBB, where is the vacancy and which two A tokens can fill it?', 'What can you learn by calling the same legal-move function for the other player on a candidate board?'],
		rubric: ['Wrap ring neighbours at positions 1 and 6', 'Apply the extra restriction when entering the centre', 'Select the correct tactical category before comparing indices', 'Differentiate a no-move result, a repeat, and a requested turn limit'],
		starterCode: `count, player = input().split()
board = input().strip()

# Simulate the requested turns.
`
	}),
	training(2007, 3, {
		id: 'rewritten-prefix-counts',
		unitId: 'dynamic-programming',
		title: 'Rewritten prefix counts',
		prompt: `The first line contains the number of rewrite rounds R (0–45) and a prefix length K (0–10^15). The second line is a nonempty starting string of up to 24 letters P, Q, R, or S.

In each round, simultaneously replace P with QR, Q with P, R with RS, and S with SR. The final string can be too large to write down. Print the counts of P, Q, R, S in its first K positions, in that order. If K exceeds the final length, count the entire string.`,
		skill: 'Skip complete rewrite subtrees when counting a large prefix',
		difficulty: 'Stretch',
		hints: ['What information about the full expansion of a single letter would you need if the entire expansion fits in the prefix?', 'Can you recurse into just the letter whose expansion contains the end of the requested prefix?'],
		rubric: ['Use simultaneous replacements in the correct order', 'Precompute complete lengths and letter counts', 'Descend only into a partially covered expansion', 'Handle zero rounds, an empty prefix, and large requests'],
		starterCode: `rounds, length = map(int, input().split())
text = input().strip()

# Count the four letters without constructing a huge string.
`
	}),
	training(2008, 1, {
		id: 'prime-gap-pairs',
		unitId: 'integer-arithmetic',
		title: 'Prime pairs within a gap',
		prompt: `The first line gives the number of queries Q (1–40). Each of the next Q lines gives a total T (0–100,000) and a maximum gap G (0–100,000). For each query, print the number of prime pairs p ≤ q with p + q = T and q − p ≤ G. Print one count per line. The two primes are allowed to be equal.`,
		skill: 'Sieve once and test unordered prime complements',
		difficulty: 'Core',
		hints: ['When deciding whether a smaller prime p contributes, how many candidate values can q have?', 'What is special about a gap of zero?'],
		rubric: ['Exclude 0 and 1 from the primes', 'Count each pair once with p ≤ q', 'Include a valid equal pair', 'Support many queries without building a separate sieve for each one'],
		starterCode: `query_count = int(input())
queries = [tuple(map(int, input().split())) for _ in range(query_count)]

# Print the answer for each query.
`
	}),
	training(2008, 2, {
		id: 'rotor-roundtrip',
		unitId: 'state-simulation',
		title: 'Rotor round trip',
		prompt: `Use the six-letter alphabet ABCDEF, with positions numbered 0 through 5. The first line gives the number of letters previously processed (0–10^12). The next two lines each give a permutation of ABCDEF, one for each rotor. The last line gives 1 to 200 letters to transform.

A rotor with permutation P and offset d starts by looking up the letter P[(x + d) mod 6]. Convert that letter to its position in ABCDEF, subtract d, and wrap the result into 0 through 5. For the next letter, the first offset is the number already processed modulo 6, and the second offset is the integer quotient after dividing that count by 6, modulo 6.

Pass the position through rotor one, then rotor two. Reflect by exchanging A with D, B with E, and C with F. Walk back through the inverse of rotor two and then the inverse of rotor one, with the same offsets used on the outward journey. Increase the processed count after each letter. Print the transformed message.`,
		skill: 'Track rotating bijections and reverse them after a fixed reflection',
		difficulty: 'Stretch',
		hints: ['Write down the effective six-entry permutation for one rotor under offset 5.', 'Given a rotor table from input positions to output positions, how can you build the table in the opposite direction?'],
		rubric: ['Use the correct first and second offsets from the processed count', 'Apply inverse mappings in reverse order after reflection', 'Advance the offset only after transforming the current letter', 'Handle both carries and large starting counts without repeated stepping'],
		starterCode: `used = int(input())
first = input().strip()
second = input().strip()
message = input().strip()

# Print the transformed string.
`
	}),
	training(2008, 3, {
		id: 'shelf-cycle-distance',
		unitId: 'grid-graphs',
		title: 'Shelf cycle distance',
		prompt: `Read a permutation of ABCDEF. One move rotates the first four positions by one place left or right, or rotates the last four positions by one place left or right. The two four-position sections overlap. All other positions are unchanged. Print the minimum number of moves needed to reach ABCDEF, or −1 if it is impossible.`,
		skill: 'Find minimum moves over a graph of permutations',
		difficulty: 'Stretch',
		hints: ['Which positions move when you rotate the suffix of BCDAEF rather than its prefix?', 'How can you tell that you have reached an ordering in the fewest possible steps?'],
		rubric: ['Generate both rotations of each permitted section', 'Give the target a distance of zero', 'Use breadth-first search over distinct permutations', 'Return −1 if no path reaches the target'],
		starterCode: `arrangement = input().strip()

# Print the shortest distance to ABCDEF.
`
	}),
	training(2009, 1, {
		id: 'pattern-in-trail',
		unitId: 'strings-digits',
		title: 'Pattern in a trail',
		prompt: `Read a nonempty uppercase pattern of at most 40 characters, then a nonempty uppercase trail of at most 90 characters. Print the number of ways to choose increasing trail indices that spell the pattern. Two choices using different indices count separately even when their letters are the same. The answer can exceed a 64-bit integer.`,
		skill: 'Count ordered subsequence matches with a prefix table',
		difficulty: 'Core',
		hints: ['Which earlier pattern prefix must already have matched before using the current trail letter as pattern letter i?', 'If you update one table for the current trail letter, in which direction can you avoid using that same letter twice?'],
		rubric: ['Start with one way to match the empty prefix', 'Match letters in order without requiring adjacency', 'Count different choices of repeated letters separately', 'Use exact integers throughout'],
		starterCode: `pattern = input().strip()
trail = input().strip()

# Print the number of matching choices.
`
	}),
	training(2009, 2, {
		id: 'one-click-fall',
		unitId: 'state-simulation',
		title: 'One-click fall',
		prompt: `The first line contains the height H (1–8), width W (1–8) and number of rounds R (0–100). The next H lines are the board entries, from top to bottom, with W letters A, B, C, or D per row. Then read W nonempty feeder strings, one for each column from left to right. Feeder strings have at most eight letters from the same alphabet and repeat forever.

In each round, find every group of two or more equal letters connected horizontally or vertically on the current board. If there are none, stop without making more changes. Otherwise add the product of the group sizes to the score and remove all groups at once. The survivors slide down without swapping their order. Fill each column's gaps from the lowest empty cell upwards, taking one letter at a time from that column's feeder. Each feeder retains its position between rounds.

Print the final H rows followed by the total score on its own line.`,
		skill: 'Combine components, simultaneous updates, gravity, and per-column state',
		difficulty: 'Stretch',
		hints: ['Could deleting a group while searching create new neighbours in the same round?', 'What order will feeder letters occupy after two gaps open in one column?'],
		rubric: ['Find entire orthogonal groups and exclude singletons', 'Score group sizes before altering the board', 'Preserve survivors and feed from the lowest gap upward', 'Remember each feeder position across rounds'],
		starterCode: `height, width, rounds = map(int, input().split())
board = [input().strip() for _ in range(height)]
feeders = [input().strip() for _ in range(width)]

# Print the ending board and score.
`
	}),
	training(2009, 3, {
		id: 'rank-composition',
		unitId: 'greedy-ranking',
		title: 'Rank and recover a composition',
		prompt: `A composition is a nonempty ordered list of 1s, 2s, and 4s. For each total from 1 through 60, order its compositions lexicographically with 1 before 2 before 4.

Read a command R or K on the first line. For R, the second line is a composition and you should print its one-based rank among compositions of its total. For K, the second line contains a total N and a valid one-based rank K. Print the Kth composition for that total, with parts separated by spaces.

The ordered lists may be too numerous to enumerate.`,
		skill: 'Use lexicographic block sizes to find or recover a one-based rank',
		difficulty: 'Stretch',
		hints: ['How many completions of a prefix depend only on the sum still to be made?', 'When recovering a composition, how does the desired rank change after skipping all candidates with next part 1?'],
		rubric: ['Store the number of suffixes for each remaining sum', 'Sum earlier blocks to find a rank', 'Subtract complete blocks to recover each part', 'Use a one-based rank and exact arithmetic in both directions'],
		starterCode: `command = input().strip()
values = list(map(int, input().split()))

# Print either the one-based rank or the matching composition.
`
	}),
	training(2010, 1, {
		id: 'base-multiplier-catalogue',
		unitId: 'integer-arithmetic',
		title: 'Base multiplier catalogue',
		prompt: `Read a base B (2–16) and a positive integer N (up to 10^12), both supplied in decimal. For each decimal multiplier k from 2 to B−1, compare the base-B digits of N with those of k×N. Accept a multiplier if both digit multisets are equal, including repeated and zero digits. Unsigned base-B expansions have no leading zeroes. Print all accepted multipliers in increasing decimal order, separated by spaces, or print NONE.`,
		skill: 'Compare counted digit signatures across bases and multipliers',
		difficulty: 'Core',
		hints: ['When dividing by B, which quantity gives you the lowest remaining digit?', 'If a product has another digit, what happens to the two signatures?'],
		rubric: ['Extract digits in the requested base', 'Count instances of each digit', 'Print accepted factors in increasing order', 'Handle no acceptable factor and base 2'],
		starterCode: `base, number = map(int, input().split())

# Print the accepted decimal multipliers.
`
	}),
	training(2010, 2, {
		id: 'labelled-cube-walk',
		unitId: 'state-simulation',
		title: 'Labelled cube walk',
		prompt: `The first line gives the height H (1–12), width W (1–12), and number of steps (0–20,000). The following H lines consist of W digits in 0–3. A labelled cube starts at the top left, which is (0,0), with heading E. Its initial top, bottom, north, east, south, and west faces are 1, 6, 2, 4, 5, and 3.

At each step add the current cell to the top label modulo 4 and write that value back to the cell. Turn the heading clockwise by that many quarter turns. Roll the cube one position in the resulting direction, so the old side facing the direction of travel becomes the new bottom. Wrap around the grid along either axis if needed.

Print the final zero-based row, column, heading (N/E/S/W), and top label, separated by spaces.`,
		skill: 'Apply mutable grid turns, three-dimensional roll permutations, and wrapping',
		difficulty: 'Stretch',
		hints: ['When you roll east, which face becomes the top and which face stays facing north?', 'Separate the direction change from the cube rotation and from the movement on the board.'],
		rubric: ['Write back the cell before rolling and retain it on the next visit', 'Use consistent heading and face orientation', 'Wrap both axes while keeping movement direction', 'Print the correct state for zero steps'],
		starterCode: `height, width, steps = map(int, input().split())
board = [list(map(int, input().strip())) for _ in range(height)]

# Print row, column, heading and top face.
`
	}),
	training(2010, 3, {
		id: 'sealed-jugs',
		unitId: 'grid-graphs',
		title: 'Three-jug targets',
		prompt: `The first line gives the capacities A, B, C of three fixed jugs, each between 1 and 25. The second line gives three target volumes for the same jugs. Each target is either within its jug's capacity, including zero, or −1 to allow any final volume in that jug.

All jugs start empty. One move fills a jug to capacity, empties a jug, or pours from one jug into another until the source is empty or the destination is full. Print the minimum number of moves until all specified target volumes are met, or −1 if it is impossible.`,
		skill: 'Find shortest operation sequences with tuple states and multi-volume targets',
		difficulty: 'Stretch',
		hints: ['For a pour, which two limits determine the actual quantity moved?', 'How do you tell whether a tuple matches the requested targets when one entry is −1?'],
		rubric: ['Represent amounts by fixed jug position', 'Generate complete fill, empty, and pour moves', 'Use breadth-first search and track visited tuples', 'Recognize a goal at the initial state or report an impossible target'],
		starterCode: `capacities = tuple(map(int, input().split()))
targets = tuple(map(int, input().split()))

# Print the shortest number of moves.
`
	})
];
