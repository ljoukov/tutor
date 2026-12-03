import type { ExamPart, ExamPartCoverage, ExamQuestionCoverage } from '../coverage-types';

function code(marks: number, skill: string, practiceId: string): ExamPartCoverage {
	return { part: 'a', kind: 'code', marks, skill, practiceIds: [practiceId] };
}

function written(part: Exclude<ExamPart, 'a'>, marks: number, skill: string, prompt: string, answer: string): ExamPartCoverage {
	return { part, kind: 'written', marks, skill, practiceIds: [], writtenPractice: { prompt, answer } };
}

export const coverage2016To2021: ExamQuestionCoverage[] = [
	{ year: 2016, track: 1, parts: [
		code(23, 'Maintain two rational bounds and take their mediant using integer arithmetic.', 'fraction-walk'),
		written('b', 2, 'Add fractions exactly, then encode the result as a path.',
			'Starting at 1/1 between 0/1 and 1/0, a left choice keeps the lower bound and replaces the upper bound with the current fraction. A right choice does the reverse. What path represents 1/2 + 2/3?',
			'The sum is 7/6. Take R to 2/1, followed by five L choices, which visit 3/2, 4/3, 5/4, 6/5 and 7/6.'),
		written('c', 3, 'Recognise a repeated choice and count its run without simulating it.',
			'From the same 1/1 start between 0/1 and 1/0, how many successive left choices reach 1/37?',
			'36. Each left choice keeps the lower bound 0/1, so the numerator stays 1 and the denominator rises by exactly 1.'),
		written('d', 3, 'Prove an invariant for every reachable fraction.',
			'Can repeated mediants starting from bounds 0/1 and 1/0 and current fraction 1/1 ever produce 0? Give a short proof.',
			'No. The two bounds start with nonnegative numerators and denominators and never both have numerator 0. A new interior fraction has positive numerator and denominator. Replacing one bound with that interior fraction maintains the invariant.')
	] },
	{ year: 2016, track: 2, parts: [
		code(24, 'Process grid overloads in a queue and account for flow at a boundary.', 'relief-cascade'),
		written('b', 2, 'Find the least input that forces flow across a boundary.',
			'A row starts empty. A position holding three chips simultaneously sends one chip to its left, one to its right, and one out of the row. What is the least number of drops at position 0 that can send a chip to position 1?',
			'Three. Until a position has three chips, no movement is possible; with three drops at 0 it sends one to position 1.'),
		written('c', 4, 'Recover possible circular input sequences from aggregate counts.',
			'There are five indexed slots on a circle. The first drop is at slot 0, then two forward jumps in 0…4 place two more drops. Each of slots 0, 1 and 3 received one drop. What jump sequences fit?',
			'There are two orders for the last two occupied slots. Visiting 1 then 3 gives jumps (1,2). Visiting 3 then 1 gives (3,3) because 1−3 is 3 modulo 5.'),
		written('d', 4, 'Disprove reversibility with two distinct stable predecessors.',
			'On an infinite row, two chips in a cell send one to each neighbor. Add one chip at 0. Give two distinct stable starting arrangements with the same stable result.',
			'Begin with chips at 0 and 1, or at −1 and 2. In the first case, adding at 0 topples 0 and then 1. In the second no cell topples. Both end with chips at −1, 0 and 2.')
	] },
	{ year: 2016, track: 3, parts: [
		code(27, 'Generate neighbors arithmetically and use breadth-first search on implicit edges.', 'jump-corridor'),
		written('b', 2, 'Count all simple paths in a small implicit graph.',
			'Vertices are 2, 3, 5 and 7. An edge connects two vertices whose difference is 1, 2 or 4. How many simple paths go from 2 to 7? List them.',
			'Two: 2–3–7 and 2–3–5–7. The only neighbor of 2 is 3, so each path starts with that edge.'),
		written('c', 3, 'Count undirected edges once by considering only positive offsets.',
			'Use the same differences 1, 2 and 4 for vertices 2, 3, 5, 7 and 11. How many distinct edges are there?',
			'Five: 2–3, 3–5, 3–7, 5–7 and 7–11. Only check the larger endpoint when counting.'),
		written('d', 3, 'Prove that a chord gives a shorter path.',
			'Two different simple paths from s to t visit the same set of vertices. Why can neither path be shortest?',
			'If all edges of the second path joined consecutive vertices on the first, the only simple s-to-t route would be the first path itself. So the second uses a chord of the first, and that edge replaces at least two steps. Both paths have equal length because they visit the same set.')
	] },
	{ year: 2017, track: 1, parts: [
		code(23, 'Apply an adjacent-pair rule to the previous row without overwriting inputs.', 'adjacent-colours'),
		written('b', 3, 'Enumerate all legal preimages without double-counting.',
			'A merge keeps an equal pair from A, B, C or returns the missing letter for an unequal pair. Which ordered pairs merge to B?',
			'BB, AC and CA. The only equal case is BB. The two other letters can appear in either order.'),
		written('c', 4, 'Show that fixing any one entry fixes a whole predecessor row.',
			'Under the same merge rule, a row of length three reduces to CB. Its first entry is A. Reconstruct the row and explain uniqueness.',
			'ABB. A must pair with B to produce C. That B must pair with B to produce B. In each pair, knowing either input and the result determines the other input.'),
		written('d', 3, 'Relate an endpoint-only reduction to binomial coefficients modulo three.',
			'Code colors as 0, 1, 2 and merge a pair to the negative of its sum modulo 3. Why does reducing a row of length 10 depend only on its endpoints?',
			'There are nine reductions. The weights are coefficients of −(1+x)^9 modulo 3. Since (1+x)^3 ≡ 1+x³, cubing gives (1+x)^9 ≡ 1+x⁹. All interior weights therefore vanish.')
	] },
	{ year: 2017, track: 2, parts: [
		code(24, 'Represent undirected grid edges, apply move order and retain the turn on a claim.', 'fence-relay'),
		written('b', 2, 'Trace a legal move that closes two regions simultaneously.',
			'Two unit squares share an edge. Every outer edge is drawn and the shared edge is missing. What happens to the score and turn when that shared edge is drawn?',
			'The current player completes both squares, scores two points, and keeps the turn.'),
		written('c', 3, 'Count initial positions and wraparound choices that give a specific first action.',
			'A player starts at some position 0…4 on a five-slot circle. Their modifier is one of 1, 2, 3. They move by their modifier modulo five. How many (start, modifier) pairs arrive at 0?',
			'Three, namely (4,1), (3,2) and (2,3). Each modifier determines a unique starting position.'),
		written('d', 5, 'Use the final board to prove a geometric condition on the last move.',
			'In a full rectangular dots-and-boxes board, the last edge completed exactly one square. What can be inferred about that edge?',
			'It belongs to the outer boundary. Every other edge has already been drawn, so an interior edge would complete both adjacent squares and a boundary edge would complete exactly one.')
	] },
	{ year: 2017, track: 3, parts: [
		code(25, 'Count each multiset once, then convolve counts across ordered groups.', 'equal-weight-kits'),
		written('b', 2, 'Count ordered choices constrained by total weight and total items.',
			'Two ordered kits each weigh four units. Items weigh 1, 2 or 3 and equal-weight items are identical. How many pairs of kits use exactly six items overall?',
			'Five. A kit can use four items in one way, three in one way or two in two ways. Count sizes (4,2), (3,3) and (2,4), giving 2+1+2.'),
		written('c', 6, 'Rank a multiset by counting the groups under larger prefixes.',
			'Rank multisets of three items of weights 1, 2 or 3 by descending count of weight 3, then descending count of weight 2. What is the one-based rank of weights {1,2,3}?',
			'Fifth. Earlier are {3,3,3}, {2,3,3}, {1,3,3} and {2,2,3}; these exhaust the larger count prefixes.')
	] },
	{ year: 2018, track: 1, parts: [
		code(26, 'Simulate rounded interest, a minimum payment and a capped final payment.', 'repayment-rounding'),
		written('b', 2, 'Track the number of exact rounded update cycles.',
			'A balance starts at 9 units. Add 12% interest rounded up to the next whole unit, then pay the greater of 4 units and 25% of the new balance rounded up. The final payment is capped by the balance. How many payments clear it?',
			'Four. The balances after payment are 7, 4, 1 and 0. The last payment is two units, including one unit of interest.'),
		written('c', 3, 'Identify a payoff boundary and explain a monotone optimisation.',
			'A balance starts at 50 units. Each round add 10% interest rounded up to a whole unit and then pay a fixed positive integer k, capped by the balance. Which k maximises total repayment among values that eventually clear the balance?',
			'6. At 5 the balance never falls below 50; smaller payments also fail. At 6 the balance drops each round. A larger payment keeps the equal or lower balance after every round and cannot accrue greater total interest.')
	] },
	{ year: 2018, track: 2, parts: [
		code(24, 'Separate circular removal from an offset that changes for each encoded item.', 'rotating-alphabet'),
		written('b', 3, 'Reduce huge jump sizes modulo the shrinking list length.',
			'Starting with A at index 0 on a circle of ABCDEF, count 1,000,000,000 slots inclusive, remove that letter, and repeat from its successor. Give the removal order.',
			'DCBEAF. Use the offset (k−1) modulo the current circle length, and keep the removed index as the next start after shifting the list.'),
		written('c', 4, 'Reason about when a rotating lookup can remain a permutation.',
			'An arbitrary six-letter dial B is a permutation. For plaintext positions i=0,…,5, a rotating lookup chooses B[(i+i) mod 6]. Can all six output letters be distinct?',
			'No. The indexing expression visits only indices 0, 2 and 4. Changing the dial contents cannot remove those repeated indices.'),
		written('d', 4, 'Find a maximum permutation order from cycle lengths.',
			'What is the largest possible number of applications needed for a permutation on eight letters to return every letter to its starting position?',
			'15. A permutation returns after the least common multiple of its cycle lengths. A 5-cycle with a 3-cycle gives 15. If the largest cycle has length 8, 7, 6, 4 or at most 3, the remaining length bounds the lcm by 8, 7, 6, 12 or 6 respectively.')
	] },
	{ year: 2018, track: 3, parts: [
		code(24, 'Explore a legal-swap component and distinguish eccentricity from its size.', 'bracket-swaps'),
		written('b', 4, 'Distinguish distance from a chosen state from component diameter.',
			'An undirected state graph has one hub connected to four leaves. What is the farthest distance from the hub? What is the diameter?',
			'The farthest distance from the hub is 1. Between distinct leaves a shortest path goes through the hub and has length 2, which is the diameter.'),
		written('c', 6, 'Count equivalence classes with one invariant and a reachability argument.',
			'Consider the six permutations of three symbols. The only legal move swaps positions 1 and 2. What is the largest set that contains no two reachable permutations?',
			'Three. The symbol in position 3 never changes. For each of its three values, the other two positions can be placed in either order and those arrangements are joined by a legal swap.')
	] },
	{ year: 2019, track: 1, parts: [
		code(25, 'Mirror a decimal prefix and propagate carry without losing an extra digit.', 'next-mirror'),
		written('b', 2, 'Bound the next-palindrome gap including digit-width changes.',
			'Among positive palindromes of at most four digits, what is the largest difference to the next larger palindrome?',
			'110, for instance 1001 to 1111. Incrementing the two-digit prefix by one raises both middle digits in the palindrome, increasing its value by 110 unless the prefix increment carries, when the gap is smaller. The shorter widths and the 9999-to-10001 boundary also have smaller gaps.'),
		written('c', 4, 'Enumerate achievable pair sums and take their complement.',
			'Which integers from 1 to 25 inclusive cannot be written as the sum of two positive decimal palindromes?',
			'1 and 21. One-digit palindromes cover every number from 2 through 18, adding 11 to 8 or 9 gives 19 and 20, 11+11 gives 22, and 22 plus 1, 2 or 3 gives 23 through 25. There is no possible pair for 21.')
	] },
	{ year: 2019, track: 2, parts: [
		code(24, 'Track position, direction and trail expiration independently.', 'chalk-walk'),
		written('b', 2, 'Trace direction commands through a partial simulated route.',
			'At (0,0) facing north, make one move after each instruction F, R, F, L. A turn is 90 degrees and there are no obstacles. Give the four new positions.',
			'(0,1), (1,1), (2,1), (2,2). F does not change direction. R changes north to east; L changes east back to north.'),
		written('c', 3, 'Recognise the side-length pattern of an outward spiral.',
			'A square spiral uses straight segments of lengths 1, 1, 2, 2, 3, 3, … with a right-angle turn between them. After how many unit steps are the first six segments complete?',
			'12. Each length from 1 through 3 occurs twice, so the sum is 2(1+2+3).'),
		written('d', 5, 'Resolve an expiry boundary in the order of updates.',
			'A mark is erased at the end of move 4. Destinations are checked for marks before moving. If the walker is adjacent to this mark on move 4, what is the first move on which they may enter it?',
			'Move 5. During the destination check on move 4 the mark still exists. It disappears only after that move is complete.')
	] },
	{ year: 2019, track: 3, parts: [
		code(24, 'Count permutation extensions subject to a forbidden increasing triple.', 'no-rising-triple'),
		written('b', 2, 'Enumerate short permutations against a forbidden subsequence.',
			'Which permutations of 1, 2, 3 have no increasing subsequence of length three?',
			'132, 213, 231, 312 and 321. Only 123 itself contains all three values in increasing order.'),
		written('c', 4, 'Prove a composition constraint for two ordered ranges.',
			'Join a permutation of 1,2,3 with a permutation of 4,5,6. Both blocks are nonempty. Prove that the whole sequence avoids increasing triples exactly when both blocks are decreasing.',
			'An increasing pair in the first block extends with any second-block value. A pair in the second block likewise extends with any first-block value. Conversely, if each block is decreasing, three increasing values cannot be taken from just two blocks.'),
		written('d', 5, 'Unrank by subtracting counts under candidate prefixes.',
			'List the valid three-digit permutations of 1,2,3 without an increasing triple in lexicographic order by prefix groups. Which valid permutation has one-based rank 4?',
			'Prefix 1 has 132; prefix 2 has 213 and 231; prefix 3 has 312 and 321. The first three are skipped before prefix 3, so rank 4 is 312.')
	] },
	{ year: 2020, track: 1, parts: [
		code(25, 'Partition a string into maximal runs and repeatedly rewrite their count encoding.', 'roman-run-counts'),
		written('b', 2, 'Recognise canonical numeral syntax rather than just valid characters.',
			'Which of II, IV, IIV and VX are canonical Roman representations? Explain your decision.',
			'II and IV. IIV is not one of the permitted subtractive forms, and V cannot subtract from X.'),
		written('c', 4, 'Find and justify a collision before counting distinct output strings.',
			'A run is written as its Roman-numeral count followed by the symbol. Show why applying this encoding to distinct canonical Roman numerals does not always produce distinct strings.',
			'IX encodes to II followed by IX, or IIIX. XXX is one run of three X symbols and also encodes to IIIX. A distinct-output count needs a set.')
	] },
	{ year: 2020, track: 2, parts: [
		code(24, 'Decode a compact tree description and keep independent room states during a walk.', 'tree-rotors'),
		written('b', 2, 'Encode a tree by removing the smallest remaining leaf.',
			'Encode a tree on A, B, C, D and E as a Prüfer sequence when C is the center and every other vertex is a leaf.',
			'CCC. Removing the smallest available leaf emits its neighbor C, and you stop after three removals when two vertices remain.'),
		written('c', 4, 'Recover visit parity from independently maintained edge parities.',
			'You are currently in a room. You count the initial room as visited on starting and count every later arrival. You remember whether each outgoing edge has been used an odd number of times. How can you recover the parity of visits to the current room?',
			'The XOR of its outgoing edge-use parities gives the parity of departures. Its visits are exactly one more than its departures because you are still there, so invert that parity.'),
		written('d', 4, 'Constrain a coded tree by checking which leaves may be removed first.',
			'A tree has edges A–C, B–D, C–D and D–E. What sequence does smallest-leaf removal emit? Explain why D cannot be removed at the start.',
			'CDD. Remove A adjacent to C, then B adjacent to D, then C adjacent to D. At the start D has degree three and therefore is not a leaf.')
	] },
	{ year: 2020, track: 3, parts: [
		code(27, 'Count suffixes from the remaining length and current run, then unrank choices.', 'limited-run-rank'),
		written('b', 3, 'Compute a lexicographic rank by using completion counts.',
			'Order the length-three words over A, B, C in which consecutive letters differ. What is the one-based rank of BAC?',
			'Sixth. The words beginning with A contribute 2×2=4. The only earlier word with prefix BA is BAB.'),
		written('c', 5, 'Relate equal forward and reverse rank to the parity of a language size.',
			'Consider all nonempty words over A and B whose length is at most 10 and whose longest run of equal letters is at most 3. Can a valid word have the same position in ascending and descending lexicographic order?',
			'No. Swapping every A and B preserves run lengths and pairs all words without fixed points, so there is an even number of words. A word with the same rank in both orders would have to be the unique middle entry of an odd-sized list.')
	] },
	{ year: 2021, track: 1, parts: [
		code(24, 'Test dominance across a split and recurse on the two reversed pieces.', 'mirror-split-count'),
		written('b', 3, 'Enumerate the valid small recursive permutations.',
			'A one-letter sequence is valid. A longer sequence is valid if it can be split so that all left letters exceed all right letters and both reversed blocks are valid. Which permutations of ABC are valid?',
			'BCA and CAB. BCA splits into BC and A, and CAB into C and AB. Their reversed length-two pieces are decreasing. The other four permutations fail every eligible split.'),
		written('c', 5, 'Count recursive arrangements conditioned on the first letter.',
			'Apply the same validity rule. How many permutations of ABCD that start with C are valid? Derive the value from permitted first splits.',
			'Two: CBDA and CDAB. C alone cannot dominate D. For a split after two letters, the two largest must be CD and the smaller block must be AB, whose reverse BA is valid. For a split after three letters the right side must be A. Reversing CBD gives valid DBC; reversing CDB gives invalid BDC.'
		)
	] },
	{ year: 2021, track: 2, parts: [
		code(24, 'Represent edge adjacency in a triangular lattice and separate holes from the exterior.', 'triangular-tile-boundary'),
		written('b', 4, 'Trace perimeter traversal with wrapping and update the cursor after a placement.',
			'Boundary IDs in traversal order are 0,1,2,3. Start on 3, move two edges and replace the edge you reach with consecutive new edges 4,5. Give the new cycle, starting at 0.',
			'0,4,5,2,3. From 3 the first traversal wraps to 0 and the second reaches 1. Replace only 1, preserving the cyclic order.'),
		written('c', 3, 'Infer a minimum traversal limit from modular endpoint observations.',
			'A cursor begins at index 0 and advances the same number of edges k on two cycles. It lands at index 2 on a cycle of length 5 and at index 4 on a cycle of length 7. What is the smallest nonnegative k?',
			'32. Check k=2,7,12,17,22,27,32 in order. The last is the first congruent to 4 modulo 7.'),
		written('d', 5, 'Count enclosed regions without confusing boundary edges with holes.',
			'A connected planar tile union has 12 vertices, 21 edges and 9 filled faces. What does Euler characteristic say about the number of holes?',
			'One. Its Euler characteristic is 12−21+9=0. For this connected planar region it equals 1 minus the number of holes. Equivalently, the full planar graph has two unfilled faces, one being the exterior.')
	] },
	{ year: 2021, track: 3, parts: [
		code(24, 'Explore partial permutations as graph states and count shortest operation sequences.', 'belt-sort'),
		written('b', 3, 'Enumerate targets with a prescribed minimum number of operations.',
			'Starting with nothing, you may append the next item from A,B,C, swap the first two items, or rotate the first item to the end. Which complete arrangements can be reached in exactly four operations but no fewer?',
			'BAC and BCA. At least three operations are appends. The one other operation is either a swap after B and before C arrives, or a swap or rotation after all items arrive. Those paths give the two stated arrangements.'),
		written('c', 5, 'Count all shortest operation sequences without counting longer walks.',
			'A start state branches to X and Y in one move. Both lead to Z in one more move, and Z leads to the target in one move. A direct X-to-target path also takes three moves after X. What is the shortest distance and how many shortest paths reach the target?',
			'Three moves and two paths, through X–Z and Y–Z. The extra path from X takes four moves from the start. In BFS, sum path counts only from predecessors exactly one level closer to the start.')
	] }
];
