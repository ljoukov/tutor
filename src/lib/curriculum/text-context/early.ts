// Rules and diagram transcriptions from the 2007–2015 BIO Round One papers.
export const earlyContext: Record<string, {
	rules: string;
	example?: string;
	diagram?: string;
	parts?: Record<string, string>;
}> = {
	'2007-q1': {
		rules: 'The deck has four copies of each value from 1 to 10. A hand earns one point for every pair of equal cards, and one for every subset whose values add to 15. Each physical card can appear in several scoring groups. When counting different hands, only the collection of values matters.',
		example: 'With 7, 7 and 8, the sevens make one pair. Either seven can join the eight, giving two more points.'
	},
	'2007-q2': {
		rules: 'Four Os play against four Xs on eight ring positions around a centre. The board string starts with the centre, then goes clockwise from the upper-left ring position. E is the empty position. O plays first. Slide one friendly marker into E along a spoke or around one edge of the ring. A ring marker cannot move if both its ring neighbours are friendly. A player with no move loses. Choose an immediate win if possible. Otherwise avoid moves that allow the opponent an immediate win if any safe move exists. Break ties by moving the first eligible marker in the string.',
		example: 'On EOOOOXXXX the centre is empty. Of the four Os, only the first and fourth can slide in because each has an X next to it on the ring.',
		parts: { c: 'A winning layout here means that the opposing player already has no legal move when it is their turn.' }
	},
	'2007-q3': {
		rules: 'At each step replace every letter of the current string simultaneously. Read the old letters left to right and concatenate their replacements in that order. A becomes B, B becomes AB, C becomes CD, D becomes DC and E becomes EE. A newly produced letter first changes at the next step.',
		example: 'One step sends ADB to B + DC + AB, giving BDCAB.',
		parts: { d: 'Design new rules for this part. Give each letter of your alphabet one nonempty replacement. Minimise both the number of rules and the number of characters in their replacements.' }
	},
	'2008-q1': {
		rules: 'A prime is an integer greater than 1 with no positive divisors except 1 and itself. Write a number as the sum of two primes. Equal primes are allowed. Swapping the summands counts as the same representation.',
		example: '18 has the pairs 5 + 13 and 7 + 11. Writing 13 + 5 does not add a third pair.'
	},
	'2008-q2': {
		rules: 'A signal enters a four-port rotor machine from the left. Follow its wire through rotor 1 and rotor 2, cross the fixed reflector, then trace the wires backwards through rotor 2 and rotor 1. Adjacent components meet at equally named ports. The final port gives the output letter. After every letter, turn rotor 1. After every fourth letter, also turn rotor 2. A turn relabels both ends of each wire in that rotor, A to D, B to A, C to B and D to C.',
		diagram: 'Left ports       A B C D\nRotor 1 outlets  A D B C\nRotor 2 outlets  A C B D\nReflector pairs  A–D, B–C',
		example: 'At the starting setting, C goes to B on rotor 1, to C on rotor 2, and across to B at the reflector. On the way back it goes to C on rotor 2 and D on rotor 1.',
		parts: { c: 'Each possible rotor wiring is a bijection between its four left ports and four right ports. Test it at every setting reached by the turning rule. For one rotor, remove rotor 2 and keep the reflector.' }
	},
	'2008-q3': {
		rules: 'Seven shirts are labelled 1 through 7. Each operation rotates four consecutive shirts by one place, wrapping the displaced shirt to the other end of those four. Operation 1 rotates the first four left, 2 rotates the last four right, 3 rotates the first four right and 4 rotates the last four left. The usual target is 1234567.',
		example: 'Operation 1 sends 7654321 to 6547321. Operation 3 would undo that step.'
	},
	'2009-q1': {
		rules: 'A digit name must occur as a subsequence. You may delete any letters, including none, without changing the order of the letters you keep. The nine names are ONE, TWO, THREE, FOUR, FIVE, SIX, SEVEN, EIGHT and NINE. Letters can contribute to different digit names when checking a word for several digits.',
		example: 'SALTIX contains SIX at positions 1, 5 and 6. The three letters need not be adjacent.'
	},
	'2009-q2': {
		rules: 'A 4 × 4 grid holds red, green or blue pieces. A block is a maximal group of at least two pieces of one colour connected through shared edges. In one round, remove every block simultaneously and multiply their sizes to get the score. With no blocks, play stops. Surviving pieces fall down within their columns. Gaps refill from an overhead supply repeating each original column, with its bottom piece entering first.',
		example: 'If exactly one pair and one connected group of three disappear, the round scores 2 × 3 = 6. Two pieces that touch only at corners do not form a pair.'
	},
	'2009-q3': {
		rules: 'Each block carries one digit from 1 to 9. Place blocks in a row whose digits add to the target. Any digit can be reused, and swapping unequal digits changes the row. Dictionary order compares the first unequal digits. Numerical order reads the whole row as one decimal integer. A palindromic row reads identically from either end.',
		example: 'For a target of 3 the rows in dictionary order are 111, 12, 21 and 3. In numerical order the same rows are 3, 12, 21 and 111.'
	},
	'2010-q1': {
		rules: 'An anagram number is a positive integer whose product with at least one digit from 2 through 9 contains exactly the original digits, including all repetitions. Use ordinary decimal representations without leading zeroes.',
		example: '142857 × 2 gives 285714. Each of the six original digits appears exactly once in the product.'
	},
	'2010-q2': {
		rules: 'The die begins at the centre of an 11 × 11 board, heading north. Its top and bottom faces are 1 and 6, north and south are 2 and 5, and west and east are 3 and 4. Add the top face to the number on the current square, subtracting 6 if the sum exceeds 6. Write the resulting number on that square. For 1 or 6 keep the heading, for 2 turn right, for 3 or 4 turn around, and for 5 turn left. Roll one square in the new direction, changing orientation. Leaving any edge brings the die in at the opposite edge.',
		example: 'If the starting square holds 4, write 5, turn from north to west and roll left. The face marked 3 now touches the board.',
		parts: { c: 'Choose each of the four compass directions freely in this part. The die still rolls physically, with its faces changing orientation.' }
	},
	'2010-q3': {
		rules: 'Start with empty jugs of known whole-ounce capacities. One operation fills a jug to capacity, empties a jug, or pours from one jug into another until the source is empty or the destination is full. To measure an amount, finish with exactly that amount in one jug. Other jugs may contain any amount.',
		example: 'With capacities 2 and 7, fill the 7-ounce jug, then pour into the small jug. The resulting amounts are 2 and 5.',
		parts: { c: 'Two sets are equivalent if they can measure exactly the same positive amounts. Count a set once regardless of jug order, and include the starting set itself.' }
	},
	'2011-q1': {
		rules: 'Number the alphabet A = 1 through Z = 26. Start the sequence with the two given letters in positions 1 and 2. Each later letter is the sum of the previous two alphabet positions, wrapping around the 26-letter alphabet. A multiple of 26 represents Z.',
		example: 'With B and D as the first letters, the next two are F (2 + 4) and J (4 + 6).'
	},
	'2011-q2': {
		rules: 'From the top, the deck has clubs, hearts, spades and diamonds. Each suit is ordered A, 2–9, T, J, Q, K. A card is written rank then suit, e.g. TD for the ten of diamonds. Cycle through the six shuffle numbers. For number k, put the top k − 1 cards on the bottom, one at a time, then deal the next card into a new pile on the right. Deal the whole deck before playing. Move an entire pile onto the pile one or three places to its left if their top cards match in suit or rank. Preserve card order and close the gap. Finishing with one pile wins.',
		example: 'Shuffle numbers beginning 3, 1 deal 3C and then 4C. Moving the 4C pile onto the 3C pile is legal because both are clubs.'
	},
	'2011-q3': {
		rules: 'An upside-down number is a positive decimal integer where each digit plus its partner the same distance from the opposite end equals 10. In an odd-length number the centre digit is paired with itself. List qualifying integers by increasing numerical value, starting at position 1.',
		example: '2468 qualifies because 2 + 8 and 4 + 6 both equal 10. Reversing the digits of a qualifying number also gives a qualifying number.'
	},
	'2012-q1': {
		rules: 'Factor the input into primes and multiply one copy of each different prime. Repeated factors count only once. The input 1 has no prime factors, so its empty product is 1.',
		example: '72 = 2 × 2 × 2 × 3 × 3. Its distinct-prime product is 2 × 3 = 6.'
	},
	'2012-q2': {
		rules: 'Each point connects one stem and two branches. A train entering a branch always leaves along the stem. Entering the stem takes the currently selected branch. At a lazy point an arrival on a branch selects that branch for future use. At a flip-flop point an arrival on the stem switches the selection just after the train leaves. All selections start left unless the part says otherwise. X → Y means the train is on the track from X towards Y. Below, each entry gives the point followed by its stem, left branch and right branch.',
		diagram: 'Point  Stem Left Right      Point  Stem Left Right\n  A      D    E    F          M      U    L    E\n  B      C    G    H          N      U    E    F\n  C      B    I    J          O      V    F    G\n  D      A    K    L          P      V    G    H\n  E      A    M    N          Q      W    H    I\n  F      A    N    O          R      W    I    J\n  G      B    O    P          S      X    J    K\n  H      B    P    Q          T      X    K    L\n  I      C    Q    R          U      V    M    N\n  J      C    R    S          V      U    O    P\n  K      D    S    T          W      X    Q    R\n  L      D    T    M          X      W    S    T',
		example: 'Starting at B → G with G set left, the train passes through G and continues on G → O.',
		parts: { d: 'Each train starts with a direction on a track segment. Stop if both pass the same point on a turn or if they occupy the same segment at the same time, even in opposite directions.' }
	},
	'2012-q3': {
		rules: 'Spell out each decimal digit separately using ZERO, ONE, TWO, THREE, FOUR, FIVE, SIX, SEVEN, EIGHT and NINE. Two numbers are one step apart if their letters can be rearranged freely and made identical with at most five insertions and deletions in total. A ladder is a sequence of different numbers with one valid step between neighbours. Its size counts steps.',
		example: '12 and 21 both use the letters of ONE and TWO. Rearranging needs no insertions or deletions, so these different numbers can be neighbours.',
		parts: { c: 'Keep every number on the ladder between 1 and 999. For each ordered start and finish, record one minimum distance, even if several routes have it. Reversing the start and finish counts separately.' }
	},
	'2013-q1': {
		rules: 'Both 24-hour clocks show 00:00 initially. A clock that gains g minutes per real hour advances its displayed time by 60 + g minutes at each hourly check. The display repeats every 1,440 minutes. Look for the first check after the start when both hour and minute agree.',
		example: 'A clock gaining 5 minutes per hour shows 01:05 at the first check and 02:10 at the second.'
	},
	'2013-q2': {
		rules: 'On a 5 × 5 board, White moves first and aims to bring the neutron to the bottom row. Black aims for the top. Each turn starts by sliding the neutron, then sliding one piece of the moving player. Each slide goes as far as possible in one of eight compass directions, stopping just before an obstacle or edge. A slide must move at least one square. If the neutron reaches either goal row, that side wins immediately, whoever moved it. If a player cannot finish a turn, the opponent wins. The written parts allow free choice of pieces and directions. In the diagrams W and B denote numbered white and black pieces, * the neutron, and dots empty squares. The first line is the top row.',
		example: 'A clear diagonal ending at the top edge lets the neutron reach Black’s goal. In that case the turn ends before any player piece moves.',
		parts: {
			b: 'W4 .. .. .. B4\n.. .. .. B2 W5\n.. ..  * .. B3\nB1 .. .. B5 ..\n.. W3 W1 W2 ..',
			c: 'W4 .. B2 W1 ..\nB1 .. W5 .. B4\n.. .. .. B3 W2\n..  * .. .. ..\n.. .. .. W3 B5'
		}
	},
	'2013-q3': {
		rules: 'Letters A through Y label a 5 × 5 keypad, row by row from the top left. Every light cycles off → dim → bright → off. Pressing a key advances that key and its horizontal and vertical neighbours by one state. Edges do not wrap. The unlocked board has all lights off. Report lit keys in alphabetical order, lowercase for dim and uppercase for bright.',
		diagram: 'A B C D E\nF G H I J\nK L M N O\nP Q R S T\nU V W X Y',
		example: 'From all lights off, pressing M lights H, L, M, N and R dimly, giving hlmnr.'
	},
	'2014-q1': {
		rules: 'Start with the increasing list of all positive odd integers and mark 1 lucky. At each stage mark the next surviving value n after the last lucky number. In the current list delete the entries in positions n, 2n, 3n and so on, numbering from 1. The positions are recalculated after every stage.',
		example: 'When n is 3 the third and sixth odd numbers, 5 and 11, disappear. The next surviving value after 3 is 7.'
	},
	'2014-q2': {
		rules: 'Each numbered tile connects two of its edges with a red line and the other two with a green line. Lines join across a shared edge only when the colours match. A line touching a board edge or a mismatched colour is open. A closed loop scores its colour one point per tile it visits. A tile can score for both colours. N, E, S and W name its top, right, bottom and left edges. Use the tiles in their numbered orientations.',
		diagram: 'Tile     1    2    3    4    5    6\nRed     NS   EW   NW   NE   ES   SW\nGreen   EW   NS   ES   SW   NW   NE',
		example: 'A tile 1 directly above tile 3 joins their red lines through the lower edge of tile 1 and the upper edge of tile 3.',
		parts: { b: 'Sample grid, top row first\n1 3 4 1\n5 2 6 4\n4 2 3 5\n4 4 5 4\nThe original grid gives Red 6 and Green 0.' }
	},
	'2014-q3': {
		rules: 'A password is a nonempty, strictly increasing string under the alphabet A through Z, followed by 0 through 9. No character repeats. List the passwords shortest first, breaking length ties alphabetically with that same symbol order. The first password has rank 1.',
		example: 'Z0 is a valid two-character password and 0Z is invalid. In the full list, the one-character password 9 precedes every two-character password.'
	},
	'2015-q1': {
		rules: 'Split the full word into at least two contiguous, nonempty blocks. It is a block palindrome if reading the blocks in reverse order gives exactly the same sequence of blocks. Keep the letters inside each block in their original order. Different cut positions give different groupings.',
		example: 'ABXAB can be cut as AB | X | AB. The outside blocks match even though the letters inside AB are different.'
	},
	'2015-q2': {
		rules: 'A straight ship occupies consecutive squares horizontally or vertically. All squares must be on the board, and separate ships must neither overlap nor touch, even diagonally. Coordinates (x,y) start at the bottom left, with x increasing right and y increasing up. The generator updates r to (a × r + c) modulo m twice per placement attempt. The first result supplies x from its units digit and y from its tens digit. The second result selects rightwards for even and upwards for odd. If placement fails, retry with the updated r. Both updates always happen.',
		example: 'A horizontal length-3 ship starting at (2,5) covers (2,5), (3,5) and (4,5). A different ship cannot start at (5,6), which touches its end diagonally.',
		parts: { c: 'The sample fleet has a length-4 ship upwards from (5,0). Its length-3 ships start at (5,5) upwards and (0,6) rightwards. Its length-2 ships start at (0,1), (7,2) and (7,7), all upwards. Single-square ships occupy (2,8), (2,3), (9,4) and (9,9). The board is 10 × 10. Lift one ship and place it legally elsewhere, allowing either orientation.' }
	},
	'2015-q3': {
		rules: 'Represent an exhibition by writing its artist letters A, B, C and D in display order. Pieces by one artist are indistinguishable. Use each artist’s fixed number of works in every arrangement and sort the different strings alphabetically. Rank the first arrangement 1. The successor is the very next distinct string in that list.',
		example: 'Two As and one B give AAB, ABA and BAA in that order. Swapping the two pieces by A creates no extra arrangement.'
	}
};
