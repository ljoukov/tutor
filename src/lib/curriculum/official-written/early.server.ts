// Keys match the question numbers in each year's Round One paper and mark scheme.
export const early: Record<string, [string, string]> = {
	'2007-q1b': [
		'Pick five cards worth 1–10 that score neither for matching ranks nor for a subset totalling 15.',
		'One valid hand earns both marks. For example, 2, 4, 6, 8, 10 has distinct ranks and every subset has an even sum.'
	],
	'2007-q1c': [
		'Count unordered five-card hands whose values total 15. Ranks run from 1 to 10, with at most four cards of each rank.',
		'There are 28 hands. The scheme gives three of four marks for 29, the count before excluding the all-threes hand.'
	],
	'2007-q2b': [
		'Start Mu Torere at XEOXXXOOO with O to play. List each board reachable in one move and identify the move chosen by the given strategy.',
		'The two successors are XOEXXXOOO and XOOXXXOOE. Listing exactly both earns two marks. Selecting XOOXXXOOE earns the third.'
	],
	'2007-q2c': [
		'Could a single Mu Torere position be a win for either side simply by changing whose turn it is? Justify the answer.',
		'No. Whoever occupies the centre has a move. If the centre is vacant, a boundary between colours on the ring allows either side to move.'
	],
	'2007-q2d': [
		'Count distinct Mu Torere positions with four Xs, four Os and one vacancy when rotations and mirror images of the ring are equivalent.',
		'There are 46. Splitting by the centre gives 8 with a vacancy, 19 with X and 19 with O. The subtotals receive partial credit.'
	],
	'2007-q3b': [
		'Apply the paper’s simultaneous rewriting rules eight times. Find the final length starting from C, then starting from A.',
		'C gives 256 letters and A gives 34. The C/D subsystem doubles. The A/B lengths follow a Fibonacci recurrence.'
	],
	'2007-q3c': [
		'Can any starting string produce CCC as a substring after more than one rewriting step? Give a proof.',
		'No. Every output C belongs to CD or DC. At a boundary forming CC the left C is preceded by D and the right C followed by D.'
	],
	'2007-q3d': [
		'Construct a smallest rewriting system permitting two different predecessors for one output and eventual growth from any nonempty input.',
		'For example, use A → AA and B → A. Both A and BB produce AA, and strings consisting only of Bs eventually grow. This uses two letters and three characters across the replacement strings.'
	],
	'2008-q1b': [
		'Find every unordered way to write 46 as a sum of two primes.',
		'The pairs are (3,43), (5,41), (17,29) and (23,23). The repeated-prime pair is worth its own mark.'
	],
	'2008-q1c': [
		'Count the odd integers between 4 and 50 that have no representation as a sum of two primes.',
		'There are nine. For an odd total, one prime must be 2, so test whether the total minus 2 is prime.'
	],
	'2008-q2b': [
		'Encrypt six consecutive As using the paper’s rotor machine, beginning at its initial setting.',
		'The ciphertext is BCBCDB. Advance the machine after each letter, even though the input letter stays the same.'
	],
	'2008-q2c': [
		'Keep the reflector fixed. Count initial wirings that always swap A with B and C with D as the machine advances, first for one rotor and then for two.',
		'There are 4 qualifying single-rotor wirings and 32 two-rotor wirings. Each count is worth two marks.'
	],
	'2008-q2d': [
		'Can any number and arrangement of rotors make the initial machine encrypt A to B but B to C? Explain.',
		'No. Each port has a unique wire. Tracing a path from A through the reflector to B backwards takes B to A in the same machine state.'
	],
	'2008-q3b': [
		'From one order of the seven shirts, count the distinct orders reachable in exactly two operations and exactly six.',
		'There are 11 after two operations and 403 after six. An order can qualify even if a shorter route to it exists.'
	],
	'2008-q3c': [
		'Find the maximum, over starting shirt orders, of the minimum number of operations needed to sort them. Give a starting order attaining it.',
		'The maximum is 14. Either 7654123 or 5674321 is an accepted example.'
	],
	'2008-q3d': [
		'Could choosing both the starting and finishing shirt orders produce a longer shortest route than choosing only the start? Prove your answer.',
		'No. Relabel each shirt by its position in the chosen target. The same operations then give a route to 1234567, preserving the length in either direction.'
	],
	'2009-q1b': [
		'In TWOTWOTWO, count the choices of positions to keep that spell TWO in order.',
		'There are 10 choices. Count position triples, including choices that spell the same word by retaining different occurrences.'
	],
	'2009-q1c': [
		'Find the minimum length of a string containing the names ONE through FIVE as subsequences. Repeat for ONE through NINE.',
		'The minimum lengths are 12 for the first five digit names and 18 for all nine.'
	],
	'2009-q2b': [
		'Design a four-by-four grid of red, green and blue pieces that earns 105 in one round of the puzzle.',
		'Make the scoring same-colour components have sizes 7, 5 and 3. The remaining piece must be isolated from pieces of its colour. Adjacency is by a shared edge.'
	],
	'2009-q2c': [
		'Find the largest possible score from a single round on the four-by-four puzzle grid.',
		'The maximum is 324. The product 3 × 3 × 3 × 3 × 4 uses all 16 squares.'
	],
	'2009-q2d': [
		'If every block shape and location is prescribed, can the grid always be coloured with the three piece colours? Justify.',
		'No. Construct an example containing four pairwise touching regions. Each touching pair must have different colours, but only three colours are available. A valid example and its justification both matter.'
	],
	'2009-q3b': [
		'How many labelled blocks must a set contain to build any one sequence of digits 1–9 adding to 32? Each block has a fixed label.',
		'The total is 88. For label d the largest possible demand is floor(32/d). Sum these nine separate requirements.'
	],
	'2009-q3c': [
		'For any fixed sum, relate the lexicographically last block sequence to the numerically smallest sequence when the digits are read as a whole number.',
		'They are reversals. Lexicographic maximisation takes as many leading 9s as possible, then the remainder. Numeric minimisation first uses the shortest length, then puts a nonzero remainder before the 9s.'
	],
	'2009-q3d': [
		'Count palindromic sequences of digit blocks with total 8, and then with total 50.',
		'The counts are 16 and 31,993,503. Both odd- and even-length palindromes must be included.'
	],
	'2010-q1b': [
		'Which numbers produce 85247910 when multiplied by one digit from 2 to 9 and have the same digits as that product?',
		'The three starting numbers are 14207985, 17049582 and 28415970. Check both divisibility and digit multiplicity.'
	],
	'2010-q1c': [
		'Count six-digit numbers with six distinct digits for which some multiplier from 2 to 9 yields a digit rearrangement.',
		'There are 138 qualifying starting numbers. A number is counted once even when more than one multiplier works.'
	],
	'2010-q2b': [
		'Start the die at the centre in its default orientation and heading north. It rolls right on every move, crossing the right edge on move six. How many ways can the squares touched before the crossing be numbered initially?',
		'There are 32 possible assignments. Only squares touched before the crossing contribute.'
	],
	'2010-q2c': [
		'Allow each die tip to use any direction. Count sequences of four tips, then six tips, that return to the starting square with a different top face.',
		'Four tips give 8 sequences. Six tips give 160. Returning to the original position and changing the top face are separate conditions.'
	],
	'2010-q2d': [
		'Can a choice of initial numbers, position, direction and die orientation keep the walk from ever becoming periodic? Explain.',
		'Every walk eventually loops. The complete state includes the grid values, square, heading and orientation. Only finitely many such states exist, and a repeated state has exactly the same future. The scheme’s opening “Yes” conflicts with the exam wording. Its proof establishes that a loop is unavoidable.'
	],
	'2010-q3b': [
		'Using a 3 oz jug A and an 8 oz jug B, describe four operations that leave exactly 2 oz in one jug.',
		'The successive amounts (A,B) are (0,8), (3,5), (0,5), (3,2). These result from filling B, pouring into A, emptying A and pouring into it again.'
	],
	'2010-q3c': [
		'Count the two-jug and three-jug sets that can measure precisely the same positive amounts as capacities 6, 18 and 20 oz. Capacities within a set must be distinct.',
		'There are 4 two-jug sets and 30 three-jug sets. The scheme awards partial credit for 57 three-jug sets, which includes duplicate capacities.'
	],
	'2010-q3d': [
		'With all capacities greater than 1 oz, could all jugs simultaneously end with exactly 1 oz? Explain using the permitted operations.',
		'No. Each fill, empty or maximal pour leaves some jug full or empty. A jug of capacity greater than one containing exactly one ounce is neither.'
	],
	'2011-q1b': [
		'The Fibonacci letter rule adds alphabet positions modulo 26. Find the letter paired with F to give X and the letter paired with Q to give H.',
		'The missing letters are R and Q respectively. F + R gives position 24, and Q + Q wraps from 34 to 8.'
	],
	'2011-q1c': [
		'Start the Fibonacci letter sequence with C, C. Which letter occupies position 10¹⁸?',
		'The letter is K. A repeated consecutive pair identifies a cycle of this two-term recurrence.'
	],
	'2011-q2b': [
		'Use the six shuffling numbers 2, 11, 3, 10, 4, 9. Give the first twelve cards dealt.',
		'The sequence is 2C, KC, 3H, KH, 4S, KS, 2D, KD, 4C, 2H, 7H, 5S. The first eight correct in order earn one mark.'
	],
	'2011-q2c': [
		'Count different unordered sets among the first six dealt cards when each shuffle number ranges from 1 to 9. Repeat for the range 1 to 10.',
		'The counts are 531,434 and 998,284 respectively. Distinct dealing orders producing the same six cards count only once.'
	],
	'2011-q2d': [
		'After a winning Accordion Patience game, deal the final pile again in order without shuffling. Must there be a legal move?',
		'Yes. The first move of the original game places a single matching card directly on its destination’s top card. Those cards stay consecutive as the piles move together. When redealt, the adjacent matching cards allow a move.'
	],
	'2011-q3b': [
		'Count permutations of digits 1 through 9 in which every left/right pair sums to 10, including the middle digit paired with itself.',
		'There are 384. The 5 is central. Arrange the four complementary pairs in 4! ways and orient them independently in 2⁴ ways.'
	],
	'2011-q3c': [
		'In increasing order of upside-down numbers, how many digits are in entry 10¹⁸?',
		'It has 38 digits. Count complete lengths before considering the position within the next length.'
	],
	'2011-q3d': [
		'Among upside-down numbers containing at least one 5, compare the counts at lengths 1000 and 1001. Explain the comparison.',
		'Length 1001 wins. Inserting a central 5 pairs every 1000-digit number with a unique 1001-digit number, and deleting it reverses the pairing. Some shorter numbers have no 5, whereas every longer number has its central 5.'
	],
	'2012-q1b': [
		'Find the first ten positive integers whose distinct prime factors have product 10.',
		'They are 10, 20, 40, 50, 80, 100, 160, 200, 250 and 320. Each is of the form 2ᵃ5ᵇ with a and b both positive.'
	],
	'2012-q1c': [
		'For inputs 1 through 1,000,000, which product of distinct prime factors occurs for the most inputs?',
		'The most frequent product is 210, from the distinct primes 2, 3, 5 and 7.'
	],
	'2012-q2b': [
		'On the paper’s railway diagram, start on P → V with every point lazy and initially set left. Record points passed until the first arrival back at P.',
		'The eleven points are V, U, M, L, D, A, E, M, U, V, P in that order.'
	],
	'2012-q2c': [
		'Start on P → V with point settings and types unknown. Deduce the location and direction after 10¹⁸ passed points.',
		'The train is travelling from M–T towards U–X. Write the region cycle with A = A–D, B = E–L, C = M–T and D = U–X: C→D→D→C→B→A→A→B→C. Divisibility by eight puts the train on its starting segment of this cycle.'
	],
	'2012-q2d': [
		'Count safe starting placements of distinguishable red and blue trains on different track segments, with all points lazy and set left. The trains move in step.',
		'There are 2,572 placements in which neither a simultaneous point passage nor shared track occupancy ever triggers the safety stop.'
	],
	'2012-q3b': [
		'How many nonzero integers can move to ZERO in one permitted number-ladder transformation?',
		'There are 15. Compare the letter multisets of digit names, counting the changes required by the paper’s rule.'
	],
	'2012-q3c': [
		'For start and finish values between 1 and 999, find the greatest shortest-ladder distance and the count of ladders of that size in the paper’s convention.',
		'The greatest distance is 6 transformations, and the count is 10,302. Each result carries two marks.'
	],
	'2012-q3d': [
		'Can a number ladder connect any two positive integers with the same digit count, regardless of their size? Justify.',
		'Yes. Single nonzero digits form a connected system even without passing through zero, and zero can connect to a nonzero digit. A change to one digit is valid with the others left in place. Replace digits successively, preserving a nonzero leading digit.'
	],
	'2013-q1b': [
		'Two 24-hour clocks start at midnight and are checked hourly, beginning an hour later. One is accurate and the other gains a whole number of minutes from 0 through 19 per hour. List all gains for which the first observed match shows something other than midnight.',
		'The possibilities are 0, 8, 9, 16 and 18 minutes per hour. Zero earns a separate mark.'
	],
	'2013-q1c': [
		'Allow both 24-hour clocks any nonnegative integer gain per hour. What is the longest wait for an hourly check to find a match?',
		'The maximum is 1,440 hours. The difference advances by a fixed residue modulo 1,440 minutes. A difference of one minute per hour attains the bound.'
	],
	'2013-q2b': [
		'For the first illustrated Neutron board on the written-question page, count Black’s legal turns, ignoring the prescribed strategy.',
		'There are 65 turns. Use the diagram beside 2(b) for the starting position.'
	],
	'2013-q2c': [
		'Take the position drawn beside Neutron 2(c). Without knowing the next player, count possible layouts at the start of the preceding turn.',
		'There are 21 distinct preceding layouts. Count board positions rather than ways of moving into the displayed layout.'
	],
	'2013-q3b': [
		'From the unlocked board, press buttons B, I and O once each, in that order. Encode the resulting lighting using the paper’s letter convention.',
		'The encoding is abcdghiJNot. The upper-case letters J and N mark the bright lights. The other listed lights are dim.'
	],
	'2013-q3c': [
		'Start with all lights off. Press three distinct buttons once each, in alphabetical order. How many choices of three buttons ensure that no light becomes bright at any point?',
		'There are 598 triples. Alphabetical ordering means each set of three buttons is counted once.'
	],
	'2013-q3d': [
		'Could one fixed sequence of presses unlock two different initial lighting configurations? Give a proof.',
		'No. On each light the sequence adds the same fixed amount modulo three for either starting board. At least one light starts different, so it also finishes different and cannot end off in both boards.'
	],
	'2014-q1b': [
		'Apply the paper’s lucky-number sieve. Count its surviving lucky numbers below 100.',
		'The count is 23. Each sieve step removes entries by their current position in the surviving list.'
	],
	'2014-q1c': [
		'Let $X$ be the billionth lucky number. For each integer from 2 through $X$, form a pair consisting of the largest lucky number strictly below it and the smallest lucky number strictly above it. How many distinct pairs are formed?',
		'There are 1,999,999,998 pairs. A value between adjacent lucky numbers and a value equal to a lucky number produce different kinds of pairs.'
	],
	'2014-q2b': [
		'Replace one tile in the sample Loops board. How many resulting boards leave Red tied with or behind Green?',
		'The count is 31. Use the sample board shown in this paper and the scores after the replacement.'
	],
	'2014-q2c': [
		'Count the four-by-four tile layouts on which Red’s loops score 16.',
		'There are 18 layouts. A score of 16 requires all sixteen tiles to contribute to Red’s closed loops.'
	],
	'2014-q2d': [
		'On a 500-by-500 Loops grid, can Red finish exactly one point ahead of Green? Justify.',
		'No. A closed grid loop has equally many left and right steps, and equally many up and down steps, so its length is even. Each colour scores a sum of even lengths, giving an even difference.'
	],
	'2014-q3b': [
		'Order the five given passwords under the paper’s rules: BIO, BIO14, NTU, 14 and ABCDE.',
		'The order is 14, BIO, NTU, ABCDE, BIO14. Sort by length first, then by the specified letter-and-digit alphabet.'
	],
	'2014-q3c': [
		'How many nonempty passwords are strictly increasing in the alphabet A–Z followed by 0–9?',
		'There are 2³⁶ − 1, or 68,719,476,735. Each nonempty subset yields one increasing password.'
	],
	'2014-q3d': [
		'Count neighbouring passwords in the ordered list that together use every one of the 36 symbols exactly once. Justify uniqueness.',
		'Only ATUVWXYZ0123456789 followed by BCDEFGHIJKLMNOPQRS qualifies. Both lengths must be 18. Crossing from a string containing A to one without it happens at the last length-18 string starting with A.'
	],
	'2015-q1b': [
		'Find all ways to split AABCBAA into blocks forming a block palindrome under the paper’s definition.',
		'The five partitions are A|ABCBA|A, A|A|BCB|A|A, A|A|B|C|B|A|A, AA|BCB|AA and AA|B|C|B|AA. Three or four valid partitions without extras earn one mark.'
	],
	'2015-q1c': [
		'Every valid partition of a certain block palindrome has an even number of blocks. What follows about its length and number of valid partitions? Explain both.',
		'The word has even length because each block is paired with an equal block on the other side. It has one partition: any partition with more than two blocks would yield an odd three-block partition by merging all interior blocks. A two-block partition must split the word in half.'
	],
	'2015-q2b': [
		'Set the Battleships generator to $a=2$, $c=3$, $m=17$ and $r=0$. Which four distinct starting coordinates occur when you take coordinates from the first update of each attempt?',
		'They are (3,0), (4,0), (8,0) and (7,0). All four are required, in any order.'
	],
	'2015-q2c': [
		'Using the fleet in the sample diagram, move one unspecified ship to a legal new position. How many squares are certain to remain empty?',
		'There are 18 guaranteed empty squares. A square must be empty for every possible choice of ship and legal destination.'
	],
	'2015-q2d': [
		'Place one straight ship of each length 1, 2, 3 and 4 on a five-by-five board, with no contact even at corners. Count valid arrangements.',
		'The count is 1,424. The scheme gives partial credit for 2,848. A single square has only one orientation.'
	],
	'2015-q3b': [
		'Find the one-based rank of the Modern Art gallery arrangement AABCCBDD among the permitted arrangements of those artists’ works.',
		'Its rank is 10. Equal letters represent indistinguishable works for this ordering.'
	],
	'2015-q3c': [
		'Any number of artists may exhibit. Two consecutive gallery arrangements differ at every position. Can the next arrangement exist and also differ at every position from the one immediately before it? Justify your answer.',
		'No. Changing the leading letter at a lexicographic successor requires a decreasing suffix and resets the suffix to increasing order. For the next step to do this again every suffix letter would have to be equal. In that case a full change has already taken the two-letter arrangement to its final ordering.'
	]
};
