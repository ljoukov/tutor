import { paperReference } from '../papers';
import type { PracticeQuestion, Track } from '../types';

type Cases = [input: string, output: string, explanation?: string][];

function exercise({
	year, track, cases, ...problem
}: Omit<PracticeQuestion, 'difficulty' | 'sourceRefs' | 'examples' | 'tests'> & {
	year: number;
	track: Track;
	cases: Cases;
}): PracticeQuestion {
	const tests = cases.map(([input, output, explanation]) => ({ input, output, ...(explanation && { explanation }) }));
	return {
		...problem,
		difficulty: track === 1 ? 'Core' : 'Stretch',
		sourceRefs: [paperReference(year, `Q${track}(a)`)],
		examples: tests.slice(0, 2),
		tests: tests.slice(2)
	};
}

export const training2011To2015: PracticeQuestion[] = [
	exercise({
		id: 'repeating-pairs', unitId: 'integer-arithmetic', title: 'Repeating pairs', year: 2011, track: 1, marks: 24,
		skill: 'Detect a cycle in a two-term recurrence',
		prompt: `A sequence begins with the terms \`a\` and \`b\`, numbered 1 and 2. Each later term is the remainder when the sum of the previous two terms is divided by \`m\`.

Find the term at position \`n\`.`,
		input: "One line contains four space-separated integers in the order `m a b n`.",
		output: "Print the value of the `n`th term as one integer.",
		constraints: `- \`m\` is from 2 to 500.
- \`a\` and \`b\` are from 0 to \`m - 1\`.
- \`n\` is from 1 to 10¹⁸.`,
		hints: ['Could two identical terms have different successors?', 'Store the two-term state together with the first index where you saw it.'],
		rubric: ['Handle n = 1 and n = 2.', 'Track both terms when detecting a repeat.', 'Reduce the remaining distance by the period for huge indices.'],
		cases: [
			["7 2 4 5", "2", "The first five terms are 2, 4, 6, 3 and 2. For example, the fourth is the remainder of 4 + 6 divided by 7."],
			["3 1 2 1001", "1"],
			["2 1 0 1", "1"],
			["17 1 2 2", "2"],
			["13 6 6 1000000000000000000", "9"],
			["499 23 381 977777777777777777", "133"]
		]
	}),
	exercise({
		id: 'badge-stacks', unitId: 'state-simulation', title: 'Badge stacks', year: 2011, track: 2, marks: 24,
		skill: 'Trace circular draws and ordered overlapping merges',
		prompt: `Arrange the input badges in a circle, in the order given. Each badge is marked with a shape and a colour. Starting at the first badge, count it as one and remove the \`d\`th badge, wrapping around the circle if needed. Begin the next count at the badge immediately after the one removed. Continue until the circle is empty.

Write the drawn badges in a line of one-badge stacks, in draw order. You may merge two stacks if they are one or two positions apart and the top badges share a shape or share a colour. Place the entire right-hand stack on top of the left-hand stack, then close the gap where the right-hand stack was.

Run three separate simulations, each starting from the same line of one-badge stacks. In each simulation, use one of these policies:

1. Choose the merge whose right-hand stack is furthest left.
2. Choose the merge that creates the tallest combined stack. If more than one does, prefer the right-hand stack furthest left.
3. Choose the merge that leaves the most legal merges in the resulting line. If more than one does, prefer the right-hand stack furthest left.

In all three policies, prefer a distance of one position if the previous rules still leave a tie. Stop each simulation when the line has no legal merge.`,
		input: `The first line contains the badge count \`n\` and the draw count \`d\`, separated by a space.

The second line contains \`n\` space-separated badge codes. The first character of a code is its shape and the second is its colour. Compare shapes only with shapes and colours only with colours.`,
		output: "Print three lines, one per policy in the order listed. Each line contains the number of remaining stacks, a space and the top badge code of the leftmost stack.",
		constraints: `- \`n\` is from 1 to 60.
- \`d\` is from 1 to 10,000.`,
		hints: ['Keep the same index after drawing, then wrap it into the shortened circle.', 'Separate legal-move generation from move ranking so the third policy can evaluate proposed states.'],
		rubric: ['Count the starting badge in both normal and wrapped draws.', 'Track top badges and complete stack heights.', 'Rank all legal moves with the correct tie breaks and simulate each policy from a fresh copy.'],
		cases: [
			["5 2\nAB CD AE XF XD", "2 XD\n2 XD\n2 XD", "The draw order is `CD XF AB XD AE`. All three policies merge XD onto XF, then the resulting stack onto CD, and finally AE onto AB. This leaves two stacks, with XD on top of the first."],
			["6 7\nAX XY AZ BZ AY CZ", "2 BZ\n2 BZ\n2 BZ"],
			["1 9999\nAB", "1 AB\n1 AB\n1 AB"],
			["5 1\nAB CD EF GH IJ", "5 AB\n5 AB\n5 AB"],
			["8 20\nBB BD CE DE DF EG FF ZA", "6 DF\n6 DF\n6 DF"],
			["7 99\nAC AD BB BC CC DF EF", "5 BC\n5 BC\n4 AD"],
			["4 1\nAA BA CB CB", "2 BA\n2 BA\n2 BA"],
			["4 2\nAA AB AB BA", "1 AA\n1 BA\n1 AB"],
			["12 7\nCZ BX DX BY AX CY CY AX CZ BX BY AX", "5 BY\n3 CZ\n3 AX"]
		]
	}),
	exercise({
		id: 'balanced-mirrors', unitId: 'greedy-ranking', title: 'Balanced mirror numbers', year: 2011, track: 3, marks: 24,
		skill: 'Locate a length block and unrank the free half',
		prompt: `A balanced mirror number uses only digits 1 to 7. For each pair of digits the same distance from either end, their sum must be 8. In an odd-length number, the middle digit must be 4.

List these numbers in increasing numerical order. Find the number at the given position, counting the first position as 1.`,
		input: "One line contains the one-based position `n`.",
		output: "Print the `n`th balanced mirror number in decimal, without spaces.",
		constraints: "`n` is from 1 to 10¹⁸.",
		hints: ['How many digits can you independently choose on the left?', 'Within one length, the left half changes in base-7 order.'],
		rubric: ['Skip whole length buckets.', 'Use one-based ranks at bucket boundaries.', 'Mirror the complement of each leading digit in reverse order.'],
		cases: [
			["1", "4", "A one-digit number must have a middle digit of 4. This is the only balanced mirror number of length 1, so it comes first."],
			["10", "246", "After 4 come the seven two-digit numbers from 17 through 71 that satisfy the pair rule. The three-digit numbers then begin 147 and 246, so 246 is tenth overall."],
			["8", "71"],
			["20", "1537"],
			["64", "7711"],
			["123456789", "16151247771114673727"],
			["1000000000000000000", "4236331654332156274174174162376554327552564"]
		]
	}),
	exercise({
		id: 'distinct-factor-summary', unitId: 'integer-arithmetic', title: 'Distinct factor summary', year: 2012, track: 1, marks: 24,
		skill: 'Strip repeated prime powers and account for a leftover prime',
		prompt: "Find the different prime numbers that divide a positive integer `n`. Count each prime once, even if it divides `n` more than once. Find the largest of these primes as well.",
		input: "One line contains the integer `n`.",
		output: "Print two integers separated by one space: the number of distinct prime factors and the largest prime factor. For `n = 1`, print `0 0`.",
		constraints: "`n` is from 1 to 10¹².",
		hints: ['When a trial divisor works, divide out every copy of it.', 'What can be said about a remaining value above 1 once the trial divisor squared exceeds it?'],
		rubric: ['Count a prime only once.', 'Handle a prime input and a large leftover prime.', 'Treat 1 as a separate case with no prime factors.'],
		cases: [
			["72", "2 3", "72 = 2³ × 3². Its distinct prime factors are 2 and 3, so there are two factors and the larger is 3."],
			["198", "3 11"],
			["1", "0 0"],
			["81", "1 3"],
			["999966000289", "1 999983"],
			["999983", "1 999983"],
			["999999996000", "4 83333333"]
		]
	}),
	exercise({
		id: 'rail-switch-log', unitId: 'state-simulation', title: 'Rail switch log', year: 2012, track: 2, marks: 23,
		skill: 'Store independent mutable switch state',
		prompt: `Each railway switch has one stem port \`S\`, two branch ports \`L\` and \`R\`, and a pointer to one of the branches. Switches have independent pointers.

Process the train arrivals in order:

- A train entering from \`S\` leaves by the branch currently pointed to. A flip switch (\`F\`) then switches its pointer to the other branch. A memory switch (\`M\`) keeps its pointer.
- A train entering from \`L\` or \`R\` leaves by \`S\`. A memory switch then points to the branch the train used to enter. A flip switch keeps its pointer.

Find the exit port for every arrival.`,
		input: `The first line contains the number of switches \`n\` and the number of arrivals \`m\`, separated by a space.

The second line gives the \`n\` switch types as a string of \`M\`s and \`F\`s. The third line gives their initial pointers as a string of \`L\`s and \`R\`s. In both strings, the first character describes switch 1, the next describes switch 2, and so on.

Each of the next \`m\` lines contains a switch number from 1 to \`n\`, a space, and the entry port \`S\`, \`L\` or \`R\`.`,
		output: "Print all exit ports in arrival order, as one string with no spaces.",
		constraints: "`n` and `m` are each from 1 to 20,000.",
		hints: ['Separate the port you output from the new switch state.', 'Only the chosen switch may change during an arrival.'],
		rubric: ['Update flip switches only after a stem arrival.', 'Update memory switches only on a branch arrival.', 'Apply each arrival in order to the correct one-based switch.'],
		cases: [
			["2 5\nMF\nLR\n1 R\n1 S\n2 S\n2 L\n2 S", "SRRSL", "Entering switch 1 from R gives S and sets its pointer to R, so the next arrival from S gives R. Switch 2 initially points to R, so its first stem arrival gives R and flips the pointer to L. The branch arrival gives S and leaves its pointer at L. Its final arrival from S gives L."],
			["1 4\nF\nL\n1 S\n1 S\n1 R\n1 S", "LRSL"],
			["1 1\nM\nL\n1 S", "L"],
			["4 6\nMMFF\nLRRL\n1 R\n3 S\n4 R\n3 S\n1 L\n4 S", "SRSLSL"],
			["3 6\nFMF\nLRL\n1 L\n1 S\n2 R\n2 S\n3 S\n3 S", "SLSRLR"],
			["10 3\nMMMMMMMMMF\nLLLLLLLLLR\n10 S\n1 S\n10 S", "RLL"],
			[
				["20000 20000", "MF".repeat(10_000), "LR".repeat(10_000),
					"19999 R\n19999 S\n20000 S\n20000 S\n".repeat(5_000).trimEnd()].join("\n"),
				"SRRL".repeat(5_000)
			]
		]
	}),
	exercise({
		id: 'bag-of-letters-route', unitId: 'grid-graphs', title: 'Bag-of-letters route', year: 2012, track: 3, marks: 23,
		skill: 'Build implicit edges with frequency vectors and search by layers',
		prompt: `Each listed word is a place you can visit. You can move from one word to another in one step if at most \`d\` individual letter insertions or deletions would make their letter counts match.

The order of the letters does not matter. Inserting a letter or deleting a letter costs one edit. Replacing a letter uses one deletion and one insertion. Different words with the same letter counts are neighbours even when \`d = 0\`.

Find the fewest steps from the start word to the finish word. Every stop on the route must be one of the listed words.`,
		input: `The first line contains the number of words \`n\` and maximum edits per step \`d\`, separated by a space.

The second line contains \`n\` distinct, space-separated words using uppercase letters \`A\` through \`Z\`.

The third line contains the indices \`s\` and \`t\` of the start and finish words. The first word on the list has index 1.`,
		output: "Print the minimum number of steps from `s` to `t`. Print `-1` if the finish is unreachable, or `0` if both indices are the same.",
		constraints: `- \`n\` is from 1 to 450.
- Each word contains 1 to 20 letters.
- \`d\` is nonnegative.`,
		hints: ['Count each letter separately before considering any pairs of words.', 'When every move costs one, what queue order discovers shortest distances?'],
		rubric: ['Use insertions and deletions only, so replacements cost two unless counts already cancel.', 'Allow zero-distance anagram edges between distinct words.', 'Return 0 for the same start and finish and −1 for an unreachable finish.'],
		cases: [
			["4 2\nAB AC ACC Z\n1 3", "2", "AB and ACC need three edits to match, so they are not neighbours. You can go from AB to AC with two edits, then from AC to ACC with one edit. This takes two steps."],
			["3 0\nDOG GOD CAT\n1 2", "1"],
			["3 1\nAB A ABC\n2 3", "2"],
			["3 0\nAB BA BB\n1 3", "-1"],
			["6 2\nAAAA AAA AA A BB B\n1 6", "3"],
			["1 0\nZ\n1 1", "0"]
		]
	}),
	exercise({
		id: 'dial-reunion', unitId: 'integer-arithmetic', title: 'Dial reunion', year: 2013, track: 1, marks: 25,
		skill: 'Find the first positive meeting using a greatest common divisor',
		prompt: `A dial has positions numbered from 0 to \`m - 1\`. Two pointers start together at position \`p\`. At each tick, the first pointer advances by \`a\` positions and the second by \`b\`, wrapping around the dial as needed.

Find the first tick after the start when they occupy the same position again. A meeting is tested only after both pointers have moved.`,
		input: "One line contains four space-separated integers in the order `m a b p`.",
		output: "Print the first positive meeting tick, a space and the position where they meet.",
		constraints: `- \`m\` is from 2 to 10¹².
- \`p\` is from 0 to \`m - 1\`.
- \`a\` and \`b\` are each from 0 to 10¹².`,
		hints: ['Track how far apart the pointers are after k ticks.', 'Find the least positive multiple of the modular step difference that returns to zero.'],
		rubric: ['Find the first positive rather than the initial meeting.', 'Handle equal speeds and wrap-around.', 'Avoid simulating up to one trillion ticks.'],
		cases: [
			["12 3 7 2", "3 11", "After the first tick the pointers are at 5 and 9. After the second they are at 8 and 4. At the third tick both reach position 11."],
			["11 4 4 6", "1 10"],
			["2 4 7 0", "2 0"],
			["12 0 5 9", "12 9"],
			["1000000000000 937 938 857", "1000000000000 857"],
			["3600 216 582 110", "600 110"]
		]
	}),
	exercise({
		id: 'maximum-slides', unitId: 'state-simulation', title: 'Two-slide turns', year: 2013, track: 2, marks: 26,
		skill: 'Enumerate maximal slides on a board whose occupancy changes',
		prompt: `A board contains one neutral piece and any number of friendly pieces. A slide moves a piece in one of the eight compass directions, including diagonals. Move through empty cells until the next cell would be outside the board or occupied by a piece or wall. The piece must move at least one cell.

A turn first slides the neutral piece, then slides one friendly piece on the resulting board. The neutral piece's starting cell is empty after its slide, and its new cell is occupied.

Count all turns from the initial board. Different choices of neutral direction, friendly piece or friendly direction count separately.`,
		input: `The first line contains the height \`H\` and width \`W\`, separated by a space. The next \`H\` lines describe the board from top to bottom, with \`W\` characters per row.

- \`.\` is an empty cell.
- \`#\` is a wall.
- \`N\` is the single neutral piece.
- \`P\` is a friendly piece.`,
		output: "Print one integer, the number of legal turns.",
		constraints: "`H` and `W` are each from 1 to 20.",
		hints: ['A slide’s validity depends on its first step, but the neutral token must finish on the last possible cell.', 'Restore the neutral token’s original square before trying another first move.'],
		rubric: ['Include diagonal directions.', 'Vacate the neutral start and block its new square.', 'Count only turns with both nonzero slides.'],
		cases: [
			["3 4\nP...\n.N#.\n...P", "27", "The neutral piece can slide north, north-east, west, south-west, south or south-east. In that order, the resulting boards allow 4, 5, 4, 5, 5 and 4 friendly slides, for a total of 27."],
			["3 3\nP#P\n#N#\nP#P", "0"],
			["1 1\nN", "0"],
			["1 5\nN..P.", "1"],
			["4 4\nN...\n.P#.\n..#.\nP..P", "20"],
			["4 3\n.P.\n.N.\n.##\n...", "21"]
		]
	}),
	exercise({
		id: 'tri-state-panel', unitId: 'enumeration-search', title: 'Three-state panel', year: 2013, track: 3, marks: 24,
		skill: 'Solve linear constraints over residues modulo three',
		prompt: `Every cell in a grid shows 0, 1 or 2. When you press a cell, its value and the values of all its neighbours that share a side increase by one, wrapping from 2 back to 0.

Choose a press count of 0, 1 or 2 for every cell. Count the different grids of press counts that leave all values at 0. Applying the same counts in a different order does not make another choice.`,
		input: "The first line contains the height `H` and width `W`, separated by a space. The next `H` lines each contain `W` digits from 0 to 2 with no spaces, giving the initial grid.",
		output: "Print the number of press-count grids that clear the panel. Print `0` if none do.",
		constraints: "`H` and `W` are each from 1 to 7.",
		hints: ['Write one equation for the final value of each cell.', 'Over modulo 3, both nonzero pivot values are invertible. What do free variables contribute to the count?'],
		rubric: ['Represent the unchanged target using the negative of each initial value.', 'Check consistency after eliminating fixed variables.', 'Return 3 to the power of the number of free variables when consistent.'],
		cases: [
			["1 2\n11", "3", "Either cell affects both cells. They both start at 1, so the total number of presses must be 2 modulo 3. With each count limited to 0, 1 or 2, the choices are (0, 2), (1, 1) and (2, 0)."],
			["1 2\n12", "0"],
			["1 1\n1", "1"],
			["2 2\n00\n00", "3"],
			["2 3\n100\n020", "0"],
			["3 3\n001\n201\n111", "1"],
			["5 7\n0012011\n0021021\n2102100\n1210212\n2120120", "3"],
			["5 7\n1012011\n0021021\n2102100\n1210212\n2120120", "0"],
			["6 7\n0000000\n0000000\n0000000\n0000000\n0000000\n0000000", "1"]
		]
	}),
	exercise({
		id: 'position-sieve', unitId: 'integer-arithmetic', title: 'Position sieve', year: 2014, track: 1, marks: 25,
		skill: 'Delete by current position and look up strict neighbours',
		prompt: `Start with the list 1 through \`n\`, in order. Apply \`r\` rounds of deletions. Number rounds and list positions from 1.

For each round \`j\`, use its instruction to choose a step:

- If the instruction is at least 2, use it as the step \`k\`.
- If the instruction is 0, use the value at position \`j + 1\` of the current list as \`k\`. If that position does not exist, skip this round.

Remove the items at positions \`k\`, \`2k\`, \`3k\` and so on. All positions for a round are measured before making its deletions. The survivors keep their order.

After the last round, find the closest surviving value on either side of \`x\`. The value \`x\` itself cannot be its own neighbour.`,
		input: `The first line contains the starting size \`n\` and number of rounds \`r\`, separated by a space.

The second line contains \`r\` space-separated instructions, each either 0 or an integer of at least 2. The third line contains the integer \`x\`.`,
		output: "Print two space-separated integers on one line. Give the largest surviving value strictly below `x`, then the smallest surviving value strictly above it. Print `-1` for either missing neighbour.",
		constraints: `- \`n\` is from 1 to 30,000.
- \`r\` is from 1 to 30.`,
		hints: ['Use the list before any deletion in the round to resolve a step of zero.', 'If x itself survives, neither requested neighbour may equal it.'],
		rubric: ['Apply all the deletions in each round simultaneously.', 'Use the survivor list when choosing the next adaptive step.', 'Handle a missing adaptive position or a missing strict neighbour.'],
		cases: [
			["10 1\n3\n6", "5 7", "The step of 3 removes 3, 6 and 9 from the starting list. The nearest surviving values below and above 6 are 5 and 7."],
			["12 2\n2 3\n5", "3 7"],
			["1 2\n2 99\n1", "-1 -1"],
			["15 3\n3 2 7\n12", "10 13"],
			["25 2\n2 2\n18", "17 21"],
			["30000 5\n2 3 5 7 9\n29995", "29991 -1"],
			["10 2\n0 0\n8", "7 -1"],
			["4 4\n2 2 0 0\n1", "-1 -1"]
		]
	}),
	exercise({
		id: 'pipe-circuits', unitId: 'grid-graphs', title: 'Pipe circuits', year: 2014, track: 2, marks: 25,
		skill: 'Find closed components constructed from reciprocal grid ports',
		prompt: `A rectangular board contains straight or bent pipes. Every pipe has two ports, each pointing north, east, south or west. Two pipes in neighbouring cells connect only when they both have ports facing each other. A port facing outside the board or into an empty cell is unconnected.

A circuit is a group of connected pipes in which every pipe has both ports connected. Count the circuits and find the size of the largest one, measured in cells.`,
		input: `The first line contains the height \`H\` and width \`W\`, separated by a space.

Each of the next \`H\` lines contains \`W\` space-separated tokens. The token \`--\` denotes an empty cell. Every other token contains two distinct letters from \`N\`, \`E\`, \`S\` and \`W\`, one for each port.`,
		output: "Print the number of circuits and the largest circuit size as two integers separated by a space. If there are no circuits, print `0 0`.",
		constraints: "`H` and `W` are each from 1 to 40.",
		hints: ['Check the opposite port before making a graph edge.', 'A connected component of two-port cells is a closed circuit exactly when every degree is two.'],
		rubric: ['Ignore exits outside the grid and unmatched ports.', 'Do not count open chains as circuits.', 'Visit each connected cell only once.'],
		cases: [
			["2 2\nES SW\nNE NW", "1 4", "Each corner pipe connects to its two neighbours around the edge of the 2-by-2 board. All four pipes form one closed circuit."],
			["2 3\n-- EW SW\n-- NE NW", "0 0"],
			["2 5\nES SW -- ES SW\nNE NW -- NE NW", "2 4"],
			["2 5\nES SW ES EW SW\nNE NW NE EW NW", "2 6"],
			["2 3\nES EW SW\nNE EW NW", "1 6"],
			["1 3\nEW EW EW", "0 0"],
			["3 3\nES EW SW\nNS -- NS\nNE EW NW", "1 8"]
		]
	}),
	exercise({
		id: 'ordered-subsets', unitId: 'greedy-ranking', title: 'Ordered subsets', year: 2014, track: 3, marks: 25,
		skill: 'Unrank combinations under length-first order',
		prompt: `An ordered string contains distinct letters. A candidate is formed by taking one or more positions in left-to-right order, with gaps allowed.

List the candidates from shortest to longest. Within each length, compare two candidates at their first differing letter, using the order of letters in the supplied string. Find the candidate at the given one-based position.`,
		input: "The first line contains a string of distinct uppercase letters. The second line contains the requested one-based position `k`. The position always exists.",
		output: "Print the candidate at position `k` on one line.",
		constraints: "The string has 1 to 26 letters.",
		hints: ['Skip each possible length using a binomial coefficient.', 'With a prefix fixed, count the remaining selections after each candidate next character.'],
		rubric: ['Use the supplied order even when it differs from alphabetical order.', 'Skip an entire prefix class instead of enumerating the candidate strings.', 'Handle ties at the ends of length buckets.'],
		cases: [
			["ABCD\n8", "BC", "The first four candidates are A, B, C and D. The next candidates are AB, AC, AD and BC, placing BC eighth."],
			["ZYX\n4", "ZY"],
			["X\n1", "X"],
			["ABCDEF\n15", "BF"],
			["DFZJQCE\n127", "DFZJQCE"],
			["ABCDEFGHIJKLMNOPQRSTUVWXYZ\n50000000", "ABDEGIJKLOPQSUW"]
		]
	}),
	exercise({
		id: 'symmetric-fragments', unitId: 'strings-digits', title: 'Symmetric fragments', year: 2015, track: 1, marks: 23,
		skill: 'Count partitions by matching symmetric outer fragments',
		prompt: `Split a string into two or more nonempty, contiguous fragments. A split is symmetric if reading the list of fragments backwards gives the same list. The fragments themselves are compared as written.

Count symmetric splits with an even number of fragments and with an odd number. Splits with different cut positions count separately.`,
		input: "One line contains the string, made of uppercase letters `A` through `Z`.",
		output: "Print two space-separated integers, the count for an even number of fragments, then the count for an odd number.",
		constraints: "The string has 2 to 60 letters.",
		hints: ['When a prefix and suffix match, a split inside them contributes the same parity.', 'Use one empty even split for an empty middle, and one odd split that leaves a nonempty middle whole.'],
		rubric: ['Compare fragments as full strings, not character multisets.', 'Memoise or tabulate the inner substrings.', 'Exclude leaving the entire input in one fragment.'],
		cases: [
			["AABA", "0 1", "The only symmetric split of `AABA` is `A | AB | A`. It has three fragments. Leaving the whole string in one fragment is outside the definition."],
			["ABAB", "1 0"],
			["AB", "0 0"],
			["RAMMARRAMMAR", "4 8"],
			["AAAAAAAA", "8 7"],
			["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0 0"],
			["AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "536870912 536870911"]
		]
	}),
	exercise({
		id: 'seeded-fleet', unitId: 'state-simulation', title: 'Seeded fleet', year: 2015, track: 2, marks: 27,
		skill: 'Validate generated placements and rejected proposals on a grid',
		prompt: `Place a list of ships on a rectangular grid in the given order. A ship occupies a line of cells, extending right or down from its proposed starting cell. Row and column numbers start at 0 at the top-left corner.

The proposal generator starts with state 0. For each proposal, including any that you reject, update the state to the remainder of \`a × state + c\` modulo \`m\`. Use the nonnegative remainder. If the updated state is \`s\`, decode its placement as follows:

- Start in the row given by \`s\` modulo the height of the board.
- Start in the column given by the integer quotient of \`s\` divided by the height, reduced modulo the width.
- Use \`H\` (right) if the integer quotient of \`s\` divided by the number of cells is even, and \`V\` (down) if it is odd.

A placement is valid if the whole ship fits, does not overlap a placed ship, and does not share a side or corner with any placed ship. Place each ship at its first valid proposal. If a ship has no valid proposal within \`k\` tries, the placement fails. Continue the generator state between ships.`,
		input: `The first line contains the board height and width, separated by a space.

The second line contains four space-separated integers in the order \`a c m k\`: the multiplier, increment, positive modulus and proposal limit per ship.

The third line contains the space-separated positive ship lengths in placement order.`,
		output: "If every ship can be placed, print its zero-based starting row, column and direction (`H` or `V`), separated by spaces. Print one line per ship in placement order. If any ship fails, print only `IMPOSSIBLE`.",
		constraints: `- The height and width are each from 1 to 15.
- There are 1 to 12 ships.
- \`k\` is from 1 to 1,000.`,
		hints: ['Advance the state before decoding each proposal, even when you later reject it.', 'Check the candidate footprint against the eight-neighbour halo of previous ships.'],
		rubric: ['Decode orientation and coordinates from the same state.', 'Reject overlap, diagonal contact and edges correctly.', 'Preserve generator state between proposals and ships.'],
		cases: [
			["6 6\n3 17 97 100\n3 2 1", "5 2 H\n2 5 V\n1 0 H", "The first two states, 17 and 68, place the first two ships at (5, 2) horizontally and (2, 5) vertically. State 27 proposes (3, 4), which touches the second ship. The next state is 1, which places the last ship horizontally at (1, 0)."],
			["2 2\n1 1 32 5\n1 1", "IMPOSSIBLE"],
			["1 4\n1 1 8 4\n2 1", "IMPOSSIBLE"],
			["6 6\n5 1 101 80\n4 2 1", "1 0 H\n2 5 V\n5 1 V"],
			["5 7\n11 19 163 100\n3 2 2 1", "4 3 H\n0 6 V\n2 2 H\n1 0 V"],
			["2 3\n1 0 5 1\n1 1", "IMPOSSIBLE"]
		]
	}),
	exercise({
		id: 'multiset-lineup', unitId: 'greedy-ranking', title: 'Multiset lineup', year: 2015, track: 3, marks: 25,
		skill: 'Skip multiset permutations with multinomial counts',
		prompt: `Arrange all the input letters in a row. Equal letters are indistinguishable, so two arrangements that look the same count as one.

List the different arrangements in alphabetical order and find the one at the given position, starting from 1.`,
		input: "The first line contains a string of letters from `A` to `F`. Letters may repeat. The second line contains the position `k`.",
		output: "Print the arrangement at position `k`. If there are fewer than `k` arrangements, print `NONE`.",
		constraints: `- The string has 1 to 18 letters.
- \`k\` is from 1 to 10¹⁶.`,
		hints: ['How many different completions survive if you choose a particular character as the next one?', 'Use factorial ratios of the remaining multiplicities, rather than listing the suffixes.'],
		rubric: ['Choose letters by alphabetical order at each position.', 'Count each distinct ordering once.', 'Reject out-of-range ranks without enumerating permutations.'],
		cases: [
			["AABC\n8", "BACA", "Six distinct arrangements begin with A. The next two are BAAC and BACA, so BACA is eighth."],
			["ABB\n4", "NONE"],
			["A\n1", "A"],
			["ABAACA\n7", "AABAAC"],
			["FFFF\n1", "FFFF"],
			["ABCADEFFDBBA\n125162", "AAFBADFBBCED"],
			["AAABBCCCDEEFAAABB\n100000001", "AABFCEBBBCAEAAACD"]
		]
	})
];
