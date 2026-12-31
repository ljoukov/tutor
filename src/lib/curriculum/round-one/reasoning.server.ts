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
	},
	{
		id: 'reason-loan-plans', questionIds: ['repayment-rounding'], title: 'Four repayment plans',
		prompt: 'A loan starts at 9 credits. Pick an interest rate of 10% or 25% and a repayment rate of 15% or 40%. Keep both rates fixed. Each month, carry out these steps in order.\n\n1. Add interest at the chosen rate on the current balance, rounding the interest up to a whole credit.\n2. Calculate the repayment at the chosen rate on the new balance and round it up to a whole credit. Pay the larger of this amount and 3 credits, capped at the balance owed.\n\nFor each pair of rates, give the total paid when the loan clears or explain why it never clears. Which pair gives the greatest total among the loans that clear?',
		answer: 'With 10% interest and 15% repayment the payments are 3, 3, 3, 3, 2 for a total of 14. At 10% and 40% they are 4, 3, 3, 3 for 13. At 25% and 15%, adding 3 and paying 3 brings the balance back to 9 each month, so the debt never clears. At 25% and 40% the payments are 5, 4, 3, 3, 3 for 18. The greatest completed total is 18 at 25% interest and 40% repayment.'
	},
	{
		id: 'reason-six-digit-cards', questionIds: ['base-multiplier-catalogue'], title: 'Six digit cards',
		prompt: 'There are six cards, each showing a different digit from 0 to 5. Arrange all six cards in a row to make a six-digit decimal number. The first digit must be nonzero.\n\nList in increasing order every number that ends in `245`. Explain why your list is complete.',
		answer: '103245, 130245, 301245, 310245. The digits 0, 1 and 3 fill the first three positions. Only 1 or 3 can come first. In either case the other two digits can appear in either order, giving exactly four numbers.'
	},
	{
		id: 'reason-luggage-tags', questionIds: ['bag-of-letters-route'], title: 'Luggage tags',
		prompt: 'A luggage tag carries a string of capital letters. One edit adds or removes a single letter. To make a neighbouring tag, make one or two edits and then rearrange the letters in any order. Letters may repeat.\n\nStarting with `TICKET`, give the shortest and longest possible lengths of a neighbouring tag. Give a tag of each length and prove that neither limit can be exceeded.\n\nIs every six-letter tag a possible neighbour? Justify your answer.',
		answer: 'The lengths range from 4 to 8. Each edit changes the length by one and rearranging leaves it unchanged, so at most two letters can be lost or gained. Deleting E and one T gives TICK. Adding E and D gives TICKETED. Some six-letter tags are impossible. For example, ZZZZZZ would need six new Zs. Accept any valid examples and justification.'
	},
	{
		id: 'reason-display-log', questionIds: ['cf-520b-two-buttons'], title: 'The display log',
		prompt: 'A display starts at `1`. Button `A` adds 3, button `D` doubles the displayed number and button `B` subtracts 1. A press is allowed only if its result is between 1 and 16 inclusive. Buttons may be used repeatedly.\n\nA search tries shorter sequences before longer ones. The first time it reaches each new number, it records the previous number and the button used. For example, the record for `4` is `1 A`.\n\nWhen the search first reaches `15`, work backwards from that number. Give the records that lead back to `1`. Write the buttons in the order you would press them and explain why fewer presses cannot work.',
		answer: 'Reading backwards, the records are 15 from 16 by B, 16 from 8 by D, 8 from 4 by D and 4 from 1 by A. The buttons are ADDB, giving 1 → 4 → 8 → 16 → 15. The values first reached in one press are 2 and 4, in two presses 3, 5, 7 and 8, and in three presses 6, 10, 11, 14 and 16. None is 15. Accept any sound proof of minimality.'
	},
	{
		id: 'reason-longest-crossing', questionIds: ['bank-shortest-corridor-counts'], title: 'The longest crossing',
		prompt: 'A gallery has eight rooms, A to H. Its only doors connect A–C, B–C, C–D, C–E, D–F, E–F, F–G and F–H. Each door works both ways. The distance between two rooms is the fewest doors you must pass through to get from one to the other.\n\nWhat is the greatest distance between any two rooms? How many ordered pairs of rooms have that distance? Count `(A, B)` and `(B, A)` separately. Explain both answers.',
		answer: 'The greatest distance is 4 and there are 8 ordered pairs. Rooms C, D, E and F form a square with distances at most 2. Each other room is one door from C or F. Only journeys between the pair A, B and the pair G, H need all four doors. There are 2 × 2 choices going one way and 2 × 2 going the other. Taking the route through D or through E gives the same endpoints.'
	},
	{
		id: 'reason-stamp-drawers', questionIds: ['bounded-packs'], title: 'Four stamp drawers',
		prompt: 'Put six identical stamps into drawers A, B, C and D. A drawer may hold any number of stamps, including zero. Write a dot for each stamp, reading the drawers in order, with a bar between consecutive drawers. For example, `..|.|...|` records two stamps in A, one in B, three in C and none in D.\n\nHow many different records are possible? How many have drawer B empty? Explain your counts, including how a record can show several empty drawers.',
		answer: 'There are 84 records, of which 28 have B empty. Each record contains six dots and three bars, so choose three of nine positions for the bars. Consecutive bars leave the drawer between them empty. A bar at either end leaves the end drawer empty. For B empty, the first two bars must touch. Treat them as one unit, then choose two positions among eight for that unit and the last bar, in that order. This also includes three bars together. Accept equivalent counts.'
	},
	{
		id: 'reason-balanced-crates', questionIds: ['equal-weight-kits'], title: 'Balanced crates',
		prompt: 'A red crate holds exactly two tiles and a blue crate holds exactly three. Every tile weighs 2, 3, 4 or 5 grams. There are unlimited supplies of each weight. The tiles in the red crate must weigh the same in total as those in the blue crate.\n\nWhat are the least and greatest possible weights of the tiles in one crate? How many ways can the two crates be filled altogether? Two fillings are the same if each crate has the same collection of tile weights, regardless of their order. Justify the limits and show your counts for each possible weight.',
		answer: 'The common weight is at least 6 grams because the blue crate holds three tiles, and at most 10 grams because the red crate holds two. Both are possible. For weights 6, 7, 8, 9 and 10 respectively, the red crate has 2, 2, 2, 1 and 1 fillings. The blue crate has 1, 1, 2, 3 and 3. For example, at 9 grams the red tiles are 4 and 5, and the blue choices are (2,2,5), (2,3,4) or (3,3,3). Each red choice goes with every blue choice of equal weight, giving 2 + 2 + 4 + 3 + 3 = 14 fillings.'
	},
	{
		id: 'reason-opening-seat', questionIds: ['ring-draft'], title: 'The captain’s seat',
		prompt: 'Seven players sit clockwise in the order `A B C D E F G`. The captain, C, must leave first. Nobody counts on this turn.\n\nAfter each departure, start at the next player clockwise and count that player as 1. Count clockwise to 4, skipping empty seats but passing a player more than once if necessary. The player counted as 4 leaves.\n\nGive the complete order of departures, including the captain and the last player left.',
		answer: 'C G E D F B A. After C leaves, the first count is D E F G. The next counts are A B D E, F A B D, F A B F and A B A B. Only A remains.'
	},
	{
		id: 'reason-garden-tour', questionIds: ['shuttle-stations'], title: 'Twelve flower beds',
		prompt: 'Each letter marks one flower bed. A sprinkler starts at A.\n\n```text\nABCD\nEFGH\nIJKL\n```\n\nIt repeats the three moves right, down, right. Each move takes it one bed. Moving right from the last column takes it to the first column of the same row. Moving down from the bottom row takes it to the top of the same column.\n\nIt waters the starting bed and every bed it reaches. After how many moves has it first watered all twelve? Name the last new bed and show the route up to that point.',
		answer: '15 moves, with K last. The route, including the start, is A B F G H L I J B C D H E F J K. Every other bed has been visited by move 12 and K first appears at move 15.'
	},
	{
		id: 'reason-first-cables', questionIds: ['bank-signal-tree'], title: 'The first three cables',
		prompt: 'Five stations A to E start available. Read a three-letter code from left to right. For each letter, do the following in order.\n\n1. Find the alphabetically first available station absent from the unread code, including the letter about to be read.\n2. Connect that station to the station named by the current letter. Remove the station found in step 1 and cross out the current letter.\n\nFinally connect the two remaining stations. A cable has no direction.\n\nA photograph taken just after the third cable was fitted shows exactly the cables `AB`, `AD` and `CE`. Which of the codes `ADE`, `AEA`, `EAB` and `AAC` could have produced the photograph? Show the first three cables in fitting order for each code.',
		answer: 'ADE gives AB AD CE, AEA gives AB CE AD, EAB gives CE AD AB and AAC gives AB AD AC. The first three codes work. With AAC, CE is fitted only as the fourth cable, too late for the photograph. Accept either direction for any cable.'
	},
	{
		id: 'reason-box-target', questionIds: ['fence-relay'], title: 'The scoreboard bet',
		prompt: 'There are eight unclaimed boxes. At each bell, either team may claim one or two of the remaining boxes. Once claimed, a box stays with its team. The game ends when every box has been claimed.\n\nRed bets that it will finish with exactly five boxes. The record of the first five bells is `R1 B2 R1 B1 B1`, where `B2` means that Blue claimed two boxes at one bell.\n\nAt which bell did Red’s bet first become impossible? Give both scores then. Show why the bet was still possible one bell earlier, using only the record up to that earlier bell.',
		answer: 'Bell 5, with Red on 2 and Blue on 4. Red could take both remaining boxes and still have only 4. At bell 4 the score was 2 to 3 with three boxes left. Red could then have taken two and one at the next two bells to reach 5.'
	},
	{
		id: 'reason-last-dividers', questionIds: ['fence-relay'], title: 'Five missing dividers',
		prompt: 'Six square boxes form this board.\n\n```text\nA B C\nD E F\n```\n\nAll sides are drawn except the five dividers `AB`, `BE`, `DE`, `EF` and `CF`. Each pair names the side shared by those two boxes.\n\nOn your turn draw one missing divider. You win every box whose fourth side you draw. If you win at least one box, you play again. Otherwise your opponent plays.\n\nWhich dividers could you draw first to win at least one box immediately? Give one sequence in which you win all six boxes before your opponent plays. Name the boxes won at each step.',
		answer: 'AB, DE and CF are the possible first scoring moves, completing A, D and C respectively. One sequence is AB (A), DE (D), CF (C), BE (B), EF (E and F). Each move scores, including the double capture on the last move. Accept any order that awards at least one new box on every move.'
	},
	{
		id: 'reason-gate-vote', questionIds: ['board-claims'], title: 'Two votes for a gate',
		prompt: 'Six rooms form this floor plan, with north at the top.\n\n```text\nA B C\nF E D\n```\n\nA gate between neighbouring rooms has two names. For example, the gate between B and C is `BE` from room B and `CW` from room C. The second letter is the compass direction from that room.\n\nThree gates are tied for a prize. They join A to B, A to F and F to E. Each voter considers both names of every tied gate.\n\n- Red prefers the earliest room letter alphabetically. For the same room, Red prefers directions in the order `S E N W`, best first.\n- Blue prefers the latest room letter alphabetically. For the same room, Blue prefers directions in the order `N W S E`, best first.\n\nGive each voter’s chosen name. Do they vote for the same gate? Explain.',
		answer: 'Red chooses AS and Blue chooses FN. The name pairs are AE and BW, AS and FN, FE and EW. Red prefers AS to AE in room A. Blue prefers FN to FE in room F. Both votes are for the gate joining A and F.'
	},
	{
		id: 'reason-night-shuttle', questionIds: ['rail-switch-log'], title: 'The night shuttle',
		prompt: 'A shuttle starts at A. At every departure a switch sends it to either of the two destinations in the table. The choice can change on every visit. Each trip takes one minute.\n\n```text\nFrom   Possible destinations\nA      B D\nB      C E\nC      F A\nD      E C\nE      A F\nF      D B\n```\n\nList every station at which the shuttle could arrive after exactly 1,000,001 trips, then after exactly 1,000,002 trips. Explain why your lists are complete however the switches are set.',
		answer: 'After 1,000,001 trips the possibilities are C and E. After 1,000,002 they are A and F. From A the first trip has destinations B and D. From either of those the next choices are C and E. Both C and E lead to A or F, and both A and F lead to B or D. Every pair therefore recurs after three trips, with either destination possible. The trip counts leave remainders 2 and 0 on division by 3.'
	},
	{
		id: 'reason-cooling-stones', questionIds: ['drifting-trail'], title: 'Cooling stones',
		prompt: 'A frog starts on stone A. After leaving a stone, it cannot land there on any of its next `L` jumps, counting the jump that leaves the stone as the first. For example, if `L = 2` and the first jump is from A to B, the frog may return to A on jump 3 but not jump 2.\n\nThe frog takes the first permitted destination in its current stone’s row, reading from left to right. If none is permitted it stops.\n\n```text\nFrom   Destinations\nA      B\nB      C\nC      A D\nD      E\nE      B A\n```\n\nFind the greatest positive integer `L` for which the frog jumps forever. Prove that it works and that every larger value fails. Does the frog also jump forever for the value one smaller than your answer? Show its route.',
		answer: 'The maximum is 4. A stone left on jump j is legal again on jump j + L. With L = 4 the frog repeats A B C D E forever. At C the return to A is too soon. At E the return to B is too soon but A is available. The same choices recur on every lap. For L ≥ 5 the frog follows A B C D E and both exits from E are forbidden on jump 5. For L = 3 the route is A B C D E B C A. Now B is available when leaving E, but at the final A its only exit B is still forbidden. The frog stops.'
	},
	{
		id: 'reason-index-cards', questionIds: ['bank-list-expression'], title: 'Three card files',
		prompt: 'Every file is an endless row of numbered cards. Positions start at 1.\n\n- File A contains each positive integer three times in increasing order, starting `1 1 1 2 2 2 3 3 3`.\n- File B contains each positive integer five times in increasing order.\n- To fill position `i` in file C, read the number at position `2i` in B. Use that number as a position in A and copy the number found there.\n\nFor example, position 9 in C uses position 18 in B, which contains 4. Position 4 in A contains 2, so position 9 in C contains 2.\n\nGive the first and last positions in C containing 2027 and the total number of such positions. Explain without writing out the files.',
		answer: 'The first position is 15,196 and the last is 15,202, giving 7 positions. In A the number 2027 occupies positions 6079 through 6081. In B those three numbers together occupy positions 30,391 through 30,405. The even positions in this interval run from 30,392 through 30,404. Dividing their positions by two gives the stated range in C.'
	},
	{
		id: 'reason-colour-permits', questionIds: ['rail-switch-log'], title: 'Four permit checks',
		prompt: 'A driver sets one dial at each of three checkpoints A, B and C before a journey. Each dial has four settings numbered 1 to 4. The settings stay fixed for the whole journey.\n\nThe driver visits A, B, C and then A again. The following settings are accepted at each visit.\n\n```text\nVisit      Accepted settings\nFirst A    1 2 3\nB          1 4\nC          2 3\nSecond A   2 3 4\n```\n\nHow many different triples of dial settings pass the first three checks? How many pass all four? Explain both counts.',
		answer: 'There are 12 triples for the first three checks, from 3 choices at A, 2 at B and 2 at C. Only 8 pass all four. A must keep the same setting on both visits, so it must be 2 or 3. Either works with either setting at B and either at C, giving 2 × 2 × 2.'
	}
].map(item => ({ ...item, technique: reasoningIds[item.id] }));
