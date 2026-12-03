// Each entry pairs a description of the official subquestion with facts from its mark scheme.
export const recent: Record<string, [string, string]> = {
	'2022-q1b': [
		'Use the Decrypt cipher, which replaces letters by cumulative alphabet sums modulo 26. Give a five-letter example that encrypts to itself.',
		'One example suffices for 2 marks. Choose Z for each of the first four letters and any letter for the fifth.'
	],
	'2022-q1c': [
		'Starting with OLYMPIAD, keep applying the cumulative-sum cipher. Find the first positive number of applications that restores the starting word.',
		'The first return occurs after 104 encryptions (2 marks).'
	],
	'2022-q1d': [
		'Find the number of three-letter words fixed by 999,999,999,999 applications of the cumulative-sum cipher.',
		'The count is 4,394 (4 marks).'
	],
	'2022-q2b': [
		'Start the Game of Drones with an unclaimed hive. Skip the skirmishes and play seven feuds. Identify the final owners of the claimed edges.',
		'In (hexagon, side) notation, red owns (1,2), (3,2), (5,3), (6,2), (8,2), (11,2), (16,4). Blue owns (25,6), (24,6), (23,6), (22,6), (20,6), (14,5), (16,6). The 3 marks require exactly these 14 edges and colours. Equivalent labels from the adjacent hexagon are valid. See the diagram on page 3 of the mark scheme.'
	],
	'2022-q2c': [
		'Vary the red and blue drone jumps independently from 1 to 25, taking only pairs that eventually change an edge from one colony to the other. Find the smallest and largest number of complete skirmishes before the first such change.',
		'The minimum is 1 and the maximum is 28, worth 2 marks each. The skirmish that changes ownership is excluded.'
	],
	'2022-q3b': [
		'Cars a through j arrive in order with preferences EECCGGAAAA. A car may only park at its preferred bay or the next free bay to its right. Give the parked car labels from left to right.',
		'The bay order is ghcdabefij (2 marks).'
	],
	'2022-q3c': [
		'All 16 cars park successfully using the one-way parking rule. Count the final car orders for which precisely two different preference lists are possible.',
		'120 final orders qualify (3 marks).'
	],
	'2022-q3d': [
		'The final car order is abcdefghijklmnop. Count the preference lists for which exactly three of these cars obtain their first-choice bay.',
		'There are 6,165,817,614,720 preference lists (4 marks).'
	],
	'2023-q1b': [
		'Using Fibonacci numbers starting at 1, 2, find the largest integer below one million whose Zeckendorf expansion needs only one term.',
		'832,040 earns 2 marks.'
	],
	'2023-q1c': [
		'How many positive integers strictly below 53,316,291,173 can be expressed as the sum of exactly three distinct, nonconsecutive Fibonacci terms?',
		'18,424 integers (2 marks).'
	],
	'2023-q1d': [
		'Count the integers from one billion through five billion, including both endpoints, whose Zeckendorf expansion omits 701,408,733.',
		'2,998,107,957 integers (4 marks).'
	],
	'2023-q2b': [
		'Keep all pentominoes in the orientations drawn in Q2. Count the distinct outlines obtainable from X and W that are also obtainable from a different pair of pieces.',
		'Exactly one outline occurs in both sets (2 marks).'
	],
	'2023-q2c': [
		'Join three of the fixed-orientation pentominoes by their edges. Count the distinct resulting cell layouts for the pieces III, then for LIV.',
		'III gives 122 layouts (2 marks). LIV gives 672 (3 marks).'
	],
	'2023-q2d': [
		'Count pairs of fixed-orientation pentomino types that admit at least one edge-connected placement enclosing a hole. A pair may contain two copies of one type.',
		'84 pairs earns 4 marks. The published scheme also awards 3 marks for 161.'
	],
	'2023-q3b': [
		'Four labelled balls sit on four labelled pegs. A move transfers a top ball to a different peg. In how many arrangements are exactly nine moves legal?',
		'288 arrangements (2 marks).'
	],
	'2023-q3c': [
		'Initially pegs 1 through 4 each hold the ball with the same number. Count distinct arrangements attainable in exactly two moves and exactly four moves.',
		'There are 73 states at two moves (2 marks) and 375 at four (3 marks). A state can occur again at a later move count.'
	],
	'2023-q3d': [
		'Eight identical balls are distributed over eight pegs, each with capacity from 1 to 8. Recover the eight capacities if exactly 2,023 distributions fit.',
		'The required multiset of capacities is 1, 1, 2, 3, 3, 3, 8, 8. Any ordering earns the 4 marks.'
	],
	'2024-q1b': [
		'Write the positive integers consecutively from 1, omitting separators. Count the digit 5 among the first 101 digits.',
		'5 occurs 12 times (2 marks).'
	],
	'2024-q1c': [
		'In the same concatenation beginning at 1, locate the first run of five 1s and the first occurrence of 987654321. Give the occupied positions, counting from one.',
		'11111 spans 223 through 227 (2 marks). 987654321 spans 1,677,777,779 through 1,677,777,787 (3 marks).'
	],
	'2024-q2b': [
		'In list T, every positive integer k occurs k times in increasing order. The combined list TT has entry T[T[T[i]]] at index i. Count its entries equal to 2.',
		'There are 20 such entries (2 marks).'
	],
	'2024-q2c': [
		'Generate list descriptions with up to four occurrences total of E (evens), O (odds) and T (k repeated k times), grouped with brackets. Combining L and R gives entry R[L[R[i]]] at i. Among distinct prefixes of length 100,000, how many contain 99?',
		'The distinct-prefix count is 41 (5 marks). The scheme gives 3 marks for 44.'
	],
	'2024-q3b': [
		'A letter scores its alphabet position and equal letters cannot be neighbours. Which word comes first alphabetically among those scoring the same as ACE?',
		'ABABAB is first (2 marks).'
	],
	'2024-q3c': [
		'With A worth 1 through Z worth 26 and equal neighbours forbidden, count the words with total score 26.',
		'954,658 words (4 marks).'
	],
	'2024-q3d': [
		'Sort all valid words of score 54 alphabetically. Determine the greatest absolute difference in length for consecutive entries and count how many consecutive pairs attain it.',
		'The greatest difference is 32 letters (3 marks). It occurs in one pair (2 marks).'
	],
	'2025-q1b': [
		'Express 54 as every possible shortest sum of positive decimal palindromes, allowing repeated summands. Count rearrangements as the same sum.',
		'The five triples all contain 44. The other two summands are (1,9), (2,8), (3,7), (4,6) or (5,5). All five earn 2 marks. An incomplete nonempty list with no incorrect triples earns 1 mark.'
	],
	'2025-q1c': [
		'Among integers from 1 through 1,000,000 inclusive, count those whose shortest decomposition into positive decimal palindromes uses three summands.',
		'266,948 integers (5 marks).'
	],
	'2025-q2b': [
		'Run only the setup phase of Safe Haven on a 3-by-3 board. Use Red’s modifier 123456789 and Green’s 987654321. Record each row of the occupied grid.',
		'From the top row down, the layout is RGR / RGG / GRR (2 marks).'
	],
	'2025-q2c': [
		'Choose a red modifier and a green modifier below 50 so setup on a 4-by-4 Safe Haven board gives opposite colours across every shared edge.',
		'Red 25, Green 41 earns 3 marks.'
	],
	'2025-q2d': [
		'Run Safe Haven with n = 10, r = 810 and g = 2025. Prefer moves creating a new safe haven for the player, choosing the smallest source then destination. Use the original strategy when no such move exists. Count each player’s final safe havens.',
		'Red finishes with 20 safe havens and Green with 17 (5 marks).'
	],
	'2025-q3b': [
		'Two single-use fuses have one-ended burn times 1 and 2. Using the lighting rules from Short Fuse, list all distinct measurable intervals, including zero and intervals between two burnout events.',
		'The nine intervals are 0, 1/2, 3/4, 1, 5/4, 3/2, 2, 5/2 and 3. The complete set in any order earns 2 marks.'
	],
	'2025-q3c': [
		'Choose fuse durations to maximise the number of different intervals measurable under the Short Fuse rules. Find the maximum for two fuses and for three.',
		'Two fuses permit at most 17 different intervals (2 marks). With three fuses the maximum is 163 (4 marks).'
	],
	'2026-q1b': [
		'Find the recursive grid labels for (209, 217) on a grid of side 625 and (606445, 9161058) on one of side 9,765,625. Coordinates start at the lower left. The A–Y labels in each 5-by-5 block run in rows from the top.',
		'The smaller grid gives QIGS (1 mark). The larger gives AGMSTKGMSO (2 marks).'
	],
	'2026-q1c': [
		'Use the nested A–Y labelling on a 3,125-by-3,125 grid. Count squares having at least one edge neighbour with no letter in common between the two labels.',
		'35,176 squares qualify (5 marks). Each qualifying square counts once.'
	],
	'2026-q2b': [
		'Start the Playing Codes alpha and beta decks both in A–Z order. Recover the plaintext whose encryption is LPWGZZ.',
		'The plaintext is LOUDER (2 marks).'
	],
	'2026-q2c': [
		'Set both the alpha deck and plaintext to A through Q in order. Choose a starting order for beta that makes the encrypted string alphabetically greatest.',
		'QBDPOACNMHLKGFJIE and QADPOBCNMHLKGFJIE are both accepted. Giving either one earns 4 marks.'
	],
	'2026-q2d': [
		'Fix alpha as ABCDEFGH and the first card of beta as A. Count initial beta permutations admitting some ten-letter plaintext beginning with A that encrypts to itself.',
		'230 starting permutations (5 marks).'
	],
	'2026-q3b': [
		'A raindrop number has exactly one strict decrease between successive decimal digits. Find the smallest raindrop above 8,102,026.',
		'The next one is 8,111,111 (2 marks).'
	],
	'2026-q3c': [
		'Rank all positive integers with exactly one drop between successive decimal digits, least first and starting at rank one. Which integer has rank 10,000,000,000?',
		'The integer is 112,444,777,888,822,225 (4 marks).'
	],
	'2026-q3d': [
		'For raindrop numbers of at most 100 digits in ascending order, count consecutive pairs of equal length whose digits agree in exactly one position.',
		'7,974 pairs meet both conditions (4 marks).'
	]
};
