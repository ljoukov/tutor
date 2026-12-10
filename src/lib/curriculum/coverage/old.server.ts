import type { ExamPart, ExamPartCoverage, ExamQuestionCoverage } from '../coverage-types';

function code(marks: number, skill: string, practice: string | string[], drillIds: string[] = []): ExamPartCoverage {
	return { part: 'a', kind: 'code', marks, skill, practiceIds: typeof practice === 'string' ? [practice] : practice, drillIds };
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
			'Pick three distinct integers from 1 through 6. Any one of the integers, any pair or all three may be added to form a subset sum.\n\nGive a choice for which none of those sums is 7, and explain why it works.',
			'2, 4, 6 works. Every subset sum is even, and the three numbers are distinct.', 'tagged-chip-score'),
		written('c', 4, 'Count sorted multisets with a sum and a cap on each value.',
			'Choose three integers from 1 through 4 whose sum is 8. You may use a value twice, but you may not use the same value three times. Different orders of the same three values count as a single choice.\n\nHow many choices are there? List them in nondecreasing order within each triple.',
			'Three. The sorted triples are (1,3,4), (2,2,4), and (2,3,3). Enumerate their smallest element first.', 'tagged-chip-score')
	] },
	{ year: 2007, track: 2, parts: [
		code(24, 'Enumerate legal ring and centre moves. Apply tactical priority, then positional tie-breaking. Store the full state and turn for repetition.', 'ring-exchange'),
		written('b', 3, 'List all legal next boards before applying the move chooser.',
			'A board has a centre and six ring positions. The first character in a board string is the centre, the next six run clockwise around the ring, and `.` marks the vacancy. The first and last ring positions are neighbours.\n\nOn A’s turn, A can fill a vacant ring position with their centre token or with an A from either neighbouring ring position.\n\nA is to move from `A.AABBB`. Write every board string A can reach in one move.',
			'The centre A can fill ring position 1 to give .AAABBB. The A at ring position 2 can slide to ring position 1 to give AA.ABBB.', 'ring-exchange'),
		written('c', 3, 'Rule out a shared dead position by considering where its vacancy is.',
			'A board has a centre and six ring positions. It contains three A tokens, three B tokens and one vacancy. A player can move only their own token into the vacancy.\n\n- A centre token can move to any vacant ring position.\n- A ring token can slide into a neighbouring ring vacancy.\n- A ring token can move into a vacant centre if one of its two neighbours on the ring belongs to the other player.\n\nCan there be a board on which neither player has a legal move? Consider the two possible locations of the vacancy.',
			'No. With a vacant centre, the ring contains an A–B boundary, so each colour has a candidate. With a vacant ring position, the player with the centre token can move.', 'ring-exchange'),
		written('d', 5, 'Deduplicate equivalent layouts under rotations and reflection with the centre kept fixed.',
			'Six positions around a ring read `ABABAB` clockwise. A rotation changes the starting position without changing the direction. A reflection reverses the direction.\n\nHow many distinct strings can you read by changing the starting position and direction? List them.',
			'Two: ABABAB and BABABA. A one-position rotation exchanges them, and neither further rotations nor reflection introduces another string.', 'ring-exchange')
	] },
	{ year: 2007, track: 3, parts: [
		code(25, 'Use expansion lengths and per-symbol counts to skip complete blocks within an exponentially long prefix.', 'rewritten-prefix-counts', ['lc:779']),
		written('b', 2, 'Propagate total block lengths through several rewrite steps.',
			'In each round, replace every letter in the current string at the same time, then join the replacements in the original order. Newly produced letters first change in the next round.\n\n- `P` becomes `QR`.\n- `Q` becomes `P`.\n- `R` becomes `RS`.\n- `S` becomes `SR`.\n\nFind the string length after six rounds starting from `R`, and after four rounds starting from `Q`.',
			'64 and 6. R and S always double in length. Q gives P, QR, PRS, then QRRSSR, of lengths 1, 2, 3, and 6.', 'rewritten-prefix-counts'),
		written('c', 5, 'Prove a forbidden run by inspecting complete replacement chunks and their boundaries.',
			'Begin with any string over `R` and `S`. In one round, replace each `R` with `RS` and each `S` with `SR` simultaneously, joining the replacements in order.\n\nProve that the resulting string never contains three consecutive `R`s.',
			'Every two-letter output block contains exactly one R. Three adjacent positions include both positions of some complete block, so they cannot all be R.', 'rewritten-prefix-counts'),
		written('d', 3, 'Construct two different preimages for a growing rewrite, then argue a lower bound on the alphabet.',
			'In a rewrite system, each symbol has exactly one rule and each replacement has at least two symbols. A round replaces all input symbols at once, keeping their order.\n\nGive a two-symbol system in which two different input strings produce the same output after one round. Then explain why this cannot happen in a one-symbol system.',
			'R → RR and S → RR send the distinct strings R and S to RR. With one symbol and one deterministic rule of output length k ≥ 2, output length k times the input length determines the input length. A one-symbol alphabet has just one string of each length.', 'rewritten-prefix-counts')
	] },
	{ year: 2008, track: 1, parts: [
		code(25, 'Detect primes with a sieve and count each unordered complementary pair once, including a valid equal pair.', ['prime-gap-pairs', 'bank-prime-window-count'], ['lc:2761', 'lc:204']),
		written('b', 3, 'List every prime complement in sorted order, keeping an equal pair once.',
			'List every pair of primes that add to 26. The two primes may be equal, and swapping their order does not create a new pair.',
			'3 + 23, 7 + 19, and 13 + 13. Check candidate smaller primes through 13 inclusive.', 'prime-gap-pairs'),
		written('c', 2, 'Reduce an odd prime-sum question to a single primality test.',
			'Consider the odd integers from 7 through 21. Which cannot be written as the sum of two primes? Explain how you ruled them out.',
			'11 and 17. One summand must be the sole even prime, 2, and both 11 − 2 and 17 − 2 are composite.', 'prime-gap-pairs')
	] },
	{ year: 2008, track: 2, parts: [
		code(25, 'Track two rotor offsets with carry. Invert a bijection after reflection and test the first carry and a large starting count.', 'rotor-roundtrip'),
		written('b', 2, 'Trace stepping and probes in the correct order across a carry.',
			'Two dials each have offsets 0 through 4. They start at `(4, 1)`, with the first dial shown first.\n\n- Process each character using the current offsets.\n- Afterwards, increase the first offset by 1, returning to 0 after 4.\n- Each time the first offset returns to 0, also advance the second dial by one position, wrapping in the same way.\n\nGive the pair of offsets used for each of the next three characters.',
			'(4,1), (0,2), and (1,2). The carry happens after the first character.', 'rotor-roundtrip'),
		written('c', 4, 'Count bijective wirings that preserve a pairing before extending the test to every phase.',
			'A wiring maps `A`, `B`, `C` and `D` one-to-one onto the same four letters. The two images of `A` and `B` must form either `{A, B}` or `{C, D}`. The images of `C` and `D` then form the other pair. For example, the wiring that swaps `A` with `C` and `B` with `D` is valid.\n\nHow many valid wirings are there?',
			'Eight. Choose whether the two pairs exchange places, then choose one of two orientations independently within each pair.', 'rotor-roundtrip'),
		written('d', 4, 'Use inverse mappings to prove the fixed-wiring transformation is its own inverse.',
			'A machine transforms a letter in three stages.\n\n1. Apply a one-to-one wiring $P$.\n2. Swap the resulting letter for its partner using a fixed pairing $R$. Each pair consists of two different letters and is swapped in both directions.\n3. Trace the same wiring $P$ backwards.\n\nThe machine stays in the same setting. Can it transform `A` into `B` and `B` into `C` if all three letters are different? Justify your answer.',
			'No. Applying the transform twice cancels P with P⁻¹ and applies R twice. It must send B back to A.', 'rotor-roundtrip')
	] },
	{ year: 2008, track: 3, parts: [
		code(24, 'Run BFS over permutations with legal shelf moves. Include the sorted state and positions that require a long shortest path.', 'shelf-cycle-distance', ['lc:773']),
		written('b', 3, 'Exactly k moves and shortest paths',
			'Four tokens start in the order `ABCD`. On every move, swap either positions 1 and 2 or positions 3 and 4. You may use the same swap twice.\n\nList every order reachable in exactly two moves. For each order you list, give the fewest moves needed to reach it from `ABCD`.',
			'ABCD takes zero moves, and BADC takes two. Applying the same swap twice returns to ABCD, and applying both swaps in either order gives BADC.', 'shelf-cycle-distance'),
		written('c', 4, 'The maximum shortest path',
			'Four distinct tokens `A`, `B`, `C` and `D` can start in any order. One move swaps two neighbouring tokens. For a given starting order, the distance is the fewest moves needed to reach `ABCD`.\n\nFind the largest possible distance. Give a starting order with that distance and show why a larger distance is impossible.',
			'Six, from DCBA. Every pair starts inverted, and an adjacent swap changes the inversion count by exactly one. Swapping any inverted adjacent pair can finish in six steps.', 'shelf-cycle-distance'),
		written('d', 4, 'Shortest paths after relabelling',
			'Four tokens are labelled `A`, `B`, `C` and `D`. Each permitted move rearranges positions in a fixed way, regardless of which token is in each position.\n\nYou have a method for finding a shortest route from any starting order to `ABCD`. Explain how to use it to find a shortest route between any two given orders.',
			'Relabel the first token of the target A, the second B, and so on, and apply the same renaming to the start. Every position-based path survives the renaming with the same length in both directions.', 'shelf-cycle-distance')
	] },
	{ year: 2009, track: 1, parts: [
		code(24, 'Match a subsequence in order without requiring it to be contiguous, and distinguish repeated index choices.', 'pattern-in-trail', ['lc:115']),
		written('b', 2, 'Count index selections for a subsequence rather than different output strings.',
			'Keep three letters from `BANANA`, reading them from left to right. The letters may have gaps between them. Two choices count separately if they use different positions.\n\nHow many choices spell `ANA`?',
			'Four. The N at position 3 can be followed by either later A; the N at position 5 can be preceded by either earlier A.', 'pattern-in-trail'),
		written('c', 4, 'Find a shortest common supersequence and prove that no shorter candidate works.',
			'A subsequence is formed by deleting letters from a string while keeping the remaining letters in order. Different subsequences may use the same position.\n\nFind the minimum length of a string that contains `AB`, `BC` and `CA` as subsequences. Give a string of that length and explain why no shorter one works.',
			'Four. ABCA works. A string of length three must use each letter once and would require A before B before C before A.', 'pattern-in-trail')
	] },
	{ year: 2009, track: 2, parts: [
		code(24, 'Find orthogonal connected components, mark simultaneous removals, apply gravity, and retain each dispenser position independently.', 'one-click-fall', ['lc:200']),
		written('b', 3, 'Construct disjoint scoring components and check that no accidental connections change their sizes.',
			'Fill a 3 × 3 grid using `A`, `B` and `C`. A group is all cells of the same letter connected by a chain of shared edges. Diagonal contact does not connect cells. A group can be removed if it contains at least two cells.\n\nGive a grid with exactly two removable groups whose sizes multiply to 4. Write the grid as three rows of three letters.',
			'AAB / BCB / ABC works. The two As at the top-left and the two Bs down the right side are the only groups of at least two.', 'one-click-fall'),
		written('c', 4, 'Optimize the product of component sizes subject to a fixed cell budget.',
			'Split ten pieces into groups. Each piece belongs to exactly one group, every group has at least two pieces, and the score is the product of the group sizes. A single group of ten is allowed and scores 10.\n\nWhat is the highest score? Give a grouping that reaches it and explain why a greater score is impossible.',
			'36, attained by 3 + 3 + 4 or 3 + 3 + 2 + 2. Splitting a group of size at least five into 2 and its remainder increases its product. Checking the resulting sizes 2, 3, and 4 gives 36.', 'one-click-fall'),
		written('d', 4, 'Reduce region compatibility to a graph-colouring condition and find an obstruction.',
			'A map has four regions. Every pair of regions shares a boundary. Each region must receive a single colour, and two regions sharing a boundary must have different colours.\n\nExplain why three colours cannot suffice.',
			'Each pair of regions is adjacent, so each region needs a colour different from all three others. This clique needs four colours.', 'one-click-fall')
	] },
	{ year: 2009, track: 3, parts: [
		code(23, 'Count constrained compositions by remaining sum. Use block sizes to navigate lexicographic order without listing all candidates.', 'rank-composition'),
		written('b', 2, 'Size a universal supply by taking each individual denomination’s maximum possible usage.',
			'You have a stock of blocks with fixed labels `1`, `2` or `5`. An arrangement is a row of blocks whose labels sum to 14. You need to be able to make any such row, one arrangement at a time. Return all its blocks to the stock before making the next arrangement.\n\nWhat is the smallest total number of blocks you need in stock? Explain how many of each label are required.',
			'23. The independent maxima are fourteen 1s, seven 2s, and two 5s; each maximum can occur in some arrangement summing to 14.', 'rank-composition'),
		written('c', 5, 'Compare numeric order with dictionary order by separating length from leading digits.',
			'Form strings using the digits `1`, `2`, `3` and `4`, with repetition allowed. Only strings whose digits sum to the target qualify.\n\n- Dictionary order compares the first differing digit. A proper prefix comes before the longer string.\n- Numerical order treats the entire string as a decimal integer.\n\nFor a target of 7, give the last string in dictionary order and the first number in numerical order. Explain why the two answers are reversals of each other for any positive integer target.',
			'43 and 34. Dictionary-last greedily takes 4 until the remaining total is at most 4. The numerically smallest string uses the minimum length, then starts with the smallest first digit that lets the remaining places supply the total. The remaining places are all 4, so it reverses the dictionary-last string.', 'rank-composition'),
		written('d', 5, 'Count palindromic compositions by their mirrored half and optional centre.',
			'An ordered list of parts from `1`, `2` and `3` is a composition of 8 if the parts sum to 8. Parts may repeat. A composition is palindromic if its list reads the same forwards and backwards. For example, `[3, 2, 3]` qualifies.\n\nHow many palindromic compositions of 8 are there?',
			'11. There are seven compositions of 4 for an even-length palindrome. For odd length the centre has to be 2, leaving four compositions of 3 for a mirrored half.', 'rank-composition')
	] },
	{ year: 2010, track: 1, parts: [
		code(25, 'Compare digit multiplicities after multiplication. Check changed length and repeated digit cases.', 'base-multiplier-catalogue'),
		written('b', 2, 'Search inverse multipliers using divisibility and compare digit bags before accepting a candidate.',
			'A positive decimal integer uses the same digits as `251748`, each appearing the same number of times. Multiplying the integer by one of the digits 2 through 9 produces `251748`.\n\nFind the original integer and its multiplier.',
			'125874, via multiplication by 2. Check each possible divisor and reject any quotient whose digit multiset differs.', 'base-multiplier-catalogue'),
		written('c', 3, 'Count with unique-digit masks and justify when a mask replaces a multiset.',
			'The digit set of a decimal integer records which digits appear but does not record how often each appears.\n\nGive two different three-digit numbers with equal digit sets and different digit counts. What restriction on repeated digits would make equal sets sufficient to guarantee equal digit counts?',
			'112 and 122 both have the set {1,2}. If each candidate has no repeated digits, a digit occurs either zero or one time, so set equality suffices.', 'base-multiplier-catalogue')
	] },
	{ year: 2010, track: 2, parts: [
		code(24, 'Update the current cell, choose the heading, roll the cube with fixed axes, and wrap the board in the correct order.', 'labelled-cube-walk'),
		written('b', 2, 'Work backwards from a required turn to recover compatible cell values.',
			'Each square has an integer value from 0 to 3. To choose the cube’s next heading, add the current square’s value to the label on the top face and take the remainder modulo 4. Turn the current heading clockwise by that many quarter-turns. The clockwise directions are `N`, `E`, `S`, `W`.\n\nFind the square value needed in each of these separate situations.\n\n- The heading is `N`, the top label is 6, and the new heading must be `E`.\n- The heading is `E`, the top label is 3, and the heading must stay `E`.',
			'3 and 1 respectively. The first requires (value + 6) mod 4 = 1 and the second requires (value + 3) mod 4 = 0.', 'labelled-cube-walk'),
		written('c', 4, 'Enumerate closed walks while preserving orientation and distinguish position from full state.',
			'A cube has six differently labelled faces. Roll it one square in each of the directions north, east, south and west, in any order. On each roll, the face pointing in the direction of travel becomes the bottom. All 24 orders return the cube to its starting square.\n\nHow many of those orders finish with a different face on top?',
			'Eight. These go around the loop without any opposite consecutive pair, such as N,E,S,W. Each of the other 16 includes a cancelling pair and then its remaining pair also cancels.', 'labelled-cube-walk'),
		written('d', 5, 'Bound the state space of a cube walk.',
			'A cube with six differently labelled faces moves on a 2 × 2 grid. At any moment it stands on one cell, has one of four compass headings, and rests flat on one of its faces. Each grid cell holds an integer from 0 to 3.\n\nA complete state records the cube’s cell, heading and orientation, plus all four cell values. The next state is determined by the current one. Count the possibilities for each part of a state and multiply them to bound the total. Explain why the walk must eventually repeat.',
			'4 × 24 × 4 × 4⁴ = 98,304 covers position, cube orientation, heading, and all cells. Eventually a full state repeats; deterministic updates then repeat its future.', 'labelled-cube-walk')
	] },
	{ year: 2010, track: 3, parts: [
		code(23, 'Find shortest paths on jug volume tuples. Generate complete pours, fills, and empties and deduplicate states.', 'sealed-jugs'),
		written('b', 2, 'Trace named jugs and distinguish a whole pour from an arbitrary transfer.',
			'A 4-unit jug and a 9-unit jug start empty. One move can fill a jug to capacity, empty one, or pour from one jug into the other until the source is empty or the destination is full.\n\nShow four moves that leave 4 units in the smaller jug and 1 unit in the larger one. Give the two amounts after each move, smaller jug first.',
			'Fill the larger jug, pour it into the smaller one, empty the smaller one, and pour from the larger into the smaller again. The states are (0,9), (4,5), (0,5), (4,1).', 'sealed-jugs'),
		written('c', 5, 'Classify equivalent jug sets by their reachable amounts, with a divisibility argument.',
			'Two jugs start empty. One move can fill a jug to capacity, empty one, or pour from one jug into the other until the source is empty or the destination is full. A positive amount is measurable if some sequence of moves puts exactly that much in either individual jug.\n\nFind all measurable positive amounts for capacities 4 and 10. Do capacities 6 and 10 measure the same amounts? Justify both answers.',
			'Both reach exactly 2, 4, 6, 8 and 10. No jug holds more than 10, and every move preserves even amounts. Legal state sequences with the smaller jug first are (0,0) → (0,10) → (4,6) → (0,6) → (4,2) → (0,2) → (2,0) → (2,10) → (4,8) for capacities 4 and 10, and (0,0) → (0,10) → (6,4) → (0,4) → (4,0) → (4,10) → (6,8) → (0,8) → (6,2) for capacities 6 and 10.', 'sealed-jugs'),
		written('d', 5, 'Use the final move to prove a target state cannot be reached.',
			'Every jug starts empty and has capacity at least 2 units. One move can fill a jug to capacity, empty one, or pour from one jug into another until the source is empty or the destination is full.\n\nExplain why no sequence of moves can leave exactly 1 unit in every jug.',
			'The last move that changes anything necessarily leaves some jug empty or full. Neither result is one unit. The all-empty starting state is also different from the target.', 'sealed-jugs')
	] }
];
