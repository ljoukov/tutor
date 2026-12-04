import { paperReference } from '../papers';
import type { PracticeQuestion, Track } from '../types';

type Case = [input: string, output: string, explanation?: string];

// Expected results were checked with independent Python implementations.
const cases = {
	'tagged-chip-score': [
		["12 3\n2 4 6 6 8", "3", "The two chips labelled 6 earn one point as a pair. The values 2, 4 and 6 add to 12, and either of the two 6s can be used. These choices earn two more points, for a total of 3."],
		["7 2\n1 6 3 4", "2"],
		["20 3\n4 4 4 4", "6"],
		["14 2\n7 7 7 7", "12"],
		["9 1\n9 2 9 1", "3"],
		["6 4\n6 6", "1"],
		["20 10\n2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2", "43911"],
	],
	'ring-exchange': [
		["1 A\nA.AABBB", "AA.ABBB B", "The vacancy is at position 1. The chosen move slides A from position 2 into position 1. Position 2 is now vacant, and the next player is B."],
		["1 B\nA.AABBB", "ABAABB. A"],
		["0 A\n.ABABAB", ".ABABAB A"],
		["4 A\n.AAABBB", "B.AABBA A"],
		["100 B\nAB.ABAB", "DRAW"],
		["100 A\nA.BAABB", "DRAW"],
		["100 B\nBABB.AA", "LOSE A"],
		["0 B\nABABAB.", "ABABAB. B"],
	],
	'rewritten-prefix-counts': [
		["2 4\nPR", "1 0 2 1", "The first round turns `PR` into `QRRS`. The second gives `PRSRSSR`. Its first four characters are `PRSR`, containing one P, no Qs, two Rs and one S."],
		["0 2\nSSQP", "0 0 0 2"],
		["4 6\nQ", "0 1 3 2"],
		["3 0\nRPQ", "0 0 0 0"],
		["2 15\nQ", "0 1 1 0"],
		["5 18\nSPRP", "0 0 9 9"],
		["40 1099511627776\nR", "0 0 549755813888 549755813888"],
		["45 32000000001\nPRRS", "0 1 16000000001 15999999999"],
	],
	'prime-gap-pairs': [
		["3\n26 0\n26 25\n13 13", "1\n3\n1", "With a gap of 0, only (13, 13) works for 26. With a gap of 25, the pairs for 26 are (3, 23), (7, 19) and (13, 13). For 13, only (2, 11) works."],
		["3\n4 0\n5 1\n5 0", "1\n1\n0"],
		["3\n0 1\n3 6\n8 3", "0\n0\n1"],
		["2\n20 30\n21 19", "2\n1"],
		["2\n1000 900\n999 995", "23\n1"],
		["2\n100000 100000\n99991 5000", "810\n0"],
	],
	'rotor-roundtrip': [
		["0\nABCDEF\nABCDEF\nABCF", "DEFC", "Both orderings are `ABCDEF`, so adding and then subtracting the offset leaves each position unchanged. Only the reflector affects the letters. It sends `A` to `D`, `B` to `E`, `C` to `F`, and `F` to `C`."],
		["5\nBDFACE\nFEABCD\nAAABF", "BFFFE"],
		["1\nBDFACE\nFEABCD\nB", "F"],
		["6\nFABDCE\nCDEBFA\nAAAAAAA", "DEEFBFD"],
		["35\nFABCED\nABDFEC\nFEDCBABCDEF", "DCABFDDABBD"],
		["999999999999\nBDFACE\nFEABCD\nABCCCBABBAABDE", "BFEADDECCBCCEC"],
	],
	'shelf-cycle-distance': [
		["ABCDEF", "0", "The items are already in the goal order, so no moves are needed."],
		["BCDAEF", "1", "Rotate the first four items `BCDA` right by one step to get `ABCD`. The two items at the end stay in place."],
		["ABDEFC", "1"],
		["DCBAFE", "5"],
		["FEDCBA", "5"],
		["FBDCAE", "-1"],
		["BADCFE", "7"],
	],
	'pattern-in-trail': [
		["ANA\nBANANA", "4", "Numbering the letters of `BANANA` from 1, the four choices spelling `ANA` are (2, 3, 4), (2, 3, 6), (2, 5, 6) and (4, 5, 6)."],
		["CAR\nCART", "1"],
		["BBC\nBC", "0"],
		["BEE\nBEBEBEEE", "19"],
		["AAAA\nAAAAAAAAAA", "210"],
		["CAB\nCCCAAAABBBB", "48"],
		["AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "59870908646972742699313758"],
	],
	'one-click-fall': [
		["3 3 1\nAAB\nBCB\nABC\nC\nA\nAC", "CAC\nBCA\nABC\n4", "The two As at the top left and the two Bs at the upper right are the only groups to remove, so the score grows by 2 × 2. Column 3 keeps its bottom C. Its feeder supplies A to the middle cell and C to the top cell."],
		["2 2 3\nAB\nBA\nAC\nB", "AB\nBA\n0"],
		["2 1 2\nA\nA\nBCB", "C\nB\n2"],
		["3 2 4\nAB\nBA\nBA\nABC\nCAC", "CA\nBC\nBC\n20"],
		["3 3 3\nAAB\nBCB\nABC\nAC\nB\nBC", "ABC\nBCB\nABC\n4"],
		["1 3 25\nAAA\nA\nA\nA", "AAA\n75"],
	],
	'rank-composition': [
		["R\n1 2", "2", "For total 3, the compositions in order are `1 1 1`, `1 2` and `2 1`. The input gives the second of those."],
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
		["10 125874", "2", "In base 10, doubling 125874 gives 251748, which uses every original digit exactly once. The other permitted multipliers do not give a rearrangement."],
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
		["2 2 0\n12\n30", "0 0 E 1", "There are zero steps, so the cube stays at row 0, column 0, facing east with 1 on top."],
		["2 2 1\n12\n30", "0 1 W 4", "The first cell is 1 and the top is 1, so the new value is 2. Two clockwise quarter turns change east to west. Rolling west wraps to column 1 and puts the old east face, labelled 4, on top."],
		["2 2 7\n12\n30", "1 0 W 6"],
		["1 1 5\n0", "0 0 W 5"],
		["1 3 8\n230", "0 0 W 3"],
		["3 3 30\n012\n230\n111", "1 1 E 5"],
		["2 4 150\n0000\n3333", "1 3 N 4"],
	],
	'sealed-jugs': [
		["4 9 6\n4 1 -1", "4", "Fill the second jug to 9, pour into the first until it holds 4, and empty the first. The second jug still holds 5. Pour into the first again. This leaves 4 and 1 in the first and second jugs, respectively, after four moves."],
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
	const testCases = cases[spec.id].map(([input, output, explanation]) => ({ input, output, ...(explanation && { explanation }) }));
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
		prompt: `Chips are laid out in a row. Each chip has a value. Find the score from these two rules:

- Earn one point for every pair of chips with the same value.
- Earn one point for every choice of exactly \`K\` chips whose values sum to \`T\`.

Chips at different positions are distinct, even if their values match. The order of the chips within a choice does not matter. If the same choice qualifies under both rules, earn a point under each.`,
		input: `The first line contains two space-separated integers, the target \`T\` and the group size \`K\`.

The second line contains the space-separated chip values.`,
		output: "Print one integer, the total score.",
		constraints: `- \`T\` is from 1 to 500 and \`K\` is from 1 to 18.
- There are 1 to 18 chips. Each chip value is from 1 to 50.`,
		skill: 'Count indexed subsets alongside equal-value pairs',
		difficulty: 'Core',
		hints: ['If 7 appears four times, how many ways can you choose two of those positions?', 'What changes if K is one, or K is larger than the number of available chips?'],
		rubric: ['Count equal-valued pairs by their positions', 'Count each group of K positions once', 'Let both rules contribute for the same group', 'Return zero for the group rule when K exceeds the chip count'],
	}),
	training(2007, 2, {
		id: 'ring-exchange',
		unitId: 'state-simulation',
		title: 'Ring exchange',
		prompt: `Six positions form a ring around a centre. Each player, \`A\` or \`B\`, has three tokens on the board. One position is vacant. The centre is position 0. The ring positions run clockwise from 1 to 6, so 1 and 6 are neighbours.

On a turn, the current player moves one of their own tokens into the vacancy. These moves are legal:

- A ring token can move into either neighbouring ring position.
- A centre token can move into any ring position.
- A ring token can move into the centre if at least one of its ring neighbours holds an opponent's token.

Of the legal moves, first consider those that leave the opponent with no legal move. If there are none, consider moves after which the opponent cannot win on their very next turn by leaving the current player without a legal move. If there are none of these either, consider all legal moves. From the chosen group, move the token with the lowest position number.

Before each requested move, check whether the current player has a legal move, then whether the same board and current player have already occurred. If either check ends the game, stop. After a move, the turn passes to the other player.`,
		input: `The first line contains the number of turns to play, followed by a space and the starting player, \`A\` or \`B\`.

The second line contains seven characters. The first describes the centre and the others describe positions 1 through 6. A board contains three \`A\`s, three \`B\`s, and one \`.\` for the vacancy.`,
		output: `Print one line:

- If a player cannot make a requested move, print \`LOSE\` followed by a space and that player's letter.
- If the same board and current player recur before a requested move, print \`DRAW\`.
- If all requested moves are played, print the final board followed by a space and the next player's letter. A request for zero moves returns the starting board and player.`,
		constraints: "The number of turns is from 0 to 100.",
		skill: 'Enumerate tactical ring moves and detect repeated turn states',
		difficulty: 'Stretch',
		hints: ['On A.AABBB, where is the vacancy and which two A tokens can fill it?', 'Which moves are available to the other player on a candidate board?'],
		rubric: ['Wrap ring neighbours at positions 1 and 6', 'Apply the extra restriction when entering the centre', 'Select the correct tactical category before comparing indices', 'Differentiate a no-move result, a repeat, and a requested turn limit'],
	}),
	training(2007, 3, {
		id: 'rewritten-prefix-counts',
		unitId: 'dynamic-programming',
		title: 'Rewritten prefix counts',
		prompt: `A string is rewritten in rounds. In each round, replace each letter using the following rules:

- \`P\` becomes \`QR\`.
- \`Q\` becomes \`P\`.
- \`R\` becomes \`RS\`.
- \`S\` becomes \`SR\`.

A round rewrites exactly the letters that were in the string at its start, reading from left to right. For example, the string \`PQ\` becomes \`QRP\` in one round.

After all rounds, count how often each letter appears in the first \`K\` characters. If the final string is shorter than \`K\`, count the entire string.`,
		input: `The first line contains two space-separated integers, the number of rounds \`R\` and the prefix length \`K\`.

The second line contains the starting string, made of the letters \`P\`, \`Q\`, \`R\` and \`S\`.`,
		output: "Print four space-separated integers on one line. Give the counts for `P`, `Q`, `R` and `S`, in that order.",
		constraints: `- \`R\` is from 0 to 45 and \`K\` is from 0 to 10¹⁵.
- The starting string contains 1 to 24 letters.
- The rewritten string may be too large to construct.`,
		skill: 'Skip complete rewrite subtrees when counting a large prefix',
		difficulty: 'Stretch',
		hints: ['What information about the full expansion of a single letter would you need if the entire expansion fits in the prefix?', 'Can you recurse into just the letter whose expansion contains the end of the requested prefix?'],
		rubric: ['Use simultaneous replacements in the correct order', 'Precompute complete lengths and letter counts', 'Descend only into a partially covered expansion', 'Handle zero rounds, an empty prefix, and large requests'],
	}),
	training(2008, 1, {
		id: 'prime-gap-pairs',
		unitId: 'integer-arithmetic',
		title: 'Prime pairs within a gap',
		prompt: `For a total \`T\` and a maximum gap \`G\`, count pairs of primes whose sum is \`T\` and whose difference is at most \`G\`.

Count an unordered pair once, so the smaller prime comes first. The two primes can be equal.`,
		input: "The first line contains the number of queries `Q`. Each of the next `Q` lines contains two space-separated integers, `T` and `G`.",
		output: "For each query, print the number of qualifying prime pairs on its own line, in input order.",
		constraints: `- \`Q\` is from 1 to 40.
- \`T\` and \`G\` are each from 0 to 100,000.`,
		skill: 'Sieve once and test unordered prime complements',
		difficulty: 'Core',
		hints: ['When deciding whether a smaller prime p contributes, how many candidate values can q have?', 'What is special about a gap of zero?'],
		rubric: ['Exclude 0 and 1 from the primes', 'Count each pair once with p ≤ q', 'Include a valid equal pair', 'Support many queries without building a separate sieve for each one'],
	}),
	training(2008, 2, {
		id: 'rotor-roundtrip',
		unitId: 'state-simulation',
		title: 'Rotor round trip',
		prompt: `Two rotors and a reflector transform a message using the alphabet \`ABCDEF\`. Number those letters from 0 to 5. Each rotor is described by an ordering of the six letters.

Suppose a letter enters a rotor at position \`x\`, the rotor ordering is \`P\`, and its offset is \`d\`. To pass forward through the rotor:

1. Take the letter at index \`(x + d) mod 6\` of \`P\`. Indexing starts at 0.
2. Find this letter's position in \`ABCDEF\`.
3. Subtract \`d\` from that position and wrap the result to the range 0 to 5.

For a given message letter, let \`n\` be the number of letters already processed. The first rotor's offset is the remainder when \`n\` is divided by 6. The second is the remainder when the quotient of that division is divided by 6.

Pass the letter forward through rotor 1, then rotor 2. The reflector exchanges \`A\` with \`D\`, \`B\` with \`E\`, and \`C\` with \`F\`. Then pass back through rotor 2 and rotor 1 using the inverse of each mapping, with the same offsets. An inverse mapping sends each output position back to its corresponding input position. Increase \`n\` after processing this letter.`,
		input: `The first line contains \`n\`, the number of letters processed before the message.

The second and third lines contain the orderings for rotor 1 and rotor 2 respectively. Each line is a permutation of \`ABCDEF\` with no spaces. The two orderings may be the same.

The fourth line contains the message, a string using only \`A\` through \`F\`.`,
		output: "Print the transformed message on one line with no spaces.",
		constraints: `- The starting value of \`n\` is from 0 to 10¹².
- The message has 1 to 200 letters.`,
		skill: 'Track rotating bijections and reverse them after a fixed reflection',
		difficulty: 'Stretch',
		hints: ['Write down the effective six-entry permutation for one rotor under offset 5.', 'Given a rotor table from input positions to output positions, how can you build the table in the opposite direction?'],
		rubric: ['Use the correct first and second offsets from the processed count', 'Apply inverse mappings in reverse order after reflection', 'Advance the offset only after transforming the current letter', 'Handle both carries and large starting counts without repeated stepping'],
	}),
	training(2008, 3, {
		id: 'shelf-cycle-distance',
		unitId: 'grid-graphs',
		title: 'Shelf cycle distance',
		prompt: `Six items labelled \`A\` through \`F\` sit on a shelf. The goal is to put them in the order \`ABCDEF\`.

One move rotates either the first four positions or the last four positions one step left or right. In a left rotation the first item in the selected group moves to the end of that group. In a right rotation the last item moves to the start. The other two shelf positions stay unchanged.

Find the fewest moves needed to arrange the shelf in the goal order.`,
		input: "One line contains a permutation of `ABCDEF`.",
		output: "Print the minimum number of moves, or `-1` if the goal is unreachable.",
		skill: 'Find minimum moves over a graph of permutations',
		difficulty: 'Stretch',
		hints: ['Which positions move when you rotate the suffix of BCDAEF rather than its prefix?', 'How can you tell that you have reached an ordering in the fewest possible steps?'],
		rubric: ['Generate both rotations of each permitted section', 'Give the target a distance of zero', 'Use breadth-first search over distinct permutations', 'Return −1 if no path reaches the target'],
	}),
	training(2009, 1, {
		id: 'pattern-in-trail',
		unitId: 'strings-digits',
		title: 'Pattern in a trail',
		prompt: `A trail is a string of letters. Select some of its positions in left-to-right order to spell a given pattern. Selected positions may have other letters between them.

Count every different choice of positions. Two choices can spell the same pattern using different occurrences of a repeated letter.`,
		input: "The first line contains the pattern. The second line contains the trail. Both use uppercase letters `A` through `Z`.",
		output: "Print the exact number of ways to spell the pattern, or `0` if there are none. The count can exceed a signed 64-bit integer.",
		constraints: `- The pattern has 1 to 40 letters.
- The trail has 1 to 90 letters.`,
		skill: 'Count ordered subsequence matches with a prefix table',
		difficulty: 'Core',
		hints: ['Which earlier pattern prefix must already have matched before using the current trail letter as pattern letter i?', 'If you update one table for the current trail letter, in which direction can you avoid using that same letter twice?'],
		rubric: ['Start with one way to match the empty prefix', 'Match letters in order without requiring adjacency', 'Count different choices of repeated letters separately', 'Use exact integers throughout'],
	}),
	training(2009, 2, {
		id: 'one-click-fall',
		unitId: 'state-simulation',
		title: 'One-click fall',
		prompt: `A board is filled with letters. Identical letters that can reach one another through shared sides form a single group. Touching at a corner does not join two letters into a group.

Starting with a score of 0, repeat these steps for up to \`R\` rounds:

1. Find the groups with at least two letters. Stop if there are none.
2. Add the product of their sizes to the score. Remove all those groups at once.
3. Let the surviving letters in each column fall to the bottom without changing their relative order.
4. In each column, fill gaps from bottom to top using the next letters from its feeder.

Each column has its own repeating feeder. Start at its first letter, return to the start when you reach the end, and keep its position between rounds.`,
		input: `The first line contains the height \`H\`, width \`W\` and round limit \`R\`, separated by spaces.

The next \`H\` lines each contain \`W\` letters, giving the board from top to bottom. The following \`W\` lines give the feeders from left to right, one string per column. The board and feeders use letters \`A\` through \`D\`.`,
		output: "Print the final board as `H` rows, with no spaces within a row. Print the total score on a line below the board.",
		constraints: `- \`H\` and \`W\` are from 1 to 8.
- \`R\` is from 0 to 100.
- Each feeder contains 1 to 8 letters.`,
		skill: 'Combine components, simultaneous updates, gravity, and per-column state',
		difficulty: 'Stretch',
		hints: ['Could deleting a group while searching create new neighbours in the same round?', 'What order will feeder letters occupy after two gaps open in one column?'],
		rubric: ['Find entire orthogonal groups and exclude singletons', 'Score group sizes before altering the board', 'Preserve survivors and feed from the lowest gap upward', 'Remember each feeder position across rounds'],
	}),
	training(2009, 3, {
		id: 'rank-composition',
		unitId: 'greedy-ranking',
		title: 'Rank and recover a composition',
		prompt: `A composition is a nonempty ordered list of parts, each equal to 1, 2 or 4. The total is the sum of the parts. For each total, arrange all its compositions in lexicographic order. Compare the first pair of differing parts using 1 before 2 before 4.

Given a composition, find its position in the list for its total. Given a total and a position, recover the composition at that position. Positions start at 1.`,
		input: `The first line contains a command, \`R\` or \`K\`.

- For \`R\`, the second line contains the space-separated parts of a composition.
- For \`K\`, the second line contains the total \`N\` and a valid position \`K\`, separated by a space.`,
		output: "For `R`, print the one-based position of the composition. For `K`, print the parts of the requested composition on one line, separated by spaces.",
		constraints: "Each total is from 1 to 60. The list of compositions can be too large to enumerate.",
		skill: 'Use lexicographic block sizes to find or recover a one-based rank',
		difficulty: 'Stretch',
		hints: ['How many completions of a prefix depend only on the sum still to be made?', 'When recovering a composition, how does the desired rank change after skipping all candidates with next part 1?'],
		rubric: ['Store the number of suffixes for each remaining sum', 'Sum earlier blocks to find a rank', 'Subtract complete blocks to recover each part', 'Use a one-based rank and exact arithmetic in both directions'],
	}),
	training(2010, 1, {
		id: 'base-multiplier-catalogue',
		unitId: 'integer-arithmetic',
		title: 'Base multiplier catalogue',
		prompt: `Write a positive integer \`N\` in base \`B\`. Try each multiplier from 2 to \`B - 1\`. A multiplier qualifies when its product with \`N\`, written in base \`B\`, contains exactly the same digits with the same multiplicities as \`N\`.

Digits may appear in a different order. Count every occurrence of a digit, including zero, and use representations without leading zeroes.`,
		input: "The input is one line containing the base `B` and the positive integer `N`, separated by a space. Both are supplied in decimal.",
		output: "Print the qualifying multipliers in increasing order, as space-separated decimal integers on one line. If none qualify, print `NONE`.",
		constraints: `- \`B\` is from 2 to 16.
- \`N\` is from 1 to 10¹².`,
		skill: 'Compare counted digit signatures across bases and multipliers',
		difficulty: 'Core',
		hints: ['When dividing by B, which quantity gives you the lowest remaining digit?', 'If a product has another digit, what happens to the two signatures?'],
		rubric: ['Extract digits in the requested base', 'Count instances of each digit', 'Print accepted factors in increasing order', 'Handle no acceptable factor and base 2'],
	}),
	training(2010, 2, {
		id: 'labelled-cube-walk',
		unitId: 'state-simulation',
		title: 'Labelled cube walk',
		prompt: `A cube rolls on a rectangular grid. Rows increase to the south and columns to the east. The cube starts at the top-left cell, \`(0, 0)\`, facing east.

Initially, its faces have these labels:

- Top and bottom: 1 and 6.
- North, east, south and west: 2, 4, 5 and 3, respectively.

At each step:

1. Add the top face label to the current cell value. Reduce the sum modulo 4 and write the remainder in the cell.
2. Turn the heading clockwise by that many quarter turns. This changes the direction of travel while the cube's faces retain their current orientation.
3. Roll the cube one cell in the resulting direction. The old side facing the direction of travel becomes the new bottom. Wrap to the opposite edge if the move leaves the grid.`,
		input: `The first line contains the height \`H\`, width \`W\` and number of steps, separated by spaces.

The following \`H\` lines each contain \`W\` digits from 0 to 3, with no spaces, giving the initial grid from top to bottom.`,
		output: "Print four space-separated values on one line: the final zero-based row and column, the heading (`N`, `E`, `S` or `W`), and the top face label.",
		constraints: `- \`H\` and \`W\` are from 1 to 12.
- The number of steps is from 0 to 20,000.`,
		skill: 'Apply mutable grid turns, three-dimensional roll permutations, and wrapping',
		difficulty: 'Stretch',
		hints: ['When you roll east, which face becomes the top and which face stays facing north?', 'Separate the direction change from the cube rotation and from the movement on the board.'],
		rubric: ['Write back the cell before rolling and retain it on the next visit', 'Use consistent heading and face orientation', 'Wrap both axes while keeping movement direction', 'Print the correct state for zero steps'],
	}),
	training(2010, 3, {
		id: 'sealed-jugs',
		unitId: 'grid-graphs',
		title: 'Three-jug targets',
		prompt: `Three jugs of fixed capacities start empty. In one move you can:

- Fill a jug to its capacity.
- Empty a jug.
- Pour from one jug into another until the source is empty or the destination is full, whichever happens first.

Given target volumes for some or all of the jugs, find the fewest moves needed to reach them all at the same time. A target of \`-1\` puts no restriction on that jug.`,
		input: "The first line contains the three capacities in jug order. The second line contains the three corresponding target volumes. Both lines contain three space-separated integers.",
		output: "Print the minimum number of moves, or `-1` if the targets cannot be reached. Print `0` if the starting volumes already meet the targets.",
		constraints: "Each capacity is from 1 to 25. Each target is either `-1` or an integer between zero and the corresponding capacity, inclusive.",
		skill: 'Find shortest operation sequences with tuple states and multi-volume targets',
		difficulty: 'Stretch',
		hints: ['For a pour, which two limits determine the actual quantity moved?', 'How do you tell whether a tuple matches the requested targets when one entry is −1?'],
		rubric: ['Represent amounts by fixed jug position', 'Generate complete fill, empty, and pour moves', 'Use breadth-first search and track visited tuples', 'Recognize a goal at the initial state or report an impossible target'],
	})
];
