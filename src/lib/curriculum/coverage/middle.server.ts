import type { ExamPart, ExamPartCoverage, ExamQuestionCoverage } from '../coverage-types';

function code(marks: number, skill: string, practiceId: string): ExamPartCoverage {
	return { part: 'a', kind: 'code', marks, skill, practiceIds: [practiceId] };
}

function written(part: Exclude<ExamPart, 'a'>, marks: number, skill: string, prompt: string, answer: string): ExamPartCoverage {
	return { part, kind: 'written', marks, skill, practiceIds: [], writtenPractice: { prompt, answer } };
}

const fractionWalk = 'Start with lower bound `0/1`, upper bound `1/0` and current fraction `1/1`. Each choice changes one bound.\n\n- `L` replaces the upper bound with the current fraction.\n- `R` replaces the lower bound with the current fraction.\n\nThen form the new current fraction by adding the two bound numerators and adding the two bound denominators.';

const colourMerge = 'The letters are `A`, `B` and `C`. Merging two equal letters gives that letter. Merging two different letters gives the third letter.';

const leafRemoval = 'To encode a tree, remove its alphabetically first leaf (a vertex with exactly one remaining neighbour) and record that neighbour. Repeat until two vertices remain. Read the recorded letters in removal order.';

const recursiveSplit = 'A one-letter sequence is valid. A longer sequence is valid if some split into two nonempty blocks satisfies both rules.\n\n- Every letter in the left block comes later in the alphabet than every letter in the right block.\n- After reversing each block separately, both resulting sequences are valid.';

export const coverage2016To2021: ExamQuestionCoverage[] = [
	{ year: 2016, track: 1, parts: [
		code(23, 'Maintain two rational bounds and take their mediant using integer arithmetic.', 'fraction-walk'),
		written('b', 2, 'Add fractions exactly, then encode the result as a path.',
			`${fractionWalk}\n\nAdd $1/2$ and $2/3$. Give a string of \`L\` and \`R\` choices that reaches their sum, in the order the choices are made.`,
			'The sum is 7/6. Take R to 2/1, followed by five L choices, which visit 3/2, 4/3, 5/4, 6/5 and 7/6.'),
		written('c', 3, 'Recognise a repeated choice and count its run without simulating it.',
			`${fractionWalk}\n\nMake only \`L\` choices. How many reach $1/37$? Explain the pattern in the fractions visited.`,
			'36. Each left choice keeps the lower bound 0/1, so the numerator stays 1 and the denominator rises by exactly 1.'),
		written('d', 3, 'Prove an invariant for every reachable fraction.',
			`${fractionWalk}\n\nIs there any finite sequence of choices that makes the current fraction equal to zero? Prove your answer.`,
			'No. The two bounds start with nonnegative numerators and denominators and never both have numerator 0. A new interior fraction has positive numerator and denominator. Replacing one bound with that interior fraction maintains the invariant.')
	] },
	{ year: 2016, track: 2, parts: [
		code(24, 'Process grid overloads in a queue and account for flow at a boundary.', 'relief-cascade'),
		written('b', 2, 'Find the least input that forces flow across a boundary.',
			'An infinite row has slots numbered by the integers. Start with every slot empty, then drop chips into slot `0`.\n\nWhenever a slot has at least three chips, remove three from that slot. Send one to each neighbouring slot and discard the third. Repeat until every slot has fewer than three chips.\n\nWhat is the fewest chips you can drop into slot `0` for slot `1` to receive a chip? Explain why fewer cannot work.',
			'Three. Until a position has three chips, no movement is possible; with three drops at 0 it sends one to position 1.'),
		written('c', 4, 'Recover possible circular input sequences from aggregate counts.',
			'The slots on a circle are numbered `0` to `4` in the forward direction. Place the first chip at `0`. For each of the next two chips, advance `0` to `4` slots from the previous placement, wrapping back to `0` after `4`, and drop a chip where you land. Chips stay where they are dropped.\n\nThe final occupied slots are `0`, `1` and `3`, with one chip in each. List every ordered pair of forward jump lengths that gives this result.',
			'There are two orders for the last two occupied slots. Visiting 1 then 3 gives jumps (1,2). Visiting 3 then 1 gives (3,3) because 1−3 is 3 modulo 5.'),
		written('d', 4, 'Disprove reversibility with two distinct stable predecessors.',
			'An infinite row has integer-indexed cells. An arrangement is stable if it has finitely many chips and at most one in each cell.\n\nStart with a stable arrangement and add one chip at cell `0`. If a cell now holds two chips, remove both and send one to each immediate neighbour. Continue these moves until the arrangement is stable again.\n\nGive two different starting arrangements that finish identically. List the occupied cells before and after adding the chip for both arrangements.',
			'Begin with chips at 0 and 1, or at −1 and 2. In the first case, adding at 0 topples 0 and then 1. In the second no cell topples. Both end with chips at −1, 0 and 2.')
	] },
	{ year: 2016, track: 3, parts: [
		code(27, 'Generate neighbors arithmetically and use breadth-first search on implicit edges.', 'jump-corridor'),
		written('b', 2, 'Count all simple paths in a small implicit graph.',
			'An undirected graph has vertices labelled `2`, `3`, `5` and `7`. Two vertices are neighbours exactly when the absolute difference of their labels is `1`, `2` or `4`.\n\nA simple path visits each vertex at most once. How many simple paths go from `2` to `7`? List their vertex sequences.',
			'Two: 2–3–7 and 2–3–5–7. The only neighbor of 2 is 3, so each path starts with that edge.'),
		written('c', 3, 'Count undirected edges once by considering only positive offsets.',
			'An undirected graph has vertices labelled `2`, `3`, `5`, `7` and `11`. Put one edge between any pair whose labels differ by `1`, `2` or `4` in absolute value.\n\nHow many edges are there? List their endpoint pairs, counting each edge once.',
			'Five: 2–3, 3–5, 3–7, 5–7 and 7–11. Only check the larger endpoint when counting.'),
		written('d', 3, 'Prove that a chord gives a shorter path.',
			'In a simple undirected graph, two distinct paths from $s$ to $t$ visit exactly the same set of vertices. Neither path revisits a vertex. A path’s length is its number of edges.\n\nProve that there is a path from $s$ to $t$ shorter than both of these paths.',
			'If all edges of the second path joined consecutive vertices on the first, the only simple s-to-t route would be the first path itself. So the second uses a chord of the first, and that edge replaces at least two steps. Both paths have equal length because they visit the same set.')
	] },
	{ year: 2017, track: 1, parts: [
		code(23, 'Apply an adjacent-pair rule to the previous row without overwriting inputs.', 'adjacent-colours'),
		written('b', 3, 'Enumerate all legal preimages without double-counting.',
			`${colourMerge}\n\nList every ordered pair that merges to \`B\`. Count opposite orders separately when the letters are different.`,
			'BB, AC and CA. The only equal case is BB. The two other letters can appear in either order.'),
		written('c', 4, 'Show that fixing any one entry fixes a whole predecessor row.',
			`${colourMerge}\n\nA row of three letters produces a row of two. Merge its first two letters to get the first result and its last two letters to get the second. Both merges use the original row.\n\nThe original row starts with \`A\` and its result is \`CB\`. Give the original row and explain why it is unique.`,
			'ABB. A must pair with B to produce C. That B must pair with B to produce B. In each pair, knowing either input and the result determines the other input.'),
		written('d', 3, 'Relate an endpoint-only reduction to binomial coefficients modulo three.',
			'A row has ten entries, each `0`, `1` or `2`. Replace the row with the results of merging each adjacent pair from left to right. Every merge reads the old row and sends the pair $a,b$ to the remainder of $-(a+b)$ modulo $3$. Each replacement shortens the row by one.\n\nContinue until one entry remains. Prove that changing any interior entries in the original row leaves this final entry unchanged.',
			'There are nine reductions. The weights are coefficients of −(1+x)^9 modulo 3. Since (1+x)^3 ≡ 1+x³, cubing gives (1+x)^9 ≡ 1+x⁹. All interior weights therefore vanish.')
	] },
	{ year: 2017, track: 2, parts: [
		code(24, 'Represent undirected grid edges, apply move order and retain the turn on a claim.', 'fence-relay'),
		written('b', 2, 'Trace a legal move that closes two regions simultaneously.',
			'In a game of dots and boxes, a move draws one missing edge. The mover scores one point for each square completed by that edge. If they complete any squares, they move again. Otherwise their opponent moves.\n\nTwo unit squares share an edge. Every outer edge is already drawn and the shared edge is missing. The current player draws the shared edge. How many points does this move earn, and whose turn is next?',
			'The current player completes both squares, scores two points, and keeps the turn.'),
		written('c', 3, 'Count initial positions and wraparound choices that give a specific first action.',
			'The slots on a circle are numbered `0` to `4`, with `0` immediately after `4`. A player starts at any slot and advances exactly `1`, `2` or `3` slots.\n\nHow many ordered pairs of starting slot and advance length land at slot `0`? Give the pairs.',
			'Three, namely (4,1), (3,2) and (2,3). Each modifier determines a unique starting position.'),
		written('d', 5, 'Use the final board to prove a geometric condition on the last move.',
			'A rectangular grid of unit squares has all its edges drawn one at a time. A square is completed when its fourth edge is drawn. The last edge drawn completed exactly one square.\n\nWas that edge on the outer boundary of the grid or shared by two squares? Explain how you know.',
			'It belongs to the outer boundary. Every other edge has already been drawn, so an interior edge would complete both adjacent squares and a boundary edge would complete exactly one.')
	] },
	{ year: 2017, track: 3, parts: [
		code(25, 'Count each multiset once, then convolve counts across ordered groups.', 'equal-weight-kits'),
		written('b', 2, 'Count ordered choices constrained by total weight and total items.',
			'Fill a first kit and a second kit with items of weights `1`, `2` and `3`. Each weight is available in unlimited quantity. Within a kit, only the number of items of each weight matters.\n\nEach kit must weigh exactly four units, and together they must contain exactly six items. How many ordered pairs of kits satisfy both conditions? Explain your count.',
			'Five. A kit can use four items in one way, three in one way or two in two ways. Count sizes (4,2), (3,3) and (2,4), giving 2+1+2.'),
		written('c', 6, 'Rank a multiset by counting the groups under larger prefixes.',
			'List the selections of three items of weights `1`, `2` and `3`. A weight can be used repeatedly and the order within a selection does not matter.\n\nSort the selections by number of weight-`3` items, largest first. Break ties by number of weight-`2` items, also largest first. The first selection has rank `1`.\n\nWhat is the rank of the selection with one item of each weight? Identify the selections that come before it.',
			'Fifth. Earlier are {3,3,3}, {2,3,3}, {1,3,3} and {2,2,3}; these exhaust the larger count prefixes.')
	] },
	{ year: 2018, track: 1, parts: [
		code(26, 'Simulate rounded interest, a minimum payment and a capped final payment.', 'repayment-rounding'),
		written('b', 2, 'Track the number of exact rounded update cycles.',
			'A debt begins at `9` units. While the balance is positive, repeat these steps.\n\n1. Calculate 12% of the balance, round it up to a whole unit and add it to the balance.\n2. Calculate 25% of this new balance and round it up to a whole unit. Pay the greater of that amount and `4` units, capped at the amount owed.\n\nRounding up leaves a whole number unchanged. How many payments clear the debt? Show the balance after each payment.',
			'Four. The balances after payment are 7, 4, 1 and 0. The last payment is two units, including one unit of interest.'),
		written('c', 3, 'Identify a payoff boundary and explain a monotone optimisation.',
			'A debt begins at `50` units. Each round, add interest equal to 10% of the current balance, rounded up to a whole unit. Then pay $k$ units, or the entire new balance if it is less than $k$. Use the same positive integer $k$ every round.\n\nAmong values of $k$ that eventually clear the debt, which gives the greatest total amount paid? Explain why your choice clears the debt and why no other value leads to a greater total.',
			'6. At 5 the balance never falls below 50; smaller payments also fail. At 6 the balance drops each round. A larger payment keeps the equal or lower balance after every round and cannot accrue greater total interest.')
	] },
	{ year: 2018, track: 2, parts: [
		code(24, 'Separate circular removal from an offset that changes for each encoded item.', 'rotating-alphabet'),
		written('b', 3, 'Reduce huge jump sizes modulo the shrinking list length.',
			'The letters `A B C D E F` sit in that clockwise order on a circle. Start at `A` and count it as `1`. Count clockwise, wrapping around the remaining letters as often as needed, and remove the letter counted as `1,000,000,000`.\n\nRestart the count at `1` from the removed letter’s clockwise successor. Repeat until the circle is empty. Give the six letters in removal order.',
			'DCBEAF. Use the offset (k−1) modulo the current circle length, and keep the removed index as the next start after shifting the list.'),
		written('c', 4, 'Reason about when a rotating lookup can remain a permutation.',
			'A dial holds six different letters in any order, with indices `0` through `5`. Encode the six input positions in order. For input position $i$, read the letter at dial index $2i \\bmod 6$, the remainder after dividing $2i$ by `6`.\n\nIs there an ordering of letters on the dial that makes the six encoded letters all different? Justify your answer.',
			'No. The indexing expression visits only indices 0, 2 and 4. Changing the dial contents cannot remove those repeated indices.'),
		written('d', 4, 'Find a maximum permutation order from cycle lengths.',
			'A permutation rearranges eight distinct letters. Apply the same rearrangement repeatedly. Its period is the smallest positive number of applications that returns every letter to its original position.\n\nWhat is the largest period possible? Give an arrangement of cycle lengths that attains it and show why a larger period is impossible.',
			'15. A permutation returns after the least common multiple of its cycle lengths. A 5-cycle with a 3-cycle gives 15. If the largest cycle has length 8, 7, 6, 4 or at most 3, the remaining length bounds the lcm by 8, 7, 6, 12 or 6 respectively.')
	] },
	{ year: 2018, track: 3, parts: [
		code(24, 'Explore a legal-swap component and distinguish eccentricity from its size.', 'bracket-swaps'),
		written('b', 4, 'Distinguish distance from a chosen state from component diameter.',
			'A graph consists of a hub and four leaves. Its only edges join the hub to each of the leaves, and every edge can be used in either direction. Distance is the smallest number of edges needed to get from one vertex to another.\n\nGive the greatest distance from the hub, and the diameter (the greatest distance between any two vertices). Explain the difference using the vertices in this graph.',
			'The farthest distance from the hub is 1. Between distinct leaves a shortest path goes through the hub and has length 2, which is the diameter.'),
		written('c', 6, 'Count equivalence classes with one invariant and a reachability argument.',
			'Consider the six orderings of the distinct letters `A`, `B` and `C`. The only allowed move swaps the first and second letters. Moves may be repeated.\n\nChoose a set of orderings so that no two distinct members can be transformed into each other. What is the greatest possible size of this set? Explain why no larger set works.',
			'Three. The symbol in position 3 never changes. For each of its three values, the other two positions can be placed in either order and those arrangements are joined by a legal swap.')
	] },
	{ year: 2019, track: 1, parts: [
		code(25, 'Mirror a decimal prefix and propagate carry without losing an extra digit.', 'next-mirror'),
		written('b', 2, 'Bound the next-palindrome gap including digit-width changes.',
			'A positive decimal integer is a palindrome if its digits read the same forwards and backwards. For each palindrome $p$ with at most four digits, find the smallest palindrome strictly greater than $p$. The greater palindrome may have five digits.\n\nWhat is the largest difference between such a pair? Give one pair attaining it and explain why no larger gap occurs.',
			'110, for instance 1001 to 1111. Incrementing the two-digit prefix by one raises both middle digits in the palindrome, increasing its value by 110 unless the prefix increment carries, when the gap is smaller. The shorter widths and the 9999-to-10001 boundary also have smaller gaps.'),
		written('c', 4, 'Enumerate achievable pair sums and take their complement.',
			'A positive decimal integer is a palindrome if its digits read the same forwards and backwards. The two terms in a sum may be the same palindrome.\n\nList every integer from `1` to `25` inclusive that cannot be written as the sum of two positive palindromes. Explain how you ruled out your answers.',
			'1 and 21. One-digit palindromes cover every number from 2 through 18, adding 11 to 8 or 9 gives 19 and 20, 11+11 gives 22, and 22 plus 1, 2 or 3 gives 23 through 25. There is no possible pair for 21.')
	] },
	{ year: 2019, track: 2, parts: [
		code(24, 'Track position, direction and trail expiration independently.', 'chalk-walk'),
		written('b', 2, 'Trace direction commands through a partial simulated route.',
			'A walker starts at $(0,0)$ facing north on an empty square grid. The $x$ coordinate increases eastwards and the $y$ coordinate increases northwards. Each instruction ends by moving one square in the current direction.\n\n- `F` keeps the direction.\n- `R` turns right by 90° before moving.\n- `L` turns left by 90° before moving.\n\nThe instructions are `F R F L`. Give the coordinates after each instruction, in order.',
			'(0,1), (1,1), (2,1), (2,2). F does not change direction. R changes north to east; L changes east back to north.'),
		written('c', 3, 'Recognise the side-length pattern of an outward spiral.',
			'A walker follows a square spiral. The straight segments have lengths `1, 1, 2, 2, 3, 3, …` grid units. For each positive length the walker takes two segments of that length, then increases the length by one. The right-angle turns between segments do not count as steps.\n\nHow many unit steps has the walker taken at the end of the sixth segment?',
			'12. Each length from 1 through 3 occurs twice, so the sum is 2(1+2+3).'),
		written('d', 5, 'Resolve an expiry boundary in the order of updates.',
			'Before each move, a walker checks whether the destination square is marked. They may enter only unmarked squares. Marks scheduled to expire on a move are erased after the move.\n\nA particular square is marked and its mark expires at the end of move `4`. The walker has access to a neighbouring square before moves `4` and `5`. What is the first of those two moves on which the marked square can be entered? Explain the order of events.',
			'Move 5. During the destination check on move 4 the mark still exists. It disappears only after that move is complete.')
	] },
	{ year: 2019, track: 3, parts: [
		code(24, 'Count permutation extensions subject to a forbidden increasing triple.', 'no-rising-triple'),
		written('b', 2, 'Enumerate short permutations against a forbidden subsequence.',
			'An increasing subsequence consists of entries read from left to right, possibly skipping positions, with each chosen value greater than the previous one.\n\nList the permutations of `1`, `2` and `3` that have no increasing subsequence of length three.',
			'132, 213, 231, 312 and 321. Only 123 itself contains all three values in increasing order.'),
		written('c', 4, 'Prove a composition constraint for two ordered ranges.',
			'Place a permutation of `1, 2, 3` immediately before a permutation of `4, 5, 6`. An increasing triple is a choice of three positions in left-to-right order whose values strictly increase. The positions need not be consecutive.\n\nProve that the joined sequence has no increasing triple if and only if each three-entry block is decreasing.',
			'An increasing pair in the first block extends with any second-block value. A pair in the second block likewise extends with any first-block value. Conversely, if each block is decreasing, three increasing values cannot be taken from just two blocks.'),
		written('d', 5, 'Unrank by subtracting counts under candidate prefixes.',
			'An ordering of digits `1`, `2` and `3` is valid if it contains no three strictly increasing digits in left-to-right order. Sort the valid orderings lexicographically using `1 < 2 < 3`, comparing the first digit where two orderings differ. The first ordering has rank `1`.\n\nWhich ordering has rank `4`? Show the valid orderings grouped by first digit.',
			'Prefix 1 has 132; prefix 2 has 213 and 231; prefix 3 has 312 and 321. The first three are skipped before prefix 3, so rank 4 is 312.')
	] },
	{ year: 2020, track: 1, parts: [
		code(25, 'Partition a string into maximal runs and repeatedly rewrite their count encoding.', 'roman-run-counts'),
		written('b', 2, 'Recognise canonical numeral syntax rather than just valid characters.',
			'Use standard Roman numerals for the integers `1` through `10`. In this range the symbols `I`, `V` and `X` represent `1`, `5` and `10`. Identical `I` symbols may be repeated up to three times. Normally read the symbols from largest to smallest and add their values. The only exceptions are the groups `IV` and `IX`, where one is subtracted from the larger value. Each group replaces the ordinary additive spelling of its value.\n\nWhich of `II`, `IV`, `IIV` and `VX` are standard Roman numerals? Explain why each invalid string breaks the rules.',
			'II and IV. IIV is not one of the permitted subtractive forms, and V cannot subtract from X.'),
		written('c', 4, 'Find and justify a collision before counting distinct output strings.',
			'Start with the standard Roman numeral for a positive integer. Divide the numeral into maximal runs of identical symbols, keeping their order. Replace each run with its length in standard Roman numerals followed by one copy of its symbol. Join all the pieces without separators.\n\nFor example, `VII` has runs `V` and `II`, which become `IV` and `III`. Its encoding is `IVIII`.\n\nFind two different standard Roman numerals with the same encoding. Show the pieces produced from each numeral.',
			'IX encodes to II followed by IX, or IIIX. XXX is one run of three X symbols and also encodes to IIIX. A distinct-output count needs a set.')
	] },
	{ year: 2020, track: 2, parts: [
		code(24, 'Decode a compact tree description and keep independent room states during a walk.', 'tree-rotors'),
		written('b', 2, 'Encode a tree by removing the smallest remaining leaf.',
			`${leafRemoval}\n\nA tree has vertices \`A\`, \`B\`, \`C\`, \`D\` and \`E\`. Its only edges join \`C\` to each other vertex. What string does the encoding produce?`,
			'CCC. Removing the smallest available leaf emits its neighbor C, and you stop after three removals when two vertices remain.'),
		written('c', 4, 'Recover visit parity from independently maintained edge parities.',
			'A walker moves between connected rooms. The room where they start counts as one visit. Each later arrival counts as another visit. For every passage out of a room, the walker remembers whether they have used it to leave that room an odd or an even number of times. Arrivals do not change these records.\n\nUsing only the departure records for the room they are in, how can the walker tell whether they have visited that room an odd number of times? Explain why this works even if the walk started elsewhere.',
			'The XOR of its outgoing edge-use parities gives the parity of departures. Its visits are exactly one more than its departures because you are still there, so invert that parity.'),
		written('d', 4, 'Constrain a coded tree by checking which leaves may be removed first.',
			`${leafRemoval}\n\nA tree’s edges are \`A–C\`, \`B–D\`, \`C–D\` and \`D–E\`. Give the string produced by the encoding and explain why \`D\` cannot be removed at the start.`,
			'CDD. Remove A adjacent to C, then B adjacent to D, then C adjacent to D. At the start D has degree three and therefore is not a leaf.')
	] },
	{ year: 2020, track: 3, parts: [
		code(27, 'Count suffixes from the remaining length and current run, then unrank choices.', 'limited-run-rank'),
		written('b', 3, 'Compute a lexicographic rank by using completion counts.',
			'A valid word has length three, uses only `A`, `B` and `C`, and never repeats a letter in adjacent positions. Sort the valid words alphabetically using `A < B < C`. The first word has rank `1`.\n\nWhat is the rank of `BAC`? Explain how you counted the earlier words.',
			'Sixth. The words beginning with A contribute 2×2=4. The only earlier word with prefix BA is BAB.'),
		written('c', 5, 'Relate equal forward and reverse rank to the parity of a language size.',
			'A valid word consists of `A` and `B`, has length `1` to `10` inclusive, and has no run of more than three identical letters. Sort all valid words in ascending dictionary order, with `A` before `B` and a prefix before any longer word that starts with it. The descending list is the reverse of this list.\n\nDoes any word occupy the same position in both lists? Justify your answer.',
			'No. Swapping every A and B preserves run lengths and pairs all words without fixed points, so there is an even number of words. A word with the same rank in both orders would have to be the unique middle entry of an odd-sized list.')
	] },
	{ year: 2021, track: 1, parts: [
		code(24, 'Test dominance across a split and recurse on the two reversed pieces.', 'mirror-split-count'),
		written('b', 3, 'Enumerate the valid small recursive permutations.',
			`${recursiveSplit}\n\nList the valid orderings of \`A\`, \`B\` and \`C\`, using each letter exactly once. Give a valid first split for each ordering in your list.`,
			'BCA and CAB. BCA splits into BC and A, and CAB into C and AB. Their reversed length-two pieces are decreasing. The other four permutations fail every eligible split.'),
		written('c', 5, 'Count recursive arrangements conditioned on the first letter.',
			`${recursiveSplit}\n\nUse \`A\`, \`B\`, \`C\` and \`D\` exactly once and start with \`C\`. How many orderings are valid? Explain which first splits can work.`,
			'Two: CBDA and CDAB. C alone cannot dominate D. For a split after two letters, the two largest must be CD and the smaller block must be AB, whose reverse BA is valid. For a split after three letters the right side must be A. Reversing CBD gives valid DBC; reversing CDB gives invalid BDC.'
		)
	] },
	{ year: 2021, track: 2, parts: [
		code(24, 'Represent edge adjacency in a triangular lattice and separate holes from the exterior.', 'triangular-tile-boundary'),
		written('b', 4, 'Trace perimeter traversal with wrapping and update the cursor after a placement.',
			'A cursor follows the edges on a boundary in cyclic order `0, 1, 2, 3`. One step moves to the next edge. Stepping from `3` returns to `0`.\n\nStart on edge `3` and take two steps. Remove the edge you reach, then insert edges `4` and `5`, in that order, in its place. Leave the other edges in their original order.\n\nList one full traversal of the updated boundary starting at `0`.',
			'0,4,5,2,3. From 3 the first traversal wraps to 0 and the second reaches 1. Replace only 1, preserving the cyclic order.'),
		written('c', 3, 'Infer a minimum traversal limit from modular endpoint observations.',
			'Two boundary cycles have lengths `5` and `7`. Each is numbered from `0` in forward order. A step advances one position, wrapping from the last position back to `0`.\n\nA cursor starts at `0` on each cycle and takes the same number of steps on both. It ends at `2` on the shorter cycle and `4` on the longer cycle. What is the smallest nonnegative number of steps that can produce these endpoints?',
			'32. Check k=2,7,12,17,22,27,32 in order. The last is the first congruent to 4 modulo 7.'),
		written('d', 5, 'Count enclosed regions without confusing boundary edges with holes.',
			'Tiles form a connected figure in the plane. Counting each shared side or corner once, the tile diagram has `12` vertices and `21` edges. Exactly `9` of the faces are filled by tiles. Unfilled faces may include enclosed holes as well as the unbounded exterior.\n\nHow many enclosed holes are there? Show how the vertices, edges and faces give your result.',
			'One. Its Euler characteristic is 12−21+9=0. For this connected planar region it equals 1 minus the number of holes. Equivalently, the full planar graph has two unfilled faces, one being the exterior.')
	] },
	{ year: 2021, track: 3, parts: [
		code(24, 'Explore partial permutations as graph states and count shortest operation sequences.', 'belt-sort'),
		written('b', 3, 'Enumerate targets with a prescribed minimum number of operations.',
			'Start with an empty belt and a queue containing `A`, `B`, `C` in that order. Each move performs one operation.\n\n- Move the next letter from the queue to the end of the belt, if a letter remains in the queue.\n- Swap the first two letters on the belt, if there are at least two.\n- Move the first letter on the belt to the end, if the belt is nonempty.\n\nA complete belt contains all three letters. List every complete ordering whose minimum number of moves is exactly four. Explain how you know your list is complete.',
			'BAC and BCA. At least three operations are appends. The one other operation is either a swap after B and before C arrives, or a swap or rotation after all items arrive. Those paths give the two stated arrangements.'),
		written('c', 5, 'Count all shortest operation sequences without counting longer walks.',
			'Start in state `S` and try to reach state `T`. Each arrow is a single move in the direction shown. The diagram lists all available moves.\n\n```text\nS → X, Y\nX → Z, U\nY → Z\nZ → T\nU → V\nV → T\n```\n\nWhat is the minimum number of moves needed to reach `T`? How many different move sequences have that length?',
			'Three moves and two paths, through X–Z and Y–Z. The extra path from X takes four moves from the start. In BFS, sum path counts only from predecessors exactly one level closer to the start.')
	] }
];
