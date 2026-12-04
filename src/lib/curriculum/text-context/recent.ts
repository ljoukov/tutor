// Context shared by the written follow-ups to each Round One programming question.
export const recentContext: Record<string, { rules: string; example?: string; diagram?: string; parts?: Record<string, string> }> = {
  '2022-q1': {
    rules: 'Give the letters `A` through `Z` values 1 through 26. An encryption pass leaves the first letter unchanged. For every later position, add the value of its **original** letter to the value of the **preceding encrypted** letter. Wrap from 26 to 1, so a sum of 26 gives `Z` and 27 gives `A`. Each further pass uses the previous pass’s result as its starting word.',
    example: '`YCA` becomes `YBC`. Keep `Y`, then add 25 and 3 to get 28, which wraps to `B`. Add that `B` to `A` to get `C`.'
  },
  '2022-q2': {
    rules: 'The hive has 25 numbered hexagons. Touching hexagons share one physical edge, which may be named from either cell. Boundary edges belong to one cell. Initially all edges are unclaimed. A cell belongs to the colour that owns more of its edges. Ties leave the cell uncontrolled.\n\nRed starts on cell 1 facing side 1. Blue starts on cell 25 facing side 6. In a **skirmish**, red acts first and blue second. Each drone claims the edge it faces, even if the other colour owns it. Red turns one side clockwise and jumps `r` cell numbers ahead. Blue turns one side anticlockwise and jumps `b` cell numbers ahead. Numbers wrap from 25 to 1. Jumping preserves the new direction.\n\nIn a **feud**, the drones do not move. Red takes an unclaimed edge, then blue chooses from the resulting board. Apply these priorities in order.\n\n1. Gain control of as many cells as possible.\n2. Take control of as many cells as possible away from the opponent.\n3. For red, choose the lowest cell number, then the lowest side number. For blue, choose the highest cell number, then the highest side number.',
    diagram: 'Cell centres (even rows shifted right)\n 1    2    3    4    5\n    6    7    8    9   10\n11   12   13   14   15\n   16   17   18   19   20\n21   22   23   24   25\n\nSides around a cell\n       6 / \\ 1\n     5 |   | 2\n       4 \\ / 3',
    example: 'Side 2 of cell 1 and side 5 of cell 2 name the same edge. If red owns that edge and every other edge is unclaimed, red controls both cells.',
    parts: {
      b: 'You can draw the final hive or give a red list and a blue list of (cell, side) pairs. List each claimed physical edge once.',
      c: 'Each pair of jump sizes stays fixed throughout a game. Count only skirmishes completed before the first time either colour takes an edge owned by the other.'
    }
  },
  '2022-q3': {
    rules: 'A one-way street has as many bays as cars. Bays are labelled `A`, `B`, `C`, … from left to right. Cars `a`, `b`, `c`, … arrive in that order. A preference list gives one requested bay per car in arrival order.\n\nA car skips every bay before the one it requests and takes the first vacancy from there onwards. If none remains, it leaves without parking. A final arrangement lists the parked cars from left to right.',
    example: 'With four bays, `BAAC` sends `a` to `B` and `b` to `A`. Car `c` asks for `A` but has to take `C`, and `d` asks for `C` but takes `D`. The final order is `bacd`.'
  },
  '2023-q1': {
    rules: 'Start the Fibonacci sequence at `1, 2, 3, 5, 8, 13, …`. Each term after 1 and 2 is the sum of the previous two. A Zeckendorf expansion writes a positive integer as a sum of distinct terms, with at least one unselected position between neighbouring selected terms. Every positive integer has exactly one such expansion.',
    example: 'For 19, choose 13. The remainder 6 is 5 + 1, so 19 = 13 + 5 + 1. Between 13 and 5 in the sequence lies 8, and between 5 and 1 lie 2 and 3.'
  },
  '2023-q2': {
    rules: 'Each letter names a piece made of five unit squares. Slide the pieces across the grid in their given orientations, without rotating or flipping them. A legal arrangement has no overlap and connects the pieces through shared edges.\n\nTwo arrangements count as one shape if they fill the same cells after sliding, even when the joins fall in different places. Shapes related only by a rotation or reflection remain distinct.',
    example: 'Two I pieces can sit side by side, aligned at the top, to form a rectangle two columns wide and five rows high. Sliding the entire rectangle one square to the right gives the same layout.',
    diagram: `Fixed pieces, viewed from above. # is a filled cell, . is empty.\nRead each row from left to right and each piece from top to bottom.\n\nF    G    I   L   J   N   M   P   Q   T\n.##  ##.  #   #.  .#  .#  #.  ##  ##  ###\n##.  .##  #   #.  .#  ##  ##  ##  ##  .#.\n.#.  .#.  #   #.  .#  #.  .#  #.  .#  .#.\n          #   ##  ##  #.  .#\n          #\n\nU    V    W    X    Z    S    Y   A\n#.#  #..  #..  .#.  ##.  .##  .#  #.\n###  #..  ##.  ###  .#.  .#.  ##  ##\n     ###  .##  .#.  .##  ##.  .#  #.\n                              .#  #.`,
    parts: {
      b: 'Start with one X and one W. Compare their ten occupied cells with the cells made by another pair of shapes. The join can run through different places in the two arrangements.',
      c: 'III uses three copies of I. LIV uses one L, one I and one V. Pieces only need enough edge contacts to keep the complete arrangement connected.',
      d: 'A hole is an empty region cut off from the unbounded outside. Each unordered pair of piece types counts once if any legal placement makes a hole, including a pair made of two copies of one type.'
    }
  },
  '2023-q3': {
    rules: 'Four numbered balls sit on four pegs. Each peg can hold all four balls, in any order. A move takes the top ball from one peg and places it on top of another. Peg positions matter. Write each stack from bottom to top and use `0` for an empty peg.',
    example: 'From `21 0 3 4`, move ball 1 onto ball 4 to obtain `2 0 3 41`. Ball 2 was beneath ball 1 and could only be moved after ball 1 was lifted.',
    parts: {
      b: 'A move specifies its source peg and its destination peg. The order of the labels within each stack is part of the state.',
      c: 'Start with 1 2 3 4. A move can undo the previous move. Count each distinct final arrangement once at the requested move count.',
      d: 'For this part use eight distinct peg positions and eight identical balls. Each peg has its own capacity from 1 to 8 inclusive. A state is the eight stack heights, with each height at most that peg’s capacity and the heights summing to eight.'
    }
  },
  '2024-q1': {
    rules: 'Choose a positive starting integer `n`. Write `n`, `n + 1`, `n + 2` and so on in decimal, without separators. Number the resulting digits from 1.',
    example: 'Starting at 8 gives `89101112…`. Positions 3 and 4 contain `10`. Positions 4 and 5 contain `01`, crossing the boundary between 10 and 11.',
    parts: { b: 'Use n = 1 and stop at digit position 101, even if the final number extends beyond it.', c: 'Use n = 1. A matching substring may begin or end part-way through a number. Give the first and last digit positions of its earliest occurrence.' }
  },
  '2024-q2': {
    rules: 'Lists are indexed from 1. Start from three infinite lists.\n\n- `E` lists the positive even numbers, starting at 2.\n- `O` lists the positive odd numbers, starting at 1.\n- `T` lists each positive integer `k` exactly `k` times in a row, starting `1, 2, 2, 3, 3, 3, …`.\n\nCombining a left list `L` with a right list `R` produces the list `C` with `C[i] = R[L[R[i]]]`. Reduce each bracketed group to one list first. Within each group, replace the leftmost two lists with their combination until only one remains.',
    example: 'To find the first entry of `EO`, look up `O[1] = 1`, then `E[1] = 2`, then `O[2] = 3`. So `EO` begins with 3. The description `EOT` combines `EO` with `T`.',
    parts: { c: 'A shortlist is the ordered prefix of 100,000 values. Two different descriptions can give the same shortlist. Count that prefix once.' }
  },
  '2024-q3': {
    rules: 'Give uppercase letters values from `A = 1` to `Z = 26`. A word is any nonempty string of uppercase letters with no equal neighbours. Its score is the sum of its letter values. For a given score, sort words alphabetically by their first differing letter.',
    example: 'The words of score 4, in order, are `ABA`, `AC`, `CA` and `D`. The separated copies of `A` in `ABA` are allowed. The adjacent copies of `B` in `BB` are forbidden.',
    parts: { d: 'Compare the lengths of each neighbouring pair in alphabetical order. Either word may be the longer one.' }
  },
  '2025-q1': {
    rules: 'A positive decimal palindrome reads the same forwards and backwards. A palindromic sum uses as few positive decimal palindromes as possible to make the target. You may repeat a summand, and changing the order of the terms gives the same sum.',
    example: 'The shortest sum for 20 has two terms, since `9 + 11 = 20` and 20 is not a palindrome.',
    parts: { b: 'List every shortest sum here; the tie-breaking rule used to print just one answer in the programming question does not apply.' }
  },
  '2025-q2': {
    rules: 'Number the square grid by rows from top to bottom, starting from 1 and going left to right in each row. All squares start empty. Red takes square 1, then players alternate starting with green. Begin each count just after the previous claim, wrapping back to 1 when needed. Count only visits to empty squares, including repeat visits if you circle back. Green claims the `g`th such square and red the `r`th. Stop setup when the board is full.\n\nA haven is a maximal group of occupied squares connected through shared sides, regardless of colour. A haven is safe if it contains a single colour. Players take turns, starting with red. On a turn, choose a haven containing both colours, applying these priorities in order.\n\n1. Choose the haven with the fewest opponent squares.\n2. Among ties, choose the haven with the most squares of your own.\n3. If still tied, choose the haven containing the highest numbered square.\n\nIn that haven, empty your lowest numbered square with an opponent neighbour and take the lowest numbered of that square’s opponent neighbours. The game ends when all havens are safe.',
    example: 'On a 2 × 2 board with `r = 2` and `g = 1`, red starts on 1 and green claims 2. Red counts 3 then 4 and claims 4. Green claims the only vacancy, 3.',
    diagram: 'Positions for n = 3\n1 2 3\n4 5 6\n7 8 9',
    parts: { d: 'Try hypothetical moves before choosing a mixed haven. Consider every legal move that creates at least one new safe haven for your colour. If any qualify, take the one with the lowest source position, breaking a source tie by the lowest destination. If none qualify, use the usual haven strategy.' }
  },
  '2025-q3': {
    rules: 'Each fuse has a known burn time if lit at one end. Burning from both ends takes half that time, even though the burn rate can vary along the fuse. A fuse cannot be paused or reused.\n\nAt time 0 and whenever any fuse finishes, you can light one or more fresh ends. You can also light the other end of a fuse already burning. That fuse then takes half of its remaining one-ended burn time.\n\nAn interval starts at time 0 or at a burnout, and ends at a burnout. Include the interval of length zero. Count each duration once across all possible lighting choices.',
    example: 'At time 0, light both ends of an 8-minute fuse and one end of a 10-minute fuse. When the first fuse finishes at minute 4, light the second fuse’s other end. It has 6 minutes left from one end, so it finishes 3 minutes later, at minute 7. This measures 3 minutes from one burnout to the other.'
  },
  '2026-q1': {
    rules: 'The square board has a side length of $5^n$ cells. Divide it into a 5 × 5 array of equal blocks. Label them `A` through `Y`, going left to right across each row, from the top row down. Repeat inside each block until you reach individual cells. Read the full label from the largest block to the cell.\n\nCoordinates start at `(1, 1)` in the bottom-left cell. The first coordinate increases to the right and the second increases upwards.',
    diagram: 'A B C D E\nF G H I J\nK L M N O\nP Q R S T\nU V W X Y',
    example: 'In a 25 × 25 grid, `(7, 22)` is in block `B`, which spans columns 6–10 and rows 21–25. Within `B` it is second from the left and fourth from the top, which is `Q`. Its label is `BQ`.',
    parts: { c: 'Compare all the letters in the two labels, wherever they occur. Only side neighbours on the board count. Count a square once even when several neighbours satisfy the condition.' }
  },
  '2026-q2': {
    rules: 'The alpha and beta decks each contain one copy of each letter from `A` through the same final letter. Orders are written top card first. Read the plaintext left to right and process each letter in three steps.\n\n1. Rotate the decks together by moving each top card to the bottom until alpha shows the plaintext letter. If it is already on top, use zero rotations.\n2. Write the top letter of beta as ciphertext.\n3. Move alpha’s second card to the middle. In beta, move the top card to the bottom, then move the third card of the new order to the middle. Preserve the relative order of all other cards in each move.\n\nCount card positions from 1. For a deck of `n` cards, the middle position in the finished deck is `1 + floor(n/2)`. It is position 3 of 5 or 4 of 6.',
    example: 'Start with alpha `ABCDEF` and beta `FEDCBA`. Encrypting `B` takes one rotation. The tops are then `B` and `E`, so write `E`. Move alpha’s second card to turn `BCDEFA` into `BDECFA`. Rotate beta `EDCBAF` to `DCBAFE`, then move its third card to get `DCABFE`. Use these decks for the next letter.',
    parts: { c: 'Compare candidate ciphertext words from left to right. At the first unequal position the later letter in the alphabet makes a word greater.' }
  },
  '2026-q3': {
    rules: 'Write positive integers in decimal with no leading zeroes. A drop is a pair of adjacent digits in which the right digit is strictly smaller than the left digit. A raindrop number has exactly one drop. Equal neighbouring digits do not count as drops. Sort the numbers by their numerical values.',
    example: '`23341` is a raindrop number because 4 to 1 is its only drop. The repeated 3 adds none. `4102` has two drops, from 4 to 1 and from 1 to 0.'
  }
};
