import { reasoning } from '../round-one/reasoning.server.js';

export const originalFollowups = [
  ...reasoning,
  {
    id: 'reason-flood-fill-bridge', questionIds: ['lc-733-flood-fill'], title: 'Joining four regions',
    prompt: 'A picture has white pixels (`W`) and black pixels (`B`). Pixels of the same colour belong to one region if they connect through shared sides. Corners alone do not make a connection.\n\n```text\nWBW\nBWB\nWBW\n```\n\nHow many regions are there altogether before and after painting the centre pixel black? Explain why the count changes.',
    answer: 'The nine pixels initially form nine regions. Painting the centre joins the four black neighbours and the centre into one black region. The four white corners stay separate. The new total is five.'
  },
  {
    id: 'reason-hex-edge-aliases', questionIds: ['bank-hex-gate-latches', 'bank-shared-hex-edges'], title: 'Two names, one edge',
    prompt: `Four hexagonal tiles have coordinates \`(0, 0)\`, \`(0, 1)\`, \`(1, 0)\` and \`(1, 1)\`. An edge name is a triple \`(row, column, side)\`. Use these changes to cross a side.

\`\`\`text
Side  Row change  Column change
   0          -1              0
   1          -1             +1
   2           0             +1
   3          +1              0
   4          +1             -1
   5           0             -1
\`\`\`

Two tiles sharing an edge use opposite side numbers: 0 and 3, 1 and 4, or 2 and 5. For example, \`(0, 0, 2)\` and \`(0, 1, 5)\` name the same edge. A border edge has just one name. All edges begin unpainted. A new coat of paint replaces any old colour on that edge.

1. Paint \`(0, 1, 4)\` red.
2. Paint \`(1, 1, 2)\` blue.
3. Paint \`(1, 0, 1)\` blue.
4. Paint \`(1, 0, 0)\` red.

Give the final colours at \`(0, 1, 4)\`, \`(1, 1, 2)\` and \`(0, 0, 3)\`, in that order. How many different edges end up painted? Explain which two instructions name the same edge and which of the three lookups names a border edge.`,
    answer: 'The colours are blue, blue and red. Three different edges are painted. The first and third instructions paint the shared edge named (0, 1, 4) and (1, 0, 1), so the blue coat replaces the red one. The border edge (1, 1, 2) has no other name because the tile to its right is off the board. The lookup (0, 0, 3) reads the red edge painted from its other side, (1, 0, 0).'
  },
  {
    id: 'reason-decode-across-boundary', questionIds: ['lc-394-decode-string'], title: 'Five letters across a boundary',
    prompt: 'An encoded message uses `k[letters]` to mean `k` copies of the letters, joined end to end. For example, `x2[yz]` decodes to `xyzyz`. Decode any brackets inside another pair first.\n\nIn the decoded message for `12[a3[bc]d]`, which five letters occupy positions 63 through 67? Number the letters from 1. Show how to find the five letters without writing out the full message.',
    answer: 'The answer is cdabc. One outer block is abcbcbcd, eight letters long. Block eight occupies positions 57–64, so positions 63 and 64 are its final c and d. The next block starts with abc.'
  },
  {
    id: 'reason-panel-total', questionIds: ['bank-three-state-strip', 'tri-state-panel'], title: 'A panel that cannot be cleared',
    prompt: 'On a 2 × 2 panel, pressing a light advances that light and each light sharing a side with it. A light advances from `0` to `1`, `1` to `2` or `2` to `0`. The panel starts like this.\n\n```text\n02\n00\n```\n\nExplain why no choice of presses can make all four lights zero. If you may set the bottom-left light to a different value before making any presses, which value makes it possible to clear the panel? Give a choice of presses that works.',
    answer: 'Every press advances exactly three lights. Each advance adds 1 to the sum of the displayed values modulo 3, including a wrap from 2 to 0. The sum modulo 3 therefore stays unchanged. The initial sum is 2, so it cannot reach 0. Set the bottom-left light to 1 to make the initial sum 3. Press the top-right light once and the bottom-left light twice. The four values before wrapping are then 3, 3, 3 and 3.'
  },
  {
    id: 'reason-shared-finish', questionIds: ['duet-scheduler', 'clock-intervals'], title: 'Two jobs finish together',
    prompt: 'One worker processes one unit of work per second. Two workers on the same job process two units per second. Workers on different jobs work independently. Mark time zero and each time one or more jobs finish.\n\n- At time zero, start job A (3 units) with two workers, job B (3 units) with one worker and job C (6 units) with two workers.\n- When A finishes, start job D (4 units) with one worker.\n- When both B and C are finished, add a second worker to D.\n\nList the marked times and all distinct lengths from an earlier mark to the last mark, using exact fractions where needed. Explain your answers.',
    answer: 'The marks are 0, 3/2, 3 and 17/4 seconds. A finishes at 3/2. B and C both finish at 3, producing a single mark. D then has run for 3/2 seconds, leaving 5/2 units. Two workers finish those in 5/4 seconds, so D finishes at 17/4. The lengths that end at the final mark are 17/4, 11/4 and 5/4 seconds, measured from 0, 3/2 and 3 respectively.'
  },
  {
    id: 'reason-flat-block-boundary', questionIds: ['bank-lazy-flat-blocks'], title: 'The next printed block',
    prompt: 'A printer writes 750,000,003 copies of `PQR`, then zero copies of `M`, then two copies of `SX`. The words are joined without spaces. Number the letters from 1.\n\nGive the five letters from position 2,250,000,008 through 2,250,000,012, inclusive. Does position 2,250,000,014 exist? Show how you found these answers without writing out the whole message.',
    answer: 'The five letters are QRSXS. The first block is 3 × 750,000,003 = 2,250,000,009 letters long. Its final two letters are Q and R. The zero copies of M contribute no letters. The next block is SXSX, so the first three of its letters complete the requested range. The message ends at position 2,250,000,013, so position 2,250,000,014 does not exist.'
  },
  {
    id: 'reason-nested-large-position', questionIds: ['bank-lazy-flat-blocks', 'nested-lookup'], title: 'A letter and the next marker',
    prompt: 'A message is made of letters and repeated groups. Read the items inside a group in order. `[items]*k` means to append that whole group `k` times. Groups can contain other groups. Commas are separators and never become letters. For example, `[A,[B,C]*2]*3` writes three copies of `ABCBC`.\n\nThe message is `[A,[B,[C,D]*3]*4,E]*500000`. Number its letters from 1. Give the length of one copy of the outermost group, the letter at position 1,000,000, and the position of the first `E` strictly after position 1,000,000. Explain how you found the answers without expanding the whole message.',
    answer: 'One outer copy is 30 letters long. The inner CD repeats contribute six letters, so B followed by those repeats has seven letters. Four copies of that seven-letter group between A and E give 1 + 4 × 7 + 1 = 30. The first 33,333 outer copies end at position 999,990. The requested position is the tenth letter of the next copy. Inside that copy, A is first and the second seven-letter group starts with B at position 9, so C is at position 10. Each outer copy has its only E at position 30, so the first E after the requested position is at 999,990 + 30 = 1,000,020.'
  },
  {
    id: 'reason-target-zeroes', questionIds: ['lc-494-target-sum'], title: 'The two zeroes',
    prompt: 'Choose a plus or minus sign separately for each entry in `0, 0, 1, 2, 3` and add the signed values. Two sign patterns count separately if they differ at any position, even when the entry at that position is zero.\n\nHow many sign patterns give a sum of zero? How many work if you add another zero at the end of the list? Explain both counts.',
    answer: 'Eight choices work. Among the nonzero entries, +1 +2 −3 and −1 −2 +3 are the only possibilities. Each of the two zeroes independently allows either sign, multiplying two possibilities by four. A third zero doubles eight to sixteen.'
  },
  {
    id: 'reason-general-crossing', questionIds: ['cf-144a-arrival-of-the-general'], title: 'One swap does two jobs',
    prompt: 'Seven people are in a line. Their heights from left to right are `4, 1, 1, 6, 8, 8, 3`. One move swaps two people in neighbouring positions. The goal is to get someone of height 8 to the left end and someone of height 1 to the right end.\n\nWhat is the fewest moves needed? Explain why fewer moves cannot work.',
    answer: 'Seven. Use the 8 in position 5 and the 1 in position 3. Each needs to move four places. They must pass, and their exchange counts towards both distances once. Moving that 8 to the front then moving that 1 to the back takes four plus three swaps. The other tied choices start farther from their required ends.'
  },
  {
    id: 'reason-two-winning-lines', questionIds: ['lc-1275-tic-tac-toe'], title: 'Two lines on the last move',
    prompt: 'In noughts and crosses, two players alternate marking empty cells of a 3 × 3 board. A player wins by filling a row, column or diagonal, and play then stops.\n\nPlayer A owns the corners, player B owns the middles of the four edges, and the centre is empty. A plays in the centre.\n\n- How many winning lines does A complete?\n- Could one move complete three winning lines in any legal game? Explain.',
    answer: 'A completes both diagonals. Three different winning lines through the final square would need six other squares belonging to A, because two lines meet only at that final square. A can own at most five squares in all, so three simultaneous lines are impossible.'
  },
  {
    id: 'reason-two-moves-largest-gap', questionIds: ['cf-633a-ebony-and-ivory'], title: 'The last unreachable total',
    prompt: 'Start at zero. On each move, add either 4 or 7 to the current total. You can make as many moves as you like.\n\nWhat is the largest positive integer you cannot reach? Explain why that total is impossible and why every greater integer is reachable.',
    answer: '17 is unreachable. Using zero, one or two sevens leaves 17, 10 or 3, none divisible by 4. A third seven exceeds 17. The next four totals are reachable: 18 = 7 + 7 + 4, 19 = 7 + 4 + 4 + 4, 20 = 5 × 4, and 21 = 3 × 7. Adding fours to these covers every integer from 18 upwards.'
  },
  {
    id: 'reason-flips-once', questionIds: ['lc-1284-minimum-flips'], title: 'Can a shortest solution press twice?',
    prompt: 'Each cell on a 2 × 3 board is on or off. Pressing a cell flips its state and the state of every cell sharing an edge with it. To clear the board, turn all six cells off.\n\nSomeone claims that a starting board can be cleared, but takes at least seven presses to do so. Explain why this is impossible without needing to see the starting board.',
    answer: 'Each cell changes according to whether the number of presses affecting it is odd or even. The order of presses is irrelevant. Two presses of the same cell cancel, even if other presses occurred between them. Any solution can therefore be shortened to one with at most one press per cell. There are only six cells.'
  },
  {
    id: 'reason-queue-last-bell', questionIds: ['queue-in-ticks'], title: 'Which ticket finishes last?',
    prompt: 'Three blue tickets (`B`) and three green tickets (`G`) start in the order `BBBGGG`, from left to right. At each bell, every neighbouring `BG` becomes `GB`. All swaps use the order just before that bell and take effect together.\n\nHow many bells does it take to reach `GGGBBB`? Explain why the initially rightmost green ticket cannot get past all the blue tickets one bell sooner.',
    answer: 'Five bells. The queues after successive bells are BBGBGG, BGBGBG, GBGBGB, GGBGBB and GGGBBB. The rightmost G has two green tickets blocking it at first. Its first swap is on bell three. It must cross three blue tickets, and it can cross only one per bell.'
  },
  {
    id: 'reason-subsets-by-length', questionIds: ['lc-90-subsets-ii'], title: 'Six entries, three places',
    prompt: 'Choose entries from `1, 1, 1, 2, 2, 3`. A selection records only how many copies of each value it contains. For example, picking the first 1 or the second 1 gives the same selection if the remaining entries are the same.\n\n- How many distinct selections are possible, including the empty one?\n- How many of those selections contain exactly three entries?',
    answer: 'There are 4 × 3 × 2 = 24 selections. Choose zero to three ones, zero to two twos, and zero or one three. The six selections of length three are 111, 112, 122, 113, 123 and 223.'
  },
  {
    id: 'reason-stair-closed-third', questionIds: ['lc-70-climbing-stairs', 'closed-landing'], title: 'The step every route must cross',
    prompt: 'Start on stair 0 and finish on stair 8. Each move goes up one or two stairs. You may jump over stair 3, but cannot land on it. Two routes are different if their sequences of moves differ.\n\nWhich jump must every valid route make? Use that jump to calculate the number of routes without listing them all.',
    answer: 'Every route must jump from 2 to 4, since that is the only way to cross landing 3 without touching it. There are two ways to reach 2 and five ways to climb the remaining four steps. Any choice before the forced jump can be paired with any choice after it, so there are ten routes.'
  }
];
