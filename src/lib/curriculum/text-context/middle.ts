export const middleContext: Record<string, {rules: string; example?: string; diagram?: string; parts?: Record<string,string>}> = {
	'2016-q1': {
		rules: 'Start with lower bound `0/1`, upper bound `1/0` and current fraction `1/1`. Read the path from left to right.\n\n- `L` replaces the upper bound with the current fraction.\n- `R` replaces the lower bound with the current fraction.\n\nAfter each choice, if the bounds are $a/b$ and $c/d$, the new current fraction is $(a+c)/(b+d)$.',
		example: '`R` gives `2/1` between `1/1` and `1/0`. Following it by `L` gives `3/2` between `1/1` and `2/1`.'
	},
	'2016-q2': {
		rules: 'Start with an empty infinite square grid. Add one person per step. Whenever a cell holds at least four people, remove four and send one to each cell sharing an edge. Repeat until every cell has fewer than four people before starting the next step.\n\nNew arrivals are placed within a `5 × 5` window. Its cells are numbered `1` through `25`, left to right across each row and top to bottom. Migration can cross the window boundary in either direction.\n\nThe input has two lines.\n\n1. The first cell number, the number of increments, and the number of steps.\n2. The increments in order, each an integer from `0` through `24`.\n\nAfter each placement, add the next increment to the previous placement’s cell number, wrapping past `25` back to `1`. Cycle through the increment list as needed.',
		example: 'Starting at cell `24` with successive increments `3` and `0`, the next two placements are at cell `2`. These are placement sites before any migrations.',
		parts: { c: '```text\n1 0 1 0 0\n1 0 1 0 0\n1 0 0 0 0\n1 0 1 0 0\n1 0 0 0 0\n```' }
	},
	'2016-q3': {
		rules: 'Use primes at most the given limit. Connect two distinct primes when their absolute difference is a power of two, including 1. A path is a sequence with no repeated prime, following a connection at every step. Its length counts primes, including both endpoints.',
		example: '3 → 7 → 11 is a path of length 3. The direct path 3 → 11 also exists because 8 is a power of two.'
	},
	'2017-q1': {
		rules: 'The first row contains red (R), green (G) and blue (B) squares. Each adjacent pair produces one square directly below the gap. Equal colours produce that colour. Different colours produce the third colour. Use every overlapping pair before starting the next row, until just one square remains.',
		example: 'BGR gives RB on the second row and G on the last.'
	},
	'2017-q2': {
		rules: 'On six rows of six dots, add a single unused horizontal or vertical edge between neighbours. Completing a unit square wins it and grants another turn. Completing two wins both, with one further turn. Otherwise play passes to the opponent. Number the dots 1 to 36 across rows, starting at the upper left. Under the prescribed strategy each player keeps a position (1–36) and modifier (1–35). Add the modifier before moving, wrapping after 36. At a dot with no legal edge, advance by one until an edge is available. Keep the position of the dot used. Player 1 checks up, right, down, left. Player 2 checks up, left, down, right. Player 1 starts.',
		example: 'From dot 6, up and right would leave the board. On an empty board player 1 would take the downward edge, while player 2 would take the left edge.',
		parts: { b: 'Starting position. Each + is a dot. The digits mark boxes already owned. All unshown edges are available, and player 1 moves next.\n\n+-+-+-+-+-+\n|2|1|1| |2|\n+-+-+-+ +-+\n| |1| |   |\n+ +-+ + +-+\n| | | |   |\n+-+ +-+ +-+\n|1|   | |1|\n+-+ +-+ +-+\n|1|   | |1|\n+-+ +-+ +-+' }
	},
	'2017-q3': {
		rules: 'Distribute a specified total number of items among nonempty parcels. Every parcel must weigh the same. Weights are positive integers, and items of one weight are identical. Within a parcel only the counts of each weight matter. Across parcels the delivery order matters whenever their contents differ.',
		example: 'One weight-2 item makes a different weight-2 parcel from two weight-1 items. Delivering one parcel of each type can therefore be done in two orders.',
		parts: { c: 'List ten-item parcels by comparing their number of weight-10 items first, then weight-9 items, continuing down to weight 1. At the first difference, the parcel with more of that weight comes first. Count from position 1.' }
	},
	'2018-q1': {
		rules: 'The initial debt is 100. Each month compute interest as a percentage of the current debt, rounding the amount upwards to the next penny if needed, and add it. Compute the repayment percentage of the increased balance and round upwards to a penny again. Pay at least 50 unless the entire balance is smaller, and never pay more than the balance. Stop when it reaches zero.',
		example: 'At 20% interest and 25% repayment, the first balance becomes 120. The calculated payment is 30, so the minimum payment of 50 leaves 70.'
	},
	'2018-q2': {
		rules: 'Make a second dial by arranging A–Z clockwise. Starting at A, count the current letter as 1. Take the nth remaining letter, remove it, and count again from its clockwise neighbour. Keep the removal order. Align the first removed letter with A on a fixed A–Z dial, the second with B, and so on. Encrypt by reading the letter opposite the input letter. After each letter, rotate one position so that the second-dial letter formerly opposite B now faces A.',
		example: 'For n = 2, the removal order begins B, D, F. Initially A encodes as B. After one rotation another A encodes as D.'
	},
	'2018-q3': {
		rules: 'A serial is a permutation of the digits 1 through d. You can swap two adjacent digits if a digit immediately to the left or right of that pair lies strictly between their two values. Two serials are equivalent if one can reach the other in zero or more swaps. Their distance is the minimum number of legal swaps.',
		example: 'In 132, swap 1 and 3 because the neighbouring 2 lies between them. This gives 312 in one move.'
	},
	'2019-q1': {
		rules: 'A palindromic number reads the same in both directions in ordinary decimal notation. Its first digit cannot be zero unless the entire number is 0. The next palindrome is the smallest one strictly larger than the current number.',
		example: 'After 88 comes 99, then 101. The spelling 010 cannot make 10 a palindrome.'
	},
	'2019-q2': {
		rules: 'The explorer starts at $(0,0)$ facing north, towards $(0,1)$. Repeat the instruction string as needed. An instruction turns the explorer left by 90° for `L`, right by 90° for `R`, or leaves the heading unchanged for `F`.\n\nTry moving to the square ahead. If it contains trail, turn right by 90° and try again. Stop entirely if all four directions are blocked. Otherwise move in the first available direction and keep that heading.\n\nAfter each successful move, place a trail mark of age `1` on the square just vacated and increase the age of each older mark by one. Discard marks that have reached the given lifetime. They still block the move on which they expire.',
		example: 'With a long-lived trail and instructions `RF`, the first two moves reach $(1,0)$ and $(2,0)$. The explorer faces east. Its starting cell now shows age `2`, and $(1,0)$ shows age `1`.'
	},
	'2019-q3': {
		rules: 'Arrange distinct lettered blocks in a line. No three letters in increasing alphabetical order may appear at increasing positions. The three positions can be separated by other blocks. Compare equal-length arrangements alphabetically at the first differing letter; positions in this order begin at 1.',
		example: 'BDAC is valid. ADBC is invalid because A, B and C occur in that order even though D lies between A and B.'
	},
	'2020-q1': {
		rules: 'Read maximal runs of identical symbols from left to right. Replace each run by its length written as a conventional Roman numeral, followed by the single repeated symbol. Concatenate the replacements. To spell a number use M, D, C, L, X, V and I for 1000, 500, 100, 50, 10, 5 and 1. Use CM, CD, XC, XL, IX and IV for 900, 400, 90, 40, 9 and 4. Write the thousands, hundreds, tens and ones in order; omit zero places.',
		example: 'XXXLL consists of three Xs and two Ls. Its description is IIIXIIL. A description can be used as input again even when it is not a conventional numeral.'
	},
	'2020-q2': {
		rules: 'In a complex with r rooms labelled from A upwards, the code has r−2 letters. Repeatedly choose the first alphabetically unchosen room absent from the remaining code. Join it to the first letter of the code, mark that room as chosen and remove the first letter. At the end join the two unchosen rooms. Links work both ways. On an odd-numbered visit leave by the alphabetically first exit. On an even visit locate the first exit used an odd number of times from this room: leave by the exit after it alphabetically, or use it again if it is last. Initially the starting room has one visit, all other rooms have zero and no exits have been used.',
		example: 'With rooms A–D and code DC, the first link is A–D. Only C remains in the code, so the next link is B–C and the last is C–D.'
	},
	'2020-q3': {
		rules: 'A word has exactly r letters from the first p letters of the alphabet. Each run of consecutive identical letters can have length at most q. Sort all valid words alphabetically by their first differing letter. Ranks begin at 1.',
		example: 'With A and B, length 2 and a run limit of 1, the only words are AB and BA, in that order.'
	},
	'2021-q1': {
		rules: 'A single letter is a pat. A longer sequence is a pat if it has a split into two nonempty pieces with every letter in the left piece later in the alphabet than every letter in the right piece, and reversing each piece produces a pat. Both conditions apply at each recursive split.',
		example: 'BCA splits into BC and A. Reversing BC gives CB, a pat made of two single letters with C later than B. Both letters of BC are later than A.'
	},
	'2021-q2': {
		rules: 'Play on an infinite tiling of unit equilateral triangles with horizontal bases. An upward triangle marked 0 starts the board. Everyone starts on its left edge and traverses clockwise around the outside perimeter. Players take turns in number order. On a turn remember the starting edge. Move along the perimeter up to the player’s allowance, one edge per traversal. After at least one traversal, stop early at the first edge whose neighbouring empty triangle would currently score. Fill the triangle across the STARTING edge with the player’s number, even if the cursor finished elsewhere. If any cursor’s edge no longer borders empty space, move that cursor to the left edge of the leftmost filled triangle on the highest row. One point is awarded per side-length-two triangle whose three corner unit triangles belong to this player, regardless of its middle triangle.',
		example: 'At the start, moving one edge from the 0 triangle’s left edge puts the cursor on its right edge. The newly filled triangle still goes against the left edge.',
		parts: { c: 'The target is the following patch. A dot is an empty triangle. Letters U and D indicate upward- and downward-pointing unit triangles. Each row is centred on the row below it.\n\n            U.\n        U1  D1  U0\n    U.  D1  U.  D1  U.' }
	},
	'2021-q3': {
		rules: 'The display starts empty and boxes arrive in alphabetical order. Each operation either appends the next unused letter at the right end, swaps the first two displayed letters, or rotates the first displayed letter to the right end. You can interleave these operations. Measure length by the number of operations, including each append.',
		example: 'Append A, append B, swap, then append C to reach BAC in four operations.'
	}
};
