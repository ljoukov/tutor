export const originalFollowups = [
  {
    id: 'reason-flood-fill-bridge', questionIds: ['lc-733-flood-fill'], title: 'Joining four regions',
    prompt: 'A 3 × 3 picture has rows WBW, BWB, WBW. Regions connect through shared edges. Count all the single-colour regions before and after painting the central W black. Explain how changing just one pixel has that effect.',
    answer: 'The nine pixels initially form nine regions. Painting the centre joins the four black neighbours and the centre into one black region. The four white corners stay separate. The new total is five.'
  },
  {
    id: 'reason-decode-across-boundary', questionIds: ['lc-394-decode-string'], title: 'Five letters across a boundary',
    prompt: 'In 12[a3[bc]d], a number repeats the contents of its brackets. Which five letters occupy positions 63 to 67 of the decoded message? Positions start at 1. Show how to find the letters without writing out the full message.',
    answer: 'The answer is cdabc. One outer block is abcbcbcd, eight letters long. Block eight occupies positions 57–64, so positions 63 and 64 are its final c and d. The next block starts with abc.'
  },
  {
    id: 'reason-target-zeroes', questionIds: ['lc-494-target-sum'], title: 'The two zeroes',
    prompt: 'Put either a plus or a minus sign before each entry in 0, 0, 1, 2, 3. Distinct choices of signs count separately. How many choices sum to zero? What happens to the count if you append one more zero?',
    answer: 'Eight choices work. Among the nonzero entries, +1 +2 −3 and −1 −2 +3 are the only possibilities. Each of the two zeroes independently allows either sign, multiplying two possibilities by four. A third zero doubles eight to sixteen.'
  },
  {
    id: 'reason-general-crossing', questionIds: ['cf-144a-arrival-of-the-general'], title: 'One swap does two jobs',
    prompt: 'Seven people stand in height order 4, 1, 1, 6, 8, 8, 3 from left to right. Using swaps of neighbours only, put any tallest person first and any shortest person last. Find the fewest swaps and explain why fewer cannot work.',
    answer: 'Seven. Use the 8 in position 5 and the 1 in position 3. Each needs to move four places. They must pass, and their exchange counts towards both distances once. Moving that 8 to the front then moving that 1 to the back takes four plus three swaps. The other tied choices start farther from their required ends.'
  },
  {
    id: 'reason-two-winning-lines', questionIds: ['lc-1275-tic-tac-toe'], title: 'Two lines on the last move',
    prompt: 'On a 3 × 3 noughts-and-crosses board, A owns all four corners, B owns the four edge middles, and the centre is empty. No one has won. A plays the centre. How many winning lines does A complete? Could the last move of any legal game complete three winning lines for one player?',
    answer: 'A completes both diagonals. Three different winning lines through the final square would need six other squares belonging to A, because two lines meet only at that final square. A can own at most five squares in all, so three simultaneous lines are impossible.'
  },
  {
    id: 'reason-two-moves-largest-gap', questionIds: ['cf-633a-ebony-and-ivory'], title: 'The last unreachable total',
    prompt: 'Starting at zero, every move adds 4 or 7. Find the largest positive total that cannot be reached. Explain why every larger total can be reached, however large it is.',
    answer: '17 is unreachable. Using zero, one or two sevens leaves 17, 10 or 3, none divisible by 4. A third seven exceeds 17. The next four totals are reachable: 18 = 7 + 7 + 4, 19 = 7 + 4 + 4 + 4, 20 = 5 × 4, and 21 = 3 × 7. Adding fours to these covers every integer from 18 upwards.'
  },
  {
    id: 'reason-flips-once', questionIds: ['lc-1284-minimum-flips'], title: 'Can a shortest solution press twice?',
    prompt: 'On a 2 × 3 board, a press toggles one cell and each neighbour sharing an edge with it. A friend claims that clearing a particular starting board takes at least seven presses. Without seeing the board, explain why its minimum cannot be seven or more if it can be cleared.',
    answer: 'Each cell changes according to whether the number of presses affecting it is odd or even. The order of presses is irrelevant. Two presses of the same cell cancel, even if other presses occurred between them. Any solution can therefore be shortened to one with at most one press per cell. There are only six cells.'
  },
  {
    id: 'reason-queue-last-bell', questionIds: ['queue-in-ticks'], title: 'Which ticket finishes last?',
    prompt: 'The queue begins BBBGGG. At each bell every adjacent BG swaps simultaneously, using the queue as it was before the bell. How many bells are needed to reach GGGBBB? Explain why the last green ticket cannot finish one bell earlier.',
    answer: 'Five bells. The queues after successive bells are BBGBGG, BGBGBG, GBGBGB, GGBGBB and GGGBBB. The rightmost G has two green tickets blocking it at first. Its first swap is on bell three. It must cross three blue tickets, and it can cross only one per bell.'
  },
  {
    id: 'reason-subsets-by-length', questionIds: ['lc-90-subsets-ii'], title: 'Six entries, three places',
    prompt: 'You have the entries 1, 1, 1, 2, 2, 3. A selection is determined only by how many of each value it contains. How many different selections are possible in total, including the empty selection? How many contain exactly three entries?',
    answer: 'There are 4 × 3 × 2 = 24 selections. Choose zero to three ones, zero to two twos, and zero or one three. The six selections of length three are 111, 112, 122, 113, 123 and 223.'
  },
  {
    id: 'reason-stair-closed-third', questionIds: ['lc-70-climbing-stairs', 'closed-landing'], title: 'The step every route must cross',
    prompt: 'A staircase runs from landing 0 to landing 8. You may climb one or two steps at a time, and landing 3 is closed. Identify one jump that every valid route must make. Use it to count all routes without listing them.',
    answer: 'Every route must jump from 2 to 4, since that is the only way to cross landing 3 without touching it. There are two ways to reach 2 and five ways to climb the remaining four steps. Any choice before the forced jump can be paired with any choice after it, so there are ten routes.'
  }
];
