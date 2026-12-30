import { reasoningIds } from './reasoning.js';

export const reasoning = [
	{
		id: 'reason-message-strip', questionIds: ['pattern-in-trail'], title: 'One strip, three messages',
		prompt: 'A strip of letters must contain each of `AAB`, `ABC` and `BCC` as a subsequence. To read a message, choose positions from left to right, skipping as many letters as you like. A position may be used again for a different message.\n\nWhat is the shortest possible length? Give one strip of that length and prove why a shorter strip cannot work.',
		answer: 'Five letters suffice. In AABCC, read positions 1, 2, 3 for AAB, then 2, 3, 4 for ABC and 3, 4, 5 for BCC. Any valid strip needs at least two As for AAB, one B and two Cs for BCC. These are five separate positions. Accept any valid five-letter strip with a correct lower bound.'
	},
	{
		id: 'reason-folding-cards', questionIds: ['mirror-split-count'], title: 'Folding a row of cards',
		prompt: 'A row contains distinct numbers. A single card always passes the test. A longer row passes if you can cut it into two nonempty parts so that every number on the left is greater than every number on the right, and both parts pass after you reverse each part separately.\n\nFor example, `3 1 2` passes at the cut `3 | 1 2`. Reversing the right part gives `2 1`, which splits into two single cards.\n\nCan two different first cuts of the same row both pass the full test? Prove your answer for rows of any length.',
		answer: 'No. Suppose the two cuts divide the row into nonempty pieces X, Y and Z in order. The later cut says all of Y is greater than all of Z. At the earlier cut the right part YZ reverses to reversed Z followed by reversed Y. Its first card is smaller than its last, so no cut of this reversed part can put every larger value on the left. That contradicts the earlier cut passing. Accept the symmetric argument using X and Y.'
	},
	{
		id: 'reason-prize-row', questionIds: ['fibonacci-sum'], title: 'Prizes on a shelf',
		prompt: 'The first two prizes on a shelf are worth 2 and 3 points. Each later prize is worth the sum of the previous two, so the row starts `2 3 5 8 13 21`. Each prize can be taken once. You may never take two adjacent prizes.\n\nProve that for every positive integer `n`, the total you can take from the first `n` prizes is strictly less than the value of prize `n + 1`.',
		answer: 'Write P(n) for prize n. For one or two prizes the maxima are 2 and 3, below 3 and 5 respectively. Assume the claim for shorter rows. Skipping prize n gives a total below P(n). Taking it leaves only prizes 1 to n − 2 available, with total below P(n − 1). The combined total is below P(n) + P(n − 1) = P(n + 1). Both cases satisfy the claim. Accept any complete proof.'
	},
	{
		id: 'reason-bid-comparison', questionIds: ['fibonacci-budgets'], title: 'Comparing two bids',
		prompt: 'Each bidder picks tokens from their own row with values `1 2 3 5 8 13 …`. Each later value is the sum of the previous two. Both rows are equally long. Each token may be used once and a bidder may never pick two neighbouring tokens. The bid is the total picked.\n\nThe bidders pick different sets. The auctioneer looks at the largest token picked by just one bidder and declares that bidder the winner. Must that bid always be strictly larger? Prove your answer for any row length.',
		answer: 'Yes. Cancel every common token. If the largest remaining token is F(k), the other bid now uses only smaller tokens. Their greatest possible nonadjacent sum is F(k) − 1 or less. For k = 1 and 2 the maxima are 0 and 1. For k ≥ 3, omitting F(k − 1) gives at most F(k − 1) − 1. Taking it gives at most F(k − 1) + F(k − 2) − 1 = F(k) − 1 by the shorter cases. Thus even this largest possible rival bid falls short. Accept another valid proof of the strict comparison.'
	},
	{
		id: 'reason-stalled-balance', questionIds: ['repayment-rounding'], title: 'A fixed monthly payment',
		prompt: 'A bill starts at a positive whole number of pennies. Each month the shop first adds 12% of the current balance, rounding the increase up to the next whole penny if needed. You then pay 50 pennies, or the whole amount due if it is smaller. There are no other charges.\n\nSuppose the balance after one month is at least as large as at the start of that month. Could these same payments ever clear the bill? Justify your answer, including the case of an unchanged balance.',
		answer: 'No. A positive balance that stays the same or grows means the full 50 pennies were paid and interest was at least 50 pennies. On any balance at least as large, the rounded interest cannot be smaller. The next payment therefore leaves at least that balance again, and this repeats forever. In the equality case every later month is identical.'
	},
	{
		id: 'reason-ring-dispatch', questionIds: ['ring-draft'], title: 'The dispatch dial',
		prompt: 'A dial has positions 1 to 10 clockwise, with 1 after 10. Positions 1, 2, 6 and 7 are blocked. A pointer starts at 8. On each turn it jumps three positions clockwise, counting every position it passes. If it lands on a blocked position, it advances one position at a time clockwise until it reaches an open position. It stays there until the next turn. No positions change.\n\nGive the resting position after each of the first three turns. Show the positions passed during each search for an open position.',
		answer: 'The three resting positions are 3, 8, 3. From 8 the jump lands on 1, then the pointer checks 2 and stops at 3. From 3 the jump lands on 6, then it checks 7 and stops at 8. The third turn repeats the first search through 1, 2 and 3.'
	},
	{
		id: 'reason-stamp-clash', questionIds: ['seal-press-timings'], title: 'Two stamps on one sheet',
		prompt: 'A machine uses a fresh sheet each second. Red stamps one square, then blue stamps one square on that same sheet. If they choose the same square, blue covers red. Red repeats a fixed list of four square names and blue repeats a fixed list of six. Both start at the first name in their list on second 1. There are 20 squares named A through T. Names may repeat.\n\nIf blue ever covers red, what is the latest possible second on which this can first happen? Explain why no later first clash is possible and give two lists attaining your answer.',
		answer: 'Second 12. The pair of positions in the lists repeats after 12 seconds, a common multiple of 4 and 6. Every later clash therefore already occurred in the first 12 seconds. For example, red can use ABCD and blue EFGHID. The only common square is D, stamped at multiples of 4 and 6 respectively, first together at 12. Accept any pair of valid lists whose first clash is at 12.'
	},
	{
		id: 'reason-camera-view', questionIds: ['labelled-cube-walk'], title: 'The rover camera',
		prompt: 'A rover moves on this board. North is up.\n\n```text\nABCD\nEFGH\nIJKL\n```\n\nA move past an edge takes the rover to the opposite end of the same row or column. Its camera prints a square of three rows and three columns centred on the rover, with north at the top. It shows the original letters, including the one under the rover. Positions outside the printed board appear as a dot (`.`).\n\nThe rover starts at E and moves one square west. Give the letter where it stops and draw the three rows printed by the camera.',
		answer: 'The rover stops at H. The rows are CD., GH. and KL. in order. The westward move wraps round the board. All three positions immediately east of the rightmost column are outside the camera’s board and are printed as dots.'
	},
	{
		id: 'reason-tile-swing', questionIds: ['hex-edge-rounds'], title: 'A shared border',
		prompt: 'Two players claim sides of hexagonal tiles. A tile belongs to whoever has more of its six sides. A tie leaves it neutral. Each claimed side stays claimed.\n\nTiles A and B share an unclaimed side. A has two red sides and two blue sides. B has two red sides and three blue sides. Red claims their shared side, adding one red side to each tile.\n\nGive the owner of each tile before and after the move. How many tiles did red gain and how many did blue lose?',
		answer: 'A goes from neutral to red because the counts change from 2–2 to 3–2. B goes from blue to neutral as 2–3 becomes 3–3. Red gains one tile, A. Blue loses one tile, B. The two changes concern different tiles.'
	},
	{
		id: 'reason-window-echo', questionIds: ['relief-cascade'], title: 'Pulses on a wire',
		prompt: 'A wire has stations at every integer position, including negative positions. Initially there is one pulse at position 0 and none anywhere else. Each second every pulse disappears and sends one new pulse to each of its two neighbouring stations. All pulses move simultaneously and can share a station.\n\nA display shows only the numbers of pulses at positions 0, 1 and 2, in that order. Give the three readings after one second and after two seconds. Explain how each pulse at position 0 after two seconds reached it.',
		answer: 'After one second the display is 0 1 0. The two pulses are at −1 and 1. After two seconds the display is 2 0 1. The two routes to 0 are 0 → −1 → 0 and 0 → 1 → 0. Each neighbour also sends one pulse away from 0.'
	},
	{
		id: 'reason-route-log', questionIds: ['fewest-corridors'], title: 'The ferry log',
		prompt: 'Ferries run both ways on the routes A–B, B–C, C–D, B–D and D–E. Each crossing takes one trip. A traveller writes down their starting port and then each port where they arrive, including the destination.\n\nFor a shortest journey from A to E, give the number of trips and the number of entries in the log. Give both numbers again for a shortest journey from C to C. Show each log.',
		answer: 'A to E takes three trips and four entries, A B D E. A must first reach B and E can only be reached from D. B and D are directly connected. C to C takes zero trips, with the single log entry C.'
	}
].map(item => ({ ...item, technique: reasoningIds[item.id] }));
