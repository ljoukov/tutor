import type { ExamPart, ExamPartCoverage, ExamQuestionCoverage } from '../coverage-types';

function code(marks: number, skill: string, practiceId: string, drillIds: string[] = []): ExamPartCoverage {
	return { part: 'a', kind: 'code', marks, skill, practiceIds: [practiceId], drillIds };
}

function written(
	part: ExamPart,
	marks: number,
	skill: string,
	prompt: string,
	answer: string,
	practiceId: string
): ExamPartCoverage {
	return { part, kind: 'written', marks, skill, practiceIds: [practiceId], writtenPractice: { prompt, answer } };
}

export const coverage2007To2010: ExamQuestionCoverage[] = [
	{ year: 2007, track: 1, parts: [
		code(24, 'Score indexed subsets and repeated values. Test identical values, several scoring subsets, and reordered input.', 'tagged-chip-score', ['lc:494']),
		written('b', 2, 'Construct a no-score example and check every way it could score.',
			'Choose three distinct numbers from 1 through 6 so that no nonempty subset sums to 7.',
			'2, 4, 6 works. Every subset sum is even, and the three numbers are distinct.', 'tagged-chip-score'),
		written('c', 4, 'Count sorted multisets with a sum and a cap on each value.',
			'How many unordered triples from 1 to 4 sum to 8 if no value appears more than twice?',
			'Three. The sorted triples are (1,3,4), (2,2,4), and (2,3,3). Enumerate their smallest element first.', 'tagged-chip-score')
	] },
	{ year: 2007, track: 2, parts: [
		code(24, 'Enumerate legal ring and centre moves. Apply tactical priority, then positional tie-breaking. Store the full state and turn for repetition.', 'ring-exchange'),
		written('b', 3, 'List all legal next boards before applying the move chooser.',
			'In Ring exchange, A moves from A.AABBB. List the legal next boards without choosing one.',
			'The centre A can fill ring position 1 to give .AAABBB. The A at ring position 2 can slide to ring position 1 to give AA.ABBB.', 'ring-exchange'),
		written('c', 3, 'Rule out a shared dead position by considering where its vacancy is.',
			'Can both players have no legal move on the same Ring exchange board? Explain separately for a vacant centre and a vacant ring position.',
			'No. With a vacant centre, the ring contains an A–B boundary, so each colour has a candidate. With a vacant ring position, the player with the centre token can move.', 'ring-exchange'),
		written('d', 5, 'Deduplicate equivalent layouts under rotations and reflection with the centre kept fixed.',
			'How many distinct ring strings come from rotating or reversing ABABAB? The centre stays fixed.',
			'Two: ABABAB and BABABA. A one-position rotation exchanges them, and neither further rotations nor reflection introduces another string.', 'ring-exchange')
	] },
	{ year: 2007, track: 3, parts: [
		code(25, 'Use expansion lengths and per-symbol counts to skip complete blocks within an exponentially long prefix.', 'rewritten-prefix-counts', ['lc:779']),
		written('b', 2, 'Propagate total block lengths through several rewrite steps.',
			'With the four rules from Rewritten prefix counts, what are the expanded lengths starting from R after six rounds and Q after four?',
			'64 and 6. R and S always double in length. Q gives P, QR, PRS, then QRRSSR, of lengths 1, 2, 3, and 6.', 'rewritten-prefix-counts'),
		written('c', 5, 'Prove a forbidden run by inspecting complete replacement chunks and their boundaries.',
			'Using only R → RS and S → SR, prove that the expanded string cannot contain RRR after a whole rewrite round.',
			'Every two-letter output block contains exactly one R. Three adjacent positions include both positions of some complete block, so they cannot all be R.', 'rewritten-prefix-counts'),
		written('d', 3, 'Construct two different preimages for a growing rewrite, then argue a lower bound on the alphabet.',
			'Give a growing rewrite on two symbols where the same result can start from either of two different single symbols. Why is one alphabet symbol insufficient?',
			'R → RR and S → RR. With one symbol and one deterministic rule of output length k > 1, output length k times the input length gives a unique input length.', 'rewritten-prefix-counts')
	] },
	{ year: 2008, track: 1, parts: [
		code(25, 'Detect primes with a sieve and count each unordered complementary pair once, including a valid equal pair.', 'prime-gap-pairs', ['lc:2761', 'lc:204']),
		written('b', 3, 'List every prime complement in sorted order, keeping an equal pair once.',
			'List the unordered pairs of primes whose sum is 26.',
			'3 + 23, 7 + 19, and 13 + 13. Check candidate smaller primes through 13 inclusive.', 'prime-gap-pairs'),
		written('c', 2, 'Reduce an odd prime-sum question to a single primality test.',
			'Which odd integers from 7 to 21 inclusive cannot be written as a sum of two primes?',
			'11 and 17. One summand must be the sole even prime, 2, and both 11 − 2 and 17 − 2 are composite.', 'prime-gap-pairs')
	] },
	{ year: 2008, track: 2, parts: [
		code(25, 'Track two rotor offsets with carry. Invert a bijection after reflection and test the first carry and a large starting count.', 'rotor-roundtrip'),
		written('b', 2, 'Trace stepping and probes in the correct order across a carry.',
			'Two dials with five offsets each start at (4,1). The first advances after each character and advances the second on wrap. What offsets are used to process each of the next three characters?',
			'(4,1), (0,2), and (1,2). The carry happens after the first character.', 'rotor-roundtrip'),
		written('c', 4, 'Count bijective wirings that preserve a pairing before extending the test to every phase.',
			'How many permutations of A, B, C, D send the two pairs {A,B}, {C,D} to the same two unordered pairs, allowing the two pairs to exchange places?',
			'Eight. Choose whether the two pairs exchange places, then choose one of two orientations independently within each pair.', 'rotor-roundtrip'),
		written('d', 4, 'Use inverse mappings to prove the fixed-wiring transformation is its own inverse.',
			'A one-step transformation is P⁻¹RP, with R pairing up distinct symbols and P a bijection. Can it map A to B and B to C, where all three symbols differ?',
			'No. Applying the transform twice cancels P with P⁻¹ and applies R twice. It must send B back to A.', 'rotor-roundtrip')
	] },
	{ year: 2008, track: 3, parts: [
		code(24, 'Run BFS over permutations with legal shelf moves. Include the sorted state and positions that require a long shortest path.', 'shelf-cycle-distance', ['lc:773']),
		written('b', 3, 'Compare exactly-k reachable states against states whose shortest distance is k.',
			'From ABCD, a step swaps positions 1–2 or swaps positions 3–4. What strings can appear after exactly two steps? Which has shortest distance two?',
			'ABCD and BADC. Only BADC has shortest distance two; applying the same swap twice returns to ABCD.', 'shelf-cycle-distance'),
		written('c', 4, 'Prove a maximum shortest distance and supply a starting configuration attaining it.',
			'With arbitrary adjacent swaps on four distinct tokens, what is the largest minimum distance to ABCD? Give a witness.',
			'Six, from DCBA. Every pair starts inverted, and an adjacent swap changes the inversion count by exactly one. Swapping any inverted adjacent pair can finish in six steps.', 'shelf-cycle-distance'),
		written('d', 4, 'Use relabeling to transfer a shortest-distance bound to any target ordering.',
			'Suppose allowed moves depend only on positions. Explain how to reduce an arbitrary target ordering of four tokens to the target ABCD.',
			'Relabel the first token of the target A, the second B, and so on, and apply the same renaming to the start. Every position-based path survives the renaming with the same length in both directions.', 'shelf-cycle-distance')
	] },
	{ year: 2009, track: 1, parts: [
		code(24, 'Match a subsequence in order without requiring it to be contiguous, and distinguish repeated index choices.', 'pattern-in-trail', ['lc:115']),
		written('b', 2, 'Count index selections for a subsequence rather than different output strings.',
			'How many ways can you keep three letters of BANANA, in order, to spell ANA?',
			'Four. The N at position 3 can be followed by either later A; the N at position 5 can be preceded by either earlier A.', 'pattern-in-trail'),
		written('c', 4, 'Find a shortest common supersequence and prove that no shorter candidate works.',
			'What is the minimum length of a string containing AB, BC, and CA as subsequences?',
			'Four. ABCA works. A string of length three must use each letter once and would require A before B before C before A.', 'pattern-in-trail')
	] },
	{ year: 2009, track: 2, parts: [
		code(24, 'Find orthogonal connected components, mark simultaneous removals, apply gravity, and retain each dispenser position independently.', 'one-click-fall', ['lc:200']),
		written('b', 3, 'Construct disjoint scoring components and check that no accidental connections change their sizes.',
			'Construct a 3×3 grid over A, B, C with exactly two removable orthogonal groups, whose size product is 4.',
			'AAB / BCB / ABC works. The two As at the top-left and the two Bs down the right side are the only groups of at least two.', 'one-click-fall'),
		written('c', 4, 'Optimize the product of component sizes subject to a fixed cell budget.',
			'Partition ten pieces into one or more groups, each of size at least two. What is the maximum product of the group sizes?',
			'36, attained by 3 + 3 + 4 or 3 + 3 + 2 + 2. Splitting a group of size at least five into 2 and its remainder increases its product. Checking the resulting sizes 2, 3, and 4 gives 36.', 'one-click-fall'),
		written('d', 4, 'Reduce region compatibility to a graph-colouring condition and find an obstruction.',
			'Four connected regions are pairwise neighbours. Why can they not be named using three colours if touching regions need different names?',
			'Each pair of regions is adjacent, so each region needs a colour different from all three others. This clique needs four colours.', 'one-click-fall')
	] },
	{ year: 2009, track: 3, parts: [
		code(23, 'Count constrained compositions by remaining sum. Use block sizes to navigate lexicographic order without listing all candidates.', 'rank-composition'),
		written('b', 2, 'Size a universal supply by taking each individual denomination’s maximum possible usage.',
			'What total number of blocks covers every sum-14 arrangement using values 1, 2, and 5? You may only reuse a block between arrangements.',
			'23. The independent maxima are fourteen 1s, seven 2s, and two 5s; each maximum can occur in some arrangement summing to 14.', 'rank-composition'),
		written('c', 5, 'Compare numeric order with dictionary order by separating length from leading digits.',
			'For strings of digits 1 to 4 that sum to 7, find the last one in dictionary order and the first in increasing numeric order. Why are they reversals for every positive total?',
			'43 and 34. Dictionary-last greedily takes 4 until the remaining total is at most 4. The numerically smallest string uses the minimum length, then starts with the smallest first digit that lets the remaining places supply the total. The remaining places are all 4, so it reverses the dictionary-last string.', 'rank-composition'),
		written('d', 5, 'Count palindromic compositions by their mirrored half and optional centre.',
			'How many palindromic compositions of 8 use parts 1, 2, or 3?',
			'11. There are seven compositions of 4 for an even-length palindrome. For odd length the centre has to be 2, leaving four compositions of 3 for a mirrored half.', 'rank-composition')
	] },
	{ year: 2010, track: 1, parts: [
		code(25, 'Compare digit multiplicities after multiplication. Check changed length and repeated digit cases.', 'base-multiplier-catalogue'),
		written('b', 2, 'Search inverse multipliers using divisibility and compare digit bags before accepting a candidate.',
			'Which smaller positive integer with the same decimal digits becomes 251748 when multiplied by a digit from 2 to 9?',
			'125874, via multiplication by 2. Check each possible divisor and reject any quotient whose digit multiset differs.', 'base-multiplier-catalogue'),
		written('c', 3, 'Count with unique-digit masks and justify when a mask replaces a multiset.',
			'Give two different three-digit numbers with the same digit set but different multiplicities. Under what promise can a set suffice?',
			'112 and 122 both have the set {1,2}. If each candidate has no repeated digits, a digit occurs either zero or one time, so set equality suffices.', 'base-multiplier-catalogue')
	] },
	{ year: 2010, track: 2, parts: [
		code(24, 'Update the current cell, choose the heading, roll the cube with fixed axes, and wrap the board in the correct order.', 'labelled-cube-walk'),
		written('b', 2, 'Work backwards from a required turn to recover compatible cell values.',
			'In Labelled cube walk, heading N must become E when the cube top is 6. Next, when facing E with cube top 3, it must keep heading E. What original cell values cause those turns?',
			'3 and 1 respectively. The first requires (value + 6) mod 4 = 1 and the second requires (value + 3) mod 4 = 0.', 'labelled-cube-walk'),
		written('c', 4, 'Enumerate closed walks while preserving orientation and distinguish position from full state.',
			'Roll a cube north, east, south, and west once each to return to its starting square. In how many of the 24 direction permutations does the top face change?',
			'Eight. These go around the loop without any opposite consecutive pair, such as N,E,S,W. Each of the other 16 includes a cancelling pair and then its remaining pair also cancels.', 'labelled-cube-walk'),
		written('d', 5, 'Prove eventual repetition from a finite complete state. The official scheme begins “Yes”, but its reasoning proves a loop is unavoidable.',
			'Give an upper bound on complete states of Labelled cube walk on a 2×2 grid, then explain why a run cannot visit distinct states indefinitely.',
			'4 × 24 × 4 × 4⁴ = 98,304 covers position, cube orientation, heading, and all cells. Eventually a full state repeats; deterministic updates then repeat its future.', 'labelled-cube-walk')
	] },
	{ year: 2010, track: 3, parts: [
		code(23, 'Find shortest paths on jug volume tuples. Generate complete pours, fills, and empties and deduplicate states.', 'sealed-jugs'),
		written('b', 2, 'Trace named jugs and distinguish a whole pour from an arbitrary transfer.',
			'Starting with empty 4-unit and 9-unit jugs, reach volumes (4,1) in four moves.',
			'Fill the larger jug, pour it into the smaller one, empty the smaller one, and pour from the larger into the smaller again. The states are (0,9), (4,5), (0,5), (4,1).', 'sealed-jugs'),
		written('c', 5, 'Classify equivalent jug sets by their reachable amounts, with a divisibility argument.',
			'Which positive quantities can be measured in an individual jug using capacities (4,10)? Do capacities (6,10) have the same reachable amounts?',
			'Both reach exactly 2, 4, 6, 8, 10. All operations preserve even volumes, and for both pairs repeated fill and pour reaches every positive multiple of their gcd up to 10.', 'sealed-jugs'),
		written('d', 5, 'Use the final move to prove a target state cannot be reached.',
			'Why is it impossible to finish with one unit in every jug when all capacities are at least two and every jug starts empty?',
			'The last move that changes anything necessarily leaves some jug empty or full. Neither result is one unit. The all-empty starting state is also different from the target.', 'sealed-jugs')
	] }
];
