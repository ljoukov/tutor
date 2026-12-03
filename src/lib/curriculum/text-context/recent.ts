// Context shared by the written follow-ups to each Round One programming question.
export const recentContext: Record<string, { rules: string; example?: string; diagram?: string; parts?: Record<string, string> }> = {
  '2022-q1': {
    rules: 'Assign A through Z the values 1 through 26. Encryption leaves the first letter alone. Moving right, add the next original letter to the letter just encrypted. Wrap past Z to A, so a sum of 26 is Z and 27 is A. For another encryption, start a fresh pass over the whole result.',
    example: 'YCA becomes YBC. Y stays unchanged. Y + C gives 28, which wraps to B. Then B + A gives C.'
  },
  '2022-q2': {
    rules: 'The board has 25 hexagons. When two hexagons touch, their common edge is a single edge, although it can be named from either cell. Boundary edges belong to just one cell. An edge is unclaimed, red or blue. Count each colour around a hexagon: the larger count controls that cell, and a tie leaves it uncontrolled. Initially all edges are unclaimed.\n\nRed begins on cell 1 facing side 1; blue begins on 25 facing side 6. In a skirmish red goes first: claim the facing edge even if blue owns it, turn one side clockwise, then jump r cell numbers ahead. Blue does the same with a counterclockwise turn and a jump of b. Numbers wrap from 25 to 1; a jump preserves facing.\n\nIn a feud the drones stay out of play. Red claims one unclaimed edge, then blue claims one from the resulting position. For each possible edge, first maximise how many additional cells your colony would control, then how many cells the opponent would lose control of. If still tied, use the lowest cell number and then the lowest side number for red. Blue uses the highest cell number and then the highest side number.',
    diagram: 'Cell centres (even rows shifted right)\n 1    2    3    4    5\n    6    7    8    9   10\n11   12   13   14   15\n   16   17   18   19   20\n21   22   23   24   25\n\nSides around a cell\n       6 / \\ 1\n     5 |   | 2\n       4 \\ / 3',
    example: 'Side 2 of cell 1 and side 5 of cell 2 name the same edge. If red owns that edge and every other edge is unclaimed, red controls both cells.',
    parts: {
      b: 'You can draw the final hive or give a red list and a blue list of (cell, side) pairs. List each claimed physical edge once.',
      c: 'Keep one pair of jump sizes fixed throughout a game. Counting stops immediately before the first skirmish in which an edge owned by one colour is taken by the other.'
    }
  },
  '2022-q3': {
    rules: 'A one-way street has the same number of bays as cars. The empty bays are named A, B, C, … from left to right. Cars a, b, c, … arrive in that order. The first character of a preference list gives the bay requested by car a, the second the bay for b, and so on. Each car drives past earlier bays, even empty ones. From its requested bay onward it takes the first vacancy; if none remains, the car leaves. A final arrangement lists the parked cars in bay order, starting at A.',
    example: 'For four bays, BAAC sends a to B, b to A, and c past occupied A and B to C. Car d requests C and takes D. Reading the bays left to right gives bacd.'
  },
  '2023-q1': {
    rules: 'Start the Fibonacci sequence at 1, 2. Each later term is the sum of the previous two. A Zeckendorf expansion writes a positive integer as a sum of distinct terms, with a gap of at least one sequence position between selected terms. Every positive integer has exactly one expansion.',
    example: 'For 19, choose 13. The remainder 6 is 5 + 1, so 19 = 13 + 5 + 1. Between 13 and 5 in the sequence lies 8, and between 5 and 1 lie 2 and 3.'
  },
  '2023-q2': {
    rules: 'Each letter names one piece made of five unit squares. Slide pieces across the grid in their given orientations. A legal arrangement has no overlap and connects the pieces through shared edges. To compare arrangements, ignore the joins and slide one whole arrangement over the other. They match if exactly the same cells are filled. Turning or reflecting a piece or a finished shape changes its orientation.',
    example: 'Two I pieces can sit side by side, aligned at the top, to form a rectangle two columns wide and five rows high. Sliding the entire rectangle one square to the right gives the same layout.',
    diagram: `Fixed pieces, viewed from above. # is a filled cell, . is empty.\nRead each row from left to right and each piece from top to bottom.\n\nF    G    I   L   J   N   M   P   Q   T\n.##  ##.  #   #.  .#  .#  #.  ##  ##  ###\n##.  .##  #   #.  .#  ##  ##  ##  ##  .#.\n.#.  .#.  #   #.  .#  #.  .#  #.  .#  .#.\n          #   ##  ##  #.  .#\n          #\n\nU    V    W    X    Z    S    Y   A\n#.#  #..  #..  .#.  ##.  .##  .#  #.\n###  #..  ##.  ###  .#.  .#.  ##  ##\n     ###  .##  .#.  .##  ##.  .#  #.\n                              .#  #.`,
    parts: {
      b: 'Start with one X and one W. Compare their ten occupied cells with the cells made by another pair of shapes. The join can run through different places in the two arrangements.',
      c: 'III uses three copies of I. LIV uses one L, one I and one V. Pieces only need enough edge contacts to keep the complete arrangement connected.',
      d: 'A hole is an empty region cut off from the unbounded outside. Each unordered pair of piece types counts once if any legal placement makes a hole, including a pair made of two copies of one type.'
    }
  },
  '2023-q3': {
    rules: 'Four pegs have distinct positions. The four balls are numbered 1 to 4 and each peg can hold all four. A move takes the top ball of a nonempty peg and puts it on top of another peg. Ball numbers impose no size restriction. Write stacks from bottom to top and use 0 for an empty peg.',
    example: 'From 21 0 3 4, move ball 1 onto ball 4 to obtain 2 0 3 41. Ball 2 was underneath ball 1 and could only be lifted after that move.',
    parts: {
      b: 'A move specifies its source peg and its destination peg. The order of the labels within each stack is part of the state.',
      c: 'Start with 1 2 3 4. A move can undo the previous move. Count each distinct final arrangement once at the requested move count.',
      d: 'For this part use eight distinct peg positions and eight identical balls. Each peg has its own capacity from 1 to 8 inclusive. A state is the eight stack heights, with each height at most that peg’s capacity and the heights summing to eight.'
    }
  },
  '2024-q1': {
    rules: 'Choose a positive starting integer n. Write n, n + 1, n + 2 and so on in decimal, without spaces or punctuation. Number the digits from 1, including digits on both sides of each join.',
    example: 'Starting at 8 gives 89101112… . The 3rd and 4th digits, 1 and 0, form the number 10. Positions 4 and 5 read 01 across the join between 10 and 11.',
    parts: { b: 'Use n = 1 and stop at digit position 101, even if the final number extends beyond it.', c: 'Use n = 1. A matching substring may begin or end part-way through a number. Give the first and last digit positions of its earliest occurrence.' }
  },
  '2024-q2': {
    rules: 'All lists start at position 1. E is 2, 4, 6, … . O is 1, 3, 5, … . In T, each integer k from 1 upwards appears exactly k times before k + 1 begins. Combining a left list L with a right list R produces C[i] = R[L[R[i]]]. Evaluate bracketed groups first. Within a group, combine the leftmost two lists repeatedly.',
    example: 'To find the first entry of EO, look up O[1] = 1, then E[1] = 2, then O[2] = 3. So EO begins with 3. EOT combines EO with T, whereas E(OT) combines E with the result of OT.',
    parts: { c: 'A shortlist is the ordered prefix of 100,000 values. Two different descriptions can give the same shortlist. Count that prefix once.' }
  },
  '2024-q3': {
    rules: 'Use uppercase letters with values A = 1 through Z = 26. A word’s score is the sum of its letter values. Any nonempty string qualifies provided consecutive letters differ. Words of a given score are ordered alphabetically by their first differing letter.',
    example: 'The words of score 4, in order, are ABA, AC, CA and D. ABA may repeat A because the two copies are separated. BB has the right score but repeats B in adjacent positions.',
    parts: { d: 'Compare the lengths of each neighbouring pair in alphabetical order. Either word may be the longer one.' }
  },
  '2025-q1': {
    rules: 'A positive integer is a palindrome if its ordinary decimal digits are the same in reverse. A palindromic sum represents the target using as few positive palindromes as possible. A summand can appear more than once. Changing the order of the summands does not make a different sum.',
    example: '20 is not itself a palindrome. Since 9 and 11 are palindromes and 9 + 11 = 20, its shortest sum has two terms.',
    parts: { b: 'List every shortest sum here; the tie-breaking rule used to print just one answer in the programming question does not apply.' }
  },
  '2025-q2': {
    rules: 'Number the n-by-n grid by rows, starting with 1 at the top left. A neighbour shares a side. During setup, all squares start empty and red takes square 1. Alternate colours, starting with green. Begin counting just after the square taken on the preceding turn and wrap around from the last position to 1. Count only visits to empty squares, counting a square again on a later circuit if necessary. Green claims the g-th empty square visited and red the r-th. Start a fresh count for each turn; stop when the board is full.\n\nRed then moves first. A haven is a whole side-connected group of occupied squares of either colour. It is safe if all its squares have one colour. A move empties one of your squares and takes an opponent’s neighbouring square. Choose a mixed haven with the fewest opponent squares. Among ties prefer more of your squares, then the haven containing the largest numbered square. In that haven use your lowest numbered square beside an opponent and take its lowest numbered enemy neighbour. Alternate until no move remains; count separate safe havens for each colour.',
    example: 'On a 2-by-2 board with r = 2 and g = 1, red starts on 1 and green claims 2. Red counts 3 then 4 and claims 4. Green claims the only vacancy, 3.',
    diagram: 'Positions for n = 3\n1 2 3\n4 5 6\n7 8 9',
    parts: { d: 'Try hypothetical moves before choosing a mixed haven. Consider every legal move that creates at least one new safe haven for your colour. If any qualify, take the one with the lowest source position, breaking a source tie by the lowest destination. If none qualify, use the usual haven strategy.' }
  },
  '2025-q3': {
    rules: 'Each fuse has a known total burn time from one end. Its rate along its physical length can vary, so distance burned cannot be used as a clock. You can light either or both ends at the start and at any instant when a fuse finishes. You can light several ends together, including the far end of a fuse already burning. From that instant it takes half the remaining one-ended burn time. A fuse cannot be paused or reused. A measurable interval can start at time zero or at a burnout and ends at a burnout; zero is included. Count each duration only once across all choices.',
    example: 'Light both ends of an 8-minute fuse and one end of a 10-minute fuse at the start. After 4 minutes the first fuse ends. Light the other end of the second one: its remaining 6 minutes of one-ended burning now take 3 minutes. You can observe the interval from minute 4 to minute 7.'
  },
  '2026-q1': {
    rules: 'The side length is a power of 5. Divide the board into a 5-by-5 array of equal blocks. Name them A through Y in reading order, starting with A at the top left. Repeat inside each block until reaching individual squares. Join the successive letters, going from the largest block to the smallest. Coordinates use x increasing rightward and y increasing upward; the lower-left square is (1, 1).',
    diagram: 'A B C D E\nF G H I J\nK L M N O\nP Q R S T\nU V W X Y',
    example: 'In a 25-by-25 grid, (7, 22) is in block B: columns 6–10, rows 21–25. Within B it is second from the left and fourth from the top. Its label is BQ.',
    parts: { c: 'Compare all the letters in the two labels, wherever they occur. Only side neighbours on the board count. Count a square once even when several neighbours satisfy the condition.' }
  },
  '2026-q2': {
    rules: 'Alpha and beta each contain one copy of every letter from A up to the same final letter. Orders are written top card first. To encrypt one plaintext letter, rotate both decks together, taking one card from the top to the bottom of each, until alpha shows the plaintext letter. Use zero rotations if it is already showing. Read the ciphertext letter from the top of beta.\n\nBefore processing another letter, take the second card in alpha and reinsert it at the middle position. In beta, first rotate its top card to the bottom; then move the third card of that new order to the middle. Count positions from 1. The middle is position 3 of 5 or 4 of 6: in general it is 1 + floor(n/2) in the finished deck. Preserve the order of all other cards. Continue with the updated decks, reading the word left to right. Each written part specifies or asks for the initial deck order directly.',
    example: 'Start with alpha ABCDEF and beta FEDCBA. To encrypt B, rotate once: the tops are B and E, so write E. Alpha BCDEFA then becomes BDECFA. Beta EDCBAF rotates to DCBAFE, then becomes DCABFE. These orders carry into the next letter.',
    parts: { c: 'Compare candidate ciphertext words from left to right. At the first unequal position the later letter in the alphabet makes a word greater.' }
  },
  '2026-q3': {
    rules: 'Write a positive integer in its usual decimal form with no leading zeroes. Read adjacent digits from left to right. A drop occurs only when the next digit is strictly smaller. Exactly one drop makes the number a raindrop. Equal adjacent digits are allowed and do not count as drops. The list uses ordinary numeric order, so shorter numbers come before longer ones, and equal-length numbers are ordered by their digits.',
    example: '23341 qualifies: the repeated 3 adds no drop, and 4 to 1 is the only decrease. 4102 has two decreases, from 4 to 1 and from 1 to 0.'
  }
};
