import { paperReference } from '../papers';
import type { PracticeQuestion, Track } from '../types';

type Cases = [input: string, output: string][];

function exercise({
	id, unitId, title, year, track, marks, skill, prompt, starterCode, hints, rubric, cases
}: Omit<PracticeQuestion, 'difficulty' | 'sourceRefs' | 'examples' | 'tests'> & {
	year: number;
	track: Track;
	cases: Cases;
}): PracticeQuestion {
	const tests = cases.map(([input, output]) => ({ input, output }));
	return {
		id, unitId, title, marks, skill, prompt, starterCode, hints, rubric,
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
		prompt: 'Read m, a, b and n on one line. The first two terms are a and b. Every later term is the sum of its two predecessors, reduced modulo m. Print the nth term, with the first term numbered 1. The modulus is between 2 and 500, both starting values are between 0 and m − 1, and n is between 1 and 10¹⁸.',
		starterCode: 'm, a, b, n = map(int, input().split())\n\n# Print the nth term.\n',
		hints: ['Could two identical terms have different successors?', 'Store the two-term state together with the first index where you saw it.'],
		rubric: ['Handle n = 1 and n = 2.', 'Track both terms when detecting a repeat.', 'Reduce the remaining distance by the period for huge indices.'],
		cases: [
			["7 2 4 5", "2"],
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
		prompt: 'The first line gives the number of badges n and a positive draw count d. The second contains n two-character badges, each with a shape followed by a colour. Begin at the first badge in a circle. Count the current badge as one, draw the dth badge, and resume at its successor. The draw order gives a line of singleton stacks. Two stacks may merge if their top badges share a shape or a colour and their positions differ by 1 or 2. Put the right stack on top of the left and remove its old position. Simulate three policies from the same starting line: (1) use the leftmost right-hand stack; (2) make the tallest combined stack; (3) leave the most legal moves after the merge. Break ties in policies 2 and 3 by preferring the leftmost right-hand stack. When that still leaves a tie, all policies prefer distance 1. Stop each simulation when no move remains. Print three lines, one per policy, containing the number of remaining stacks and the top badge of the first stack. There are 1 to 60 badges and d is at most 10,000.',
		starterCode: 'n, d = map(int, input().split())\nbadges = input().split()\n\n# Deal the badges and apply the merge rules.\n',
		hints: ['Keep the same index after drawing, then wrap it into the shortened circle.', 'Separate legal-move generation from move ranking so the third policy can evaluate proposed states.'],
		rubric: ['Count the starting badge in both normal and wrapped draws.', 'Track top badges and complete stack heights.', 'Rank all legal moves with the correct tie breaks and simulate each policy from a fresh copy.'],
		cases: [
			["5 2\nAB CD AE XF XD", "2 XD\n2 XD\n2 XD"],
			["6 7\nAX XY AZ BZ AY CZ", "2 BZ\n2 BZ\n2 BZ"],
			["1 9999\nAB", "1 AB\n1 AB\n1 AB"],
			["5 1\nAB CD EF GH IJ", "5 AB\n5 AB\n5 AB"],
			["8 20\nBB BD CE DE DF EG FF ZA", "6 DF\n6 DF\n6 DF"],
			["7 99\nAC AD BB BC CC DF EF", "5 BC\n5 BC\n4 AD"],
			["4 1\nAA BA CB CB", "2 BA\n2 BA\n2 BA"],
			["12 7\nCZ BX DX BY AX CY CY AX CZ BX BY AX", "5 BY\n3 CZ\n3 AX"]
		]
	}),
	exercise({
		id: 'balanced-mirrors', unitId: 'greedy-ranking', title: 'Balanced mirror numbers', year: 2011, track: 3, marks: 24,
		skill: 'Locate a length block and unrank the free half',
		prompt: 'A balanced mirror number uses digits 1 through 7, and each opposite pair of digits adds to 8. For an odd length, the single middle digit must be 4. Read the one-based rank n, between 1 and 10¹⁸. Print the nth balanced mirror number in ordinary numerical order.',
		starterCode: 'rank = int(input())\n\n# Print the number at this rank.\n',
		hints: ['How many digits can you independently choose on the left?', 'Within one length, the left half changes in base-7 order.'],
		rubric: ['Skip whole length buckets.', 'Use one-based ranks at bucket boundaries.', 'Mirror the complement of each leading digit in reverse order.'],
		cases: [
			["1", "4"],
			["10", "246"],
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
		prompt: 'Read an integer n between 1 and 10¹². Print the number of different prime factors of n and the largest of those factors, separated by a space. For n = 1 print 0 0.',
		starterCode: 'n = int(input())\n\n# Print the number of distinct factors and the largest.\n',
		hints: ['When a trial divisor works, divide out every copy of it.', 'What can be said about a remaining value above 1 once the trial divisor squared exceeds it?'],
		rubric: ['Count a prime only once.', 'Handle a prime input and a large leftover prime.', 'Treat 1 as a separate case with no prime factors.'],
		cases: [
			["72", "2 3"],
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
		prompt: 'The first line gives the number n of switches and m of arrivals. The second line is a string of n characters, M for memory switches and F for flip switches. The third is a string of n characters, L or R, giving the initial pointed branches. Each of the next m lines gives a one-based switch number and an entry port S, L or R. S is the stem. On a stem arrival, the train exits through the currently pointed branch. A flip switch toggles after a stem arrival only. An arrival from either branch always exits through S. A memory switch remembers the arriving branch on a branch arrival only. Print all exit ports as a single string. Both n and m are between 1 and 20,000.',
		starterCode: 'n, m = map(int, input().split())\nmodes = input().strip()\nbranches = list(input().strip())\narrivals = [input().split() for _ in range(m)]\n\n# Print the exits.\n',
		hints: ['Separate the port you output from the new switch state.', 'Only the chosen switch may change during an arrival.'],
		rubric: ['Update flip switches only after a stem arrival.', 'Update memory switches only on a branch arrival.', 'Apply each arrival in order to the correct one-based switch.'],
		cases: [
			["2 5\nMF\nLR\n1 R\n1 S\n2 S\n2 L\n2 S", "SRRSL"],
			["1 4\nF\nL\n1 S\n1 S\n1 R\n1 S", "LRSL"],
			["1 1\nM\nL\n1 S", "L"],
			["4 6\nMMFF\nLRRL\n1 R\n3 S\n4 R\n3 S\n1 L\n4 S", "SRSLSL"],
			["3 6\nFMF\nLRL\n1 L\n1 S\n2 R\n2 S\n3 S\n3 S", "SLSRLR"]
		]
	}),
	exercise({
		id: 'bag-of-letters-route', unitId: 'grid-graphs', title: 'Bag-of-letters route', year: 2012, track: 3, marks: 23,
		skill: 'Build implicit edges with frequency vectors and search by layers',
		prompt: 'The first line gives n and a nonnegative move limit d. The second contains n distinct uppercase words. The third gives one-based indices s and t. A move between two different words costs one graph step and is allowed if at most d individual letter insertions or deletions turn one word’s bag of letters into the other’s. Reordering is free. Print the minimum number of moves from s to t, or −1 if unreachable. There are at most 450 words and each is at most 20 letters.',
		starterCode: 'n, d = map(int, input().split())\nwords = input().split()\nstart, finish = map(int, input().split())\n\n# Print the shortest distance or -1.\n',
		hints: ['Count each letter separately before considering any pairs of words.', 'When every move costs one, what queue order discovers shortest distances?'],
		rubric: ['Use insertions and deletions only, so replacements cost two unless counts already cancel.', 'Allow zero-distance anagram edges between distinct words.', 'Return 0 for the same start and finish and −1 for an unreachable finish.'],
		cases: [
			["4 2\nAB AC ACC Z\n1 3", "2"],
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
		prompt: 'Read four integers m, a, b and p. Two pointers both start on position p of a dial labelled from 0 to m − 1. At each tick the first advances by a and the second by b, both wrapping around. Print the first strictly positive tick on which they occupy the same position and that position. The modulus m is between 2 and 10¹², p is a valid position, and both step lengths are between 0 and 10¹².',
		starterCode: 'm, a, b, p = map(int, input().split())\n\n# Print the tick and meeting position.\n',
		hints: ['Track how far apart the pointers are after k ticks.', 'Find the least positive multiple of the modular step difference that returns to zero.'],
		rubric: ['Find the first positive rather than the initial meeting.', 'Handle equal speeds and wrap-around.', 'Avoid simulating up to one trillion ticks.'],
		cases: [
			["12 3 7 2", "3 11"],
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
		prompt: 'Read the rows and columns of a rectangular board, then its rows. A dot is empty, # is a wall, N is the single neutral token, and P is one of the friendly tokens. A slide chooses one of the eight compass directions and stops on the last empty cell before encountering a boundary or occupied cell. A zero-distance slide is illegal. A turn slides N once, then exactly one P once on the resulting board. Print the number of turns. Different choices of the neutral direction, friendly piece or friendly direction are counted separately. There are at most 20 rows and 20 columns.',
		starterCode: 'rows, cols = map(int, input().split())\nboard = [list(input()) for _ in range(rows)]\n\n# Count complete legal turns.\n',
		hints: ['A slide’s validity depends on its first step, but the neutral token must finish on the last possible cell.', 'Restore the neutral token’s original square before trying another first move.'],
		rubric: ['Include diagonal directions.', 'Vacate the neutral start and block its new square.', 'Count only turns with both nonzero slides.'],
		cases: [
			["3 4\nP...\n.N#.\n...P", "27"],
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
		prompt: 'Read rows and columns followed by the grid, each row a string of digits 0, 1 or 2. Pressing a cell increments it and each existing orthogonal neighbour modulo 3. For every cell choose a press count of 0, 1 or 2. Print the number of different count grids that leave every entry zero. Order of presses is irrelevant. Both dimensions are between 1 and 7.',
		starterCode: 'rows, cols = map(int, input().split())\nboard = [list(map(int, input().strip())) for _ in range(rows)]\n\n# Count press grids that leave all cells at zero.\n',
		hints: ['Write one equation for the final value of each cell.', 'Over modulo 3, both nonzero pivot values are invertible. What do free variables contribute to the count?'],
		rubric: ['Represent the unchanged target using the negative of each initial value.', 'Check consistency after eliminating fixed variables.', 'Return 3 to the power of the number of free variables when consistent.'],
		cases: [
			["1 2\n11", "3"],
			["1 2\n12", "0"],
			["1 1\n1", "1"],
			["2 2\n00\n00", "3"],
			["2 3\n100\n020", "0"],
			["3 3\n001\n201\n111", "1"],
			["6 7\n0000000\n0000000\n0000000\n0000000\n0000000\n0000000", "1"]
		]
	}),
	exercise({
		id: 'position-sieve', unitId: 'integer-arithmetic', title: 'Position sieve', year: 2014, track: 1, marks: 25,
		skill: 'Delete by current position and look up strict neighbours',
		prompt: 'Read n and r. Start with integers 1 through n in order. The second line contains r instructions, each either 0 or a step length of at least 2. On round j, a zero asks you to use the value currently in position j + 1 as the step. If that position is missing, skip that round. Remove every kth item for the resulting step k, counting positions from 1 in the list before that round’s deletions. The third line gives x. Print the largest surviving value strictly below x and the smallest surviving value strictly above x. Print −1 for a missing neighbour. n is between 1 and 30,000 and r is between 1 and 30.',
		starterCode: 'n, rounds = map(int, input().split())\nsteps = list(map(int, input().split()))\nx = int(input())\n\n# Print both strict neighbours.\n',
		hints: ['Use the list before any deletion in the round to resolve a step of zero.', 'If x itself survives, neither requested neighbour may equal it.'],
		rubric: ['Apply all the deletions in each round simultaneously.', 'Use the survivor list when choosing the next adaptive step.', 'Handle a missing adaptive position or a missing strict neighbour.'],
		cases: [
			["10 1\n3\n6", "5 7"],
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
		prompt: 'Read rows and columns, then the board in space-separated tokens. Each cell is -- for empty, or two different compass letters from N, E, S, W indicating the pipe ports. A connection joins adjacent pipes only if their facing ports both exist. A circuit is a connected component where both ports of every cell connect. Print the number of circuits and the size of the largest in cells, or 0 0 if there are no circuits. Both dimensions are at most 40.',
		starterCode: 'rows, cols = map(int, input().split())\nboard = [input().split() for _ in range(rows)]\n\n# Print the circuit count and largest size.\n',
		hints: ['Check the opposite port before making a graph edge.', 'A connected component of two-port cells is a closed circuit exactly when every degree is two.'],
		rubric: ['Ignore exits outside the grid and unmatched ports.', 'Do not count open chains as circuits.', 'Visit each connected cell only once.'],
		cases: [
			["2 2\nES SW\nNE NW", "1 4"],
			["2 3\n-- EW SW\n-- NE NW", "0 0"],
			["2 5\nES SW -- ES SW\nNE NW -- NE NW", "2 4"],
			["2 3\nES EW SW\nNE EW NW", "1 6"],
			["1 3\nEW EW EW", "0 0"],
			["3 3\nES EW SW\nNS -- NS\nNE EW NW", "1 8"]
		]
	}),
	exercise({
		id: 'ordered-subsets', unitId: 'greedy-ranking', title: 'Ordered subsets', year: 2014, track: 3, marks: 25,
		skill: 'Unrank combinations under length-first order',
		prompt: 'Read an ordered string of 1 to 26 distinct uppercase characters, then a valid one-based rank. Each nonempty subsequence of that string is a candidate, preserving original order. Candidates are sorted by increasing length, then lexicographically using the supplied character order. Print the candidate at that rank.',
		starterCode: 'alphabet = input().strip()\nrank = int(input())\n\n# Print the subsequence at this rank.\n',
		hints: ['Skip each possible length using a binomial coefficient.', 'With a prefix fixed, count the remaining selections after each candidate next character.'],
		rubric: ['Use the supplied order even when it differs from alphabetical order.', 'Skip an entire prefix class instead of enumerating the candidate strings.', 'Handle ties at the ends of length buckets.'],
		cases: [
			["ABCD\n8", "BC"],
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
		prompt: 'Read one uppercase string of length 2 to 60. A split into two or more nonempty contiguous fragments is symmetric if the ordered list of complete fragments reads the same forwards and backwards. Print the number of symmetric splits with an even number of fragments, and then the number with an odd number. Different cut locations count separately; a single whole-string fragment is excluded.',
		starterCode: 'word = input().strip()\n\n# Print the count of even- and odd-fragment splits.\n',
		hints: ['When a prefix and suffix match, a split inside them contributes the same parity.', 'Use one empty even split for an empty middle, and one odd split that leaves a nonempty middle whole.'],
		rubric: ['Compare fragments as full strings, not character multisets.', 'Memoise or tabulate the inner substrings.', 'Exclude leaving the entire input in one fragment.'],
		cases: [
			["AABA", "0 1"],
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
		prompt: 'First read rows and columns. The second line has multiplier a, increment c, modulus m and positive attempt limit k. The third lists ship lengths in placement order. The generator state starts at zero. Each proposal updates it to (a × state + c) modulo m. From the updated state s, pick zero-based row s modulo rows, column floor(s / rows) modulo columns, and direction H (right) or V (down) according as floor(s / (rows × columns)) is even or odd. A ship must fit and may not touch any previous ship, even diagonally. Place each ship at its first valid proposal, trying at most k proposals for that ship. Every proposal advances the same generator. If any ship fails, print IMPOSSIBLE. Otherwise print its row, column and direction on one line for each ship. Board dimensions are 1 to 15, there are at most 12 ships and k is at most 1,000.',
		starterCode: 'rows, cols = map(int, input().split())\na, c, m, k = map(int, input().split())\nlengths = list(map(int, input().split()))\n\n# Place and report the fleet.\n',
		hints: ['Advance the state before decoding each proposal, even when you later reject it.', 'Check the candidate footprint against the eight-neighbour halo of previous ships.'],
		rubric: ['Decode orientation and coordinates from the same state.', 'Reject overlap, diagonal contact and edges correctly.', 'Preserve generator state between proposals and ships.'],
		cases: [
			["6 6\n3 17 97 100\n3 2 1", "5 2 H\n2 5 V\n1 0 H"],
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
		prompt: 'Read a string of 1 to 18 characters from A through F, then an integer k. The characters may repeat. Sort all distinct permutations of the string alphabetically. Print the kth permutation, using a one-based index, or NONE if k is larger than the number available. k is positive and at most 10¹⁶.',
		starterCode: 'items = input().strip()\nrank = int(input())\n\n# Print the permutation or NONE.\n',
		hints: ['How many different completions survive if you choose a particular character as the next one?', 'Use factorial ratios of the remaining multiplicities, rather than listing the suffixes.'],
		rubric: ['Choose letters by alphabetical order at each position.', 'Count each distinct ordering once.', 'Reject out-of-range ranks without enumerating permutations.'],
		cases: [
			["AABC\n8", "BACA"],
			["ABB\n4", "NONE"],
			["A\n1", "A"],
			["ABAACA\n7", "AABAAC"],
			["FFFF\n1", "FFFF"],
			["ABCADEFFDBBA\n125162", "AAFBADFBBCED"],
			["AAABBCCCDEEFAAABB\n100000001", "AABFCEBBBCAEAAACD"]
		]
	})
];
