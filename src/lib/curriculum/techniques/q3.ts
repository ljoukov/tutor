import type { Technique } from './types';

export const q3: Technique[] = [
	{
		id: 'q3-digit-bound', skill: 'bounded-counts', title: 'Count numbers under an inclusive limit',
		recognise: 'A long upper bound makes testing every number or code impractical. Earlier choices limit which symbols can follow.',
		method: 'Record the position and whether the prefix still equals the bound. A smaller prefix frees the remaining positions from the bound. Keep the other restrictions, such as the previous digit, a quota or a running remainder. Sum the counts for every allowed next symbol and cache them. For numbers, count shorter lengths separately or distinguish padding from real zeros. For fixed-width codes every symbol counts. For a range starting at L, subtract the count through L − 1.',
		example: 'Count adjacent equalities up to 312. After 31 the next digit is at most 2. After 30 it can reach 9. Padded 007 represents 7, with no adjacent pair.',
		check: 'Which zeros in 0100 count towards an adjacent equality?',
		answer: 'The last two. The first zero is padding, but both zeros after the 1 belong to the number.',
		foundations: ['bank-count-first-mark', 'three-key-counter'],
		practice: [
			'lc-902-digit-set', 'bank-count-stock-labels', 'seven-window', 'bank-count-spaced-lamps',
			'neighbouring-digits', 'bank-count-badge-drops', 'one-rise-numbers', 'bank-count-terminal-parity',
			'bank-count-printed-rolls', 'bank-count-ridge-watches', 'bank-count-front-desk-ledger'
		],
		papers: [[2026, 'abc']]
	},
	{
		id: 'q3-numeric-rank', skill: 'bounded-counts', title: 'Turn a counting function into a lookup',
		recognise: 'You can count qualifying numbers up to any bound. You need the next number or one at a distant rank.',
		method: 'Let F(x) count valid values through x. For the first value strictly above t, seek rank F(t) + 1. For rank k, grow an upper bound until F reaches k, then binary search for the smallest x with F(x) ≥ k.',
		example: 'For positive multiples of 4, F(9) = 2. Rank 3 starts at 12. Values 13, 14 and 15 also have count 3.',
		check: 'Why keep searching left after finding a point with count k?',
		answer: 'The count can stay flat. Only the first point on that plateau is the value that caused the count to increase.',
		foundations: ['lc-902-digit-set', 'one-rise-numbers'],
		practice: ['single-drop-rank', 'balanced-mirrors'],
		papers: [[2026, 'bc'], [2011, 'ac']]
	},
	{
		id: 'q3-prefix-rank', skill: 'rank', title: 'Rank and recover by prefix counts',
		recognise: 'Objects are ordered by their first difference, and the list is too long to write down.',
		method: 'Group entries by the next choice in the stated order. For a known entry, start at 1 and add each earlier group size. To recover rank k, subtract a group of size c only when k > c. Otherwise take that choice and repeat inside it.',
		example: 'If the next choices X, Y and Z have 3, 0 and 5 completions, position 3 stays under X. Position 4 skips X and Y and becomes position 1 under Z.',
		check: 'How can you check a rank calculation without listing the whole ordering?',
		answer: 'Recover the object at that rank and compare it with the original. Also list a tiny case independently to catch a shared indexing error.',
		foundations: ['bank-rank-label-rolls', 'ribbon-block', 'lc-1415-happy-strings'],
		practice: [
			'bank-rank-cupboard-position', 'ribbon-rank', 'ribbon-at-position', 'rank-composition',
			'bank-rank-tool-sequences', 'bank-rank-parcel-decks'
		],
		papers: [[2026, 'bc'], [2024, 'ab'], [2022, 'a'], [2020, 'ab'], [2019, 'd'], [2017, 'c'], [2015, 'ab'], [2014, 'a'], [2011, 'a'], [2009, 'a']]
	},
	{
		id: 'q3-suffix-state', skill: 'count', title: 'Count the ways to finish a prefix',
		recognise: 'Different beginnings can leave exactly the same choices for the rest of a word or sequence.',
		method: 'Record the remaining total or length and the history that limits the next choice, such as the last symbol and its run length. Sum the counts after each legal choice and cache the result. A fully satisfied target has one empty continuation. If the list groups words by score, other entries can be longer than the input word.',
		example: 'A melody has four beats left. Notes last 2 or 3 beats. After a 3 there is 1 beat left and no completion. After a 2, another 2 fits exactly.',
		check: 'With at most two equal notes in a row, can prefixes ending in XY and YY share a count just because they both end in Y?',
		answer: 'No. A further Y is legal after XY and forbidden after YY. Include the current run length in the state.',
		foundations: ['stepping-stones-small', 'lc-70-climbing-stairs', 'workshop-rail', 'closed-landing', 'festival-stalls'],
		practice: ['three-blue-flags', 'roll-call-cards', 'bank-signal-patterns', 'shipping-dividers', 'limited-run-rank', 'word-rank'],
		papers: [[2024, 'abcd'], [2020, 'ab'], [2009, 'ad']]
	},
	{
		id: 'q3-first-end', skill: 'rank', title: 'Choose the first feasible continuation',
		recognise: 'Find the first or last complete entry. A locally legal choice can still leave a dead end.',
		method: 'Visit next symbols in increasing order for the first entry, decreasing order for the last. Take the first choice with at least one completion. Repeat until the target is satisfied.',
		example: 'Tickets worth 9 use X worth 2 and Y worth 5. Sort them alphabetically. XX leaves 5, so XXY comes first. Y leaves 4, so YXX comes last.',
		check: 'For a target of 5, why skip X even though it fits?',
		answer: 'X leaves 3, which cannot be made from 2s and 5s. The whole X group is empty.',
		foundations: ['cf-633a-ebony-and-ivory'],
		practice: ['signal-book-ends', 'museum-placards', 'secret-timetable'],
		papers: [[2026, 'bd'], [2024, 'bd'], [2019, 'd']]
	},
	{
		id: 'q3-adjacent-blocks', skill: 'rank', title: 'Compare neighbours across sorted groups',
		recognise: 'A question asks for the largest gap between consecutive valid entries and how often it occurs.',
		method: 'For each suffix state cache its first and last values, best internal gap and number of ties. Ignore empty groups. Combine internal results with one comparison per join, from the left group’s last entry to the right group’s first. A singleton has no internal pair.',
		example: 'In list order, groups have lengths [2, 5], [], [2, 3]. The internal gaps are 3 and 1. The join from 5 to 2 adds a second gap of 3.',
		check: 'Two singleton groups both have length 4. How many pairs attain the maximum gap?',
		answer: 'One. Their join has gap 0. Neither group contains an internal pair, even though the gap being measured is zero.',
		practice: ['signal-book-ends', 'neighbouring-fanfares'],
		papers: [[2024, 'd']]
	},
	{
		id: 'q3-agreements', skill: 'bounded-counts', title: 'Account for the shared prefix in a pair',
		recognise: 'Two neighbours of the same length must match in exactly a specified number of positions.',
		method: 'Process each length separately. Group valid endings by their next symbol, skipping empty groups. Cache the first and last endings and the number of qualifying pairs. Inside a group, reduce the remaining match count by one for its shared symbol. Between consecutive groups, compare the touching ends position by position. The different group symbols contribute no match. Add the counts inside groups and across joins.',
		example: 'The join from KAX to KBX already has one match in the common K. The suffixes AX and BX match again at X, making two in all.',
		check: 'If exactly one match is allowed, can two entries starting with the same two symbols qualify?',
		answer: 'No. They already have two matches before any later symbols are considered. You can skip internal pairs there while retaining the endpoints for other joins.',
		practice: ['beacon-differences'],
		papers: [[2026, 'd']]
	},
	{
		id: 'q3-event-boundaries', skill: 'event-and-constraints', title: 'Advance to the next change and process ties',
		recognise: 'There are long gaps between events. A decision at a given instant depends on everything that changes then.',
		method: 'Find the next time anything changes. Update the old state for the elapsed time, then collect all changes due at that instant before making a decision. For inclusive integer intervals the first inactive slot is one past the end. If the entire schedule repeats, count the events in one period before skipping whole periods.',
		example: 'Two pumps supply a fountain at 3 and 2 litres per minute. At minute 4 the first stops and a third starts at 1 litre per minute. The first four minutes supplied 20 litres. After both changes the rate is 3, so minute 6 brings the total to 26.',
		check: 'The fountain sounds a warning whenever the supply falls below 3 litres per minute. Does it sound at minute 4?',
		answer: 'No. Processing the stop alone would give a rate of 2, but no time passes at that rate. The new pump starts at the same instant.',
		foundations: ['bank-courtyard-bells', 'booked-slots'],
		practice: [
			'bell-events', 'bank-depot-openings', 'bank-reservoir-readings', 'bank-covered-length',
			'bank-channel-calibration', 'bank-inspection-desk', 'bank-survey-dispatches'
		],
		papers: [[2025, 'ab']]
	},
	{
		id: 'q3-event-jump', skill: 'event-and-constraints', title: 'Branch only when an event occurs',
		recognise: 'Work can start or speed up only at known instants. Several tasks can finish together.',
		method: 'At zero and each finish, choose all starts and upgrades together. Waiting is possible while work continues. Divide each active job’s remaining work by its rate and advance by the smallest of those times. Finish all ties before branching again. With n jobs of integer sizes and rates 1 or 2, there are at most n finishes, so 2ⁿ ticks per unit cover every halving.',
		example: 'A machine has 7 units left at speed 2. Another has 2 at speed 1. After 2 time units the second finishes and the first has 3 units left, taking another 1½ at its current speed.',
		check: 'If two jobs end at the same instant, how many new decision times does that give?',
		answer: 'One. Process both completions before making any choices. Otherwise a branch may use a state that never exists.',
		foundations: ['bank-courtyard-bells', 'bank-reservoir-readings'],
		practice: ['bell-events', 'duet-scheduler'],
		papers: [[2025, 'abc']]
	},
	{
		id: 'q3-event-spans', skill: 'event-and-constraints', title: 'Measure intervals within one schedule',
		recognise: 'An interval may start late, span several events or arise from several schedules.',
		method: 'Keep earlier marks on the current branch, starting with time zero. Each mark is the sum of the gaps so far. Subtracting two marks gives the total of the consecutive gaps between them. Subtract each earlier mark from the newest and put the lengths into one shared set for all schedules with these durations. Include zero only if allowed. When backing up to try a different decision, remove the last mark but keep the lengths already found.',
		example: 'Marks 0, 2, 5 and 9 give a span of 7 from 2 to 9. A mark of 6 on a different branch cannot be combined with 9 from this one.',
		check: 'Can two histories with the same work left always share one visited flag?',
		answer: 'No. Their earlier marks can give different intervals to a future finish. Keep those histories or cache future offsets and combine them with each history separately.',
		foundations: ['bank-neighbouring-shifts', 'bank-radio-window'],
		practice: ['clock-intervals', 'duet-scheduler'],
		papers: [[2025, 'abc']]
	},
	{
		id: 'q3-event-maximum', skill: 'event-and-constraints', title: 'Maximise distinct intervals by varying durations',
		recognise: 'You can choose the job sizes. Counting the intervals for one choice gives a lower bound on the maximum.',
		method: 'Scaling all durations equally preserves every tie, so compare ratios. Write each finish as a formula in the durations. For each possible schedule record the comparisons that make its event order legal. Split the ratios into cases wherever the finish order or equality of two interval formulas changes. Include exact ties. Within a case the same schedules work and the number of distinct intervals is fixed. Test one allowed choice in each case.',
		example: 'A job of size d starts at time a with one worker. A second joins at b, before it finishes. The remaining work is d − (b − a), so it ends at b + (d − b + a) ÷ 2 = (a + b + d) ÷ 2. With a = 0 this finish coincides with a bell at time c exactly when b + d = 2c.',
		check: 'Suppose two bells ring at x and y with 0 < x < y. The marks are 0, x and y. Can changing the ratio increase the number of positive intervals without changing the bell order?',
		answer: 'Yes. The intervals are x, y and y − x. At y = 2x the first and last coincide. On either side of that ratio all three differ. Checking only the order of finishes would miss the tie.',
		practice: ['clock-intervals', 'duet-scheduler'],
		papers: [[2025, 'c']]
	},
	{
		id: 'q3-search-layers', skill: 'shortest-routes', title: 'Find the first round that reaches a goal',
		recognise: 'Every move takes one step. Several starting points or several goals can be equally good.',
		method: 'Start a queue with every starting point at distance zero. For each point at distance d, put its unseen neighbours at the back with distance d + 1. Mark them as soon as they join the queue. Finish a whole layer before breaking ties between goals. For simultaneous removal rounds, queue a newly eligible point for the following round.',
		example: 'A rumour starts with M and N. M tells P and Q, while N tells Q and R. The first round reaches P, Q and R. Both reports of Q belong to round one. If only Q can tell S, the earliest S hears is round two.',
		check: 'If R can also tell S, does that bring S into round one?',
		answer: 'No. Both possible messengers first hear in round one and can pass the rumour on only in round two.',
		foundations: ['workshop-exits', 'next-room-layer', 'lc-841-keys-and-rooms'],
		practice: ['fewest-corridors', 'night-bus', 'nearest-marked-station', 'cf-520b-two-buttons', 'clinic-evacuation', 'bank-orchard-layers'],
		papers: [[2023, 'a'], [2021, 'a'], [2018, 'a'], [2016, 'a'], [2012, 'a'], [2010, 'a'], [2008, 'a']]
	},
	{
		id: 'q3-arrangement', skill: 'shortest-routes', title: 'Search whole arrangements by layers',
		recognise: 'Every move costs one step, and the next legal moves depend on how items are arranged.',
		method: 'Use a string or tuple that preserves order, empty places and unfinished work. Start a breadth-first search at distance zero. Generate each move from the unchanged state. Record a new state when it enters the queue. To show the moves, save its parent and the action, then follow those links backwards and reverse the list.',
		example: 'A tray permits reversing the first two or the last two tiles. CAD reaches ACD and CDA in one move. Both can return to CAD, whose distance stays zero.',
		check: 'If new tiles arrive in a fixed order, when can the queue of unseen tiles be left out of the state?',
		answer: 'When the visible arrangement determines how many arrived and none leave. Its length then determines the entire unused suffix.',
		foundations: ['tray-neighbours', 'fewest-corridors'],
		practice: ['lock-dials', 'tray-slide-distance', 'tray-transfers', 'belt-sort', 'borrowed-pass', 'locker-labels'],
		papers: [[2023, 'a'], [2021, 'ab'], [2018, 'a'], [2010, 'ab'], [2008, 'ac']]
	},
	{
		id: 'q3-exact-steps', skill: 'count', title: 'Count states after exactly k moves',
		recognise: 'The number of moves performed is fixed. A state may have a shorter route as well.',
		method: 'Start with a set containing only the start. Replace it each round with the union of all legal successors. Merge duplicates within that round and allow states to reappear later. For a required minimum of k, use first-visit distances instead.',
		example: 'A token moves one step on the line A–B–C. Starting at A, the sets are {A}, {B}, then {A, C}. Only C needs two moves as a minimum.',
		check: 'Starting at B, how many distinct states are possible after two moves?',
		answer: 'One. Both B–A–B and B–C–B end at B. A permanent visited set would incorrectly discard it.',
		practice: ['shunting-rounds'],
		papers: [[2023, 'c'], [2021, 'b'], [2008, 'b']]
	},
	{
		id: 'q3-shortest-count', skill: 'shortest-routes', title: 'Count shortest operation sequences',
		recognise: 'Several shortest routes can meet before the goal. Different operations may even reach the same neighbour.',
		method: 'Store distance and number of ways. The start has one empty route. For each move from distance d, enqueue a new state once and add the source count whenever the destination distance is d + 1. Finish the whole preceding layer.',
		example: 'Two buttons both take S to U. From U a third button leads to V. If button sequences matter, U has two shortest routes and V inherits both.',
		check: 'What changes when the question counts sequences of visited states instead?',
		answer: 'Merge moves with the same source and destination. Here both button sequences visit S, U, V, so there is one state sequence.',
		foundations: ['fewest-corridors', 'closed-landing'],
		practice: ['bank-shortest-corridor-counts', 'jump-corridor', 'belt-sort', 'ipsc-counting-shortest-sorts'],
		papers: [[2021, 'c']]
	},
	{
		id: 'q3-swap-neighbours', skill: 'shortest-routes', title: 'Check both sides of a proposed swap',
		recognise: 'A pair can change places only when a nearby value satisfies a condition. The legal moves can change after every swap.',
		method: 'Visit each adjacent pair. Compare its smaller and larger values with the entries immediately outside it, checking that each position exists. If either neighbour qualifies, generate the swapped arrangement once. Work from the original row for each trial. When swapping preserves the qualifying neighbour, the reverse move is legal too.',
		example: 'In 4, 1, 7, 3, 5 a pair can swap if an outside neighbour lies strictly between its values. For 7 and 3, the 1 on the left fails but the 5 on the right works. The resulting row 4, 1, 3, 7, 5 can use that same 5 to undo the move.',
		check: 'In the original row can 1 and 7 swap? What about 3 and 5?',
		answer: 'Either 4 or 3 permits the swap of 1 and 7, giving the same move. The pair 3 and 5 has only 7 beside it. The 4 lies between their values but is too far away to count.',
		practice: ['bracket-swaps'],
		papers: [[2018, 'abc']]
	},
	{
		id: 'q3-components', skill: 'shortest-routes', title: 'Choose the right distance statistic',
		recognise: 'A move can be undone. The question changes from a given start to a whole class of mutually reachable states.',
		method: 'A breadth-first search gives the furthest distance from its start. Keep a state at that distance as a witness. For the diameter, maximise over all starts. When every start and finish is tested, count each ordered pair once even if it has several shortest routes. To count classes, start a flood fill at each unseen state. If you can list every equivalent view directly, use the smallest view as a common label for the class.',
		example: 'On A–B–C–D, the furthest point from B is 2 steps away. The diameter is 3. There are two ordered pairs at that distance, A to D and D to A.',
		check: 'Add a separate edge E–F. How many states can you pick so that no two can reach each other?',
		answer: 'Two. Pick one from each connected component. Any third pick shares a component with an earlier pick.',
		foundations: ['display-bracelets'],
		practice: ['bracket-swaps', 'bag-of-letters-route', 'shelf-cycle-distance', 'painted-scraps'],
		papers: [[2018, 'abc'], [2012, 'c'], [2008, 'c']]
	},
	{
		id: 'q3-combine-states', skill: 'count', title: 'Decide what to keep when histories meet',
		recognise: 'Several partial solutions leave the same choices ahead. Discarding a repeat could lose a valid solution or a cheaper route.',
		method: 'Group histories only when every remaining choice works the same way. Add counts for distinct alternatives and multiply counts for independent branches. If two branches share a parent, fix its choice before checking independence. For a best score keep the better score, adding counts on a tie. With unequal move costs a later route can improve a cost, so process an improved state again if necessary.',
		example: 'A player earns points and carries a key. Three routes reach the same gate holding the key, scoring 4, 6 and 6. For the best score, save 6 with two ways. For the number of possible routes, save all three ways. A route without the key belongs in a separate group.',
		check: 'Two different finishes each add 5 points and require the key. What is the best score through this gate and how many routes achieve it?',
		answer: 'The score is 11. Each of the two best arrivals can use either finish, giving four routes. Counting the lower-scoring arrival would give two extra routes that finish on 9.',
		foundations: ['lc-70-climbing-stairs', 'closed-landing', 'reporting-lines', 'signal-forks'],
		practice: [
			'lc-494-target-sum', 'one-blue-plaque', 'bank-divisible-builds', 'branch-sensors',
			'rehearsal-requests', 'cabin-changes'
		],
		papers: [[2024, 'a'], [2021, 'c'], [2020, 'a'], [2017, 'a'], [2009, 'a']]
	},
	{
		id: 'q3-capacities', skill: 'count', title: 'Count occupancies before assigning labels',
		recognise: 'Containers have capacities. The contents might be identical, or the order of labelled items within each container might matter.',
		method: 'For each labelled bin try every permitted occupancy and add the counts for the remaining bins and total. For ordered stacks of distinct items, cut a permutation at those sizes. When inferring unknown capacities from a total, try capacity lists in sorted order.',
		example: 'With two items and capacities 1 and 2, the size patterns are (0, 2) and (1, 1). Each gives two possible stack orders if the items have distinct labels.',
		check: 'Two of five uncapped stacks are occupied. How many top-item transfers to a different stack are possible?',
		answer: 'Eight. Either occupied stack can supply the item and each has four other destinations. With capacities, exclude full destinations.',
		practice: ['bounded-packs', 'tray-transfers'],
		papers: [[2023, 'bd']]
	},
	{
		id: 'q3-fixed-outcome', skill: 'rank', title: 'Recover choices from a fixed final order',
		recognise: 'Each arrival takes the first free spot from a chosen starting point. The final position of every arrival is known.',
		method: 'For a known request list, scan right from each request to the first vacancy. To work backwards from a final order, replay the arrivals into their required spots. Just before each placement, scan left across the occupied run up to the first vacancy or edge. Every start along that run or at the target gives the same next state. Multiply later choice counts to size each prefix group.',
		example: 'On a shelf with spots 2, 3 and 5 occupied, a book destined for spot 4 can start looking at 2, 3 or 4. Starting at 1 would stop too soon.',
		check: 'Why can a request at spot 1 never work for this book, even if another book will occupy 1 later?',
		answer: 'The search stops at the first vacancy at the time of arrival. Later placements cannot change that decision.',
		practice: ['first-parking-list', 'parking-preference-rank'],
		papers: [[2022, 'abd']]
	},
	{
		id: 'q3-single-rise', skill: 'count', title: 'Count final orders with a single two-way choice',
		recognise: 'Items arrive in increasing label order and take the first vacancy at or to the right of their request. Exactly two different request lists must give the same final row.',
		method: 'The product of choice counts is two, so one item has two options and all others have one. A rising adjacent pair means the left spot was already occupied when the right item arrived. There must be just one rise. The spot before that pair, if present, must still be vacant then, or a third option would work.',
		example: 'Choose labels 2 and 4. In the decreasing row 5, 4, 3, 2, 1, move 2 immediately before 4. Now 5, 2, 4, 3, 1 has only one rise. When 4 arrives, it can request spot 2 or 3. Since 5 has yet to arrive, a request for spot 1 would stop too soon.',
		check: 'Why does choosing the rising pair determine the entire row?',
		answer: 'Both sides must decrease. Any item immediately before the pair must be larger than its second member, so every item on the left is larger too. Every item to the right is smaller than the second member. This forces one row per choice of two labels, and each such row works.',
		practice: ['first-parking-list', 'parking-preference-rank', 'studio-bookings'],
		papers: [[2022, 'c']]
	},
	{
		id: 'q3-weighted-count', skill: 'count', title: 'Count exactly k special choices',
		recognise: 'Independent decisions have different numbers of ordinary and special options. You need an exact number of specials.',
		method: 'Start with one way to have zero specials. With a ordinary options and b special ones, use new[j] = a × old[j] + b × old[j − 1]. Impossible indices contribute zero. For example, if c starting requests reach the same spot and requesting that exact spot is special, use a = c − 1 and b = 1.',
		example: 'One flag has 2 plain and 1 striped design. Another has 3 plain and 2 striped designs. Exactly one stripe gives 1 × 3 + 2 × 2 = 7 choices.',
		check: 'What happens if the first flag only comes in a single striped design?',
		answer: 'It already supplies one stripe. The second must be plain, leaving 3 choices.',
		practice: ['studio-bookings', 'parking-preference-rank'],
		papers: [[2022, 'd']]
	},
	{
		id: 'q3-reverse-order', skill: 'enumerate', title: 'Pair objects with a reversible relabelling',
		recognise: 'A written question asks about matching forward and reverse ranks, or whether the names of pieces affect a route.',
		method: 'Find a relabelling that preserves legality and has an inverse. If it reverses list order, rank i goes to N + 1 − i. Equal ranks require a unique middle entry, so N must be odd. Pair unequal partners and check which entries could stay fixed. For moves based only on positions, relabel the entire route, including both endpoints.',
		example: 'Reverse the alphabet A, B, C on words of length two. AC pairs with CA and run lengths stay unchanged. Only BB stays fixed. In general each position must be its own partner. A middle letter exists only for an odd alphabet size, and repeating it must fit the run limit for the full word.',
		check: 'Why can a relabelling prove that shortest distances agree, rather than just giving an upper bound?',
		answer: 'Relabel a shortest route in each direction. A shorter route on either side would map back to a shorter route on the other.',
		practice: ['limited-run-rank', 'shelf-cycle-distance'],
		papers: [[2020, 'c'], [2008, 'd']]
	},
	{
		id: 'q3-relative-order', skill: 'bounded-counts', title: 'Compress unused values by relative order',
		recognise: 'A permutation must avoid a rising subsequence of three. Any unused value will eventually have to appear.',
		method: 'Keep the unused values sorted. A new minimum is safe. Any other choice makes a rising pair and must be the largest unused value, or a later larger one will force a triple. Check the given prefix this way, then cache counts by how many remain and how many lie below the minimum.',
		example: 'Start with 6, 4 from the values 1 through 7. Choosing 5 would force the rising triple 4, 5, 7. Choosing 3 leaves two values below the new minimum. Choosing 7 leaves all three values below 4 available.',
		check: 'When every unused value is below the minimum, should you also add a separate largest-value branch?',
		answer: 'No. The largest unused value is already a new minimum. Counting it again duplicates that entire group.',
		practice: ['no-rising-triple'],
		papers: [[2019, 'abd']]
	},
	{
		id: 'q3-crossing-proof', skill: 'enumerate', title: 'Prove what can cross a join',
		recognise: 'Each piece is valid on its own. Joining two or more pieces might create a forbidden pattern.',
		method: 'Split cases by where the pattern could lie. A consecutive run must touch a boundary to cross it. A subsequence can skip positions. For a characterisation, show both how a violation arises and why the remaining cases are safe.',
		example: 'Lay out three nonempty packs of distinct cards in order of range, low then medium then high. Avoid four rising cards. In 3, 1 | 6, 5, 7 | 9, 8 the middle rise 5, 7 extends on both sides to 1, 5, 7, 9. A rise in the low pack could instead be extended by two later cards, one from each other pack.',
		check: 'What if only the high pack contains a rise? And how do you prove a layout is safe?',
		answer: 'Prepend one low and one medium card to the high pair. Thus every pack must decrease. Conversely, a rising subsequence can take at most one card from each decreasing pack, so four rising cards are impossible.',
		practice: ['no-rising-triple'],
		papers: [[2019, 'c']]
	},
	{
		id: 'q3-group-counts', skill: 'count', title: 'Separate order inside and between groups',
		recognise: 'Items are interchangeable within a group, but handing different groups out in a different order can change the result.',
		method: 'First decide whether swapping two groups changes the answer. For interchangeable groups of distinct items, put the groups in order of their smallest labels to count each partition once. For named recipients with repeatable item types, count one group by choosing each type’s multiplicity. Tabulate the number of groups of each size at the target weight. Add recipients one at a time, multiplying by the ways to fill the new group and summing over its possible sizes. If the common weight is unspecified, add the totals for all feasible weights.',
		example: 'Suppose size 2 has three fillings and size 3 has two. Two recipients taking five items can have sizes (2, 3) or (3, 2), giving 3 × 2 + 2 × 3 = 12 assignments.',
		check: 'If both recipients take size 2, should you multiply the result by two for the order?',
		answer: 'No. The 3 × 3 choices already distinguish the recipients, including the three assignments where their fillings agree.',
		foundations: ['stamp-value-pairs', 'repair-roster'],
		practice: ['lc-90-subsets-ii', 'equal-weight-kits', 'quilt-stacks'],
		papers: [[2017, 'ab']]
	},
	{
		id: 'q3-multiplicity-order', skill: 'rank', title: 'Rank by counts of each type',
		recognise: 'The ordering compares how many of the highest type occur, then the next type, and so on.',
		method: 'Write one count per type in priority order. Try the next count in the specified direction. With r identical items left across t unrestricted types, the number of completions is the number of ways to place t − 1 dividers among r + t − 1 positions.',
		example: 'Fill three places using gold, silver or bronze. With exactly one gold, the remaining counts (silver, bronze) are (2, 0), (1, 1) and (0, 2) in descending silver order.',
		check: 'How many ways can four remaining items be split over three unrestricted types?',
		answer: 'Choose two divider positions among six, giving 15 ways. Adjacent dividers represent a type used zero times.',
		practice: ['bounded-packs', 'ordered-subsets'],
		papers: [[2017, 'c']]
	},
	{
		id: 'q3-generated-edges', skill: 'shortest-routes', title: 'Generate only plausible neighbours',
		recognise: 'A large graph is defined by a short list of allowed differences and a test for valid vertices.',
		method: 'Mark valid vertices in a compact table, using a sieve for primes. In a breadth-first search, try both signs of each allowed offset from the current vertex and enqueue only unseen valid neighbours. For a large undirected graph, search from both ends by complete layers and take the smallest combined distance when the layers meet. To count edges once, try only positive offsets from each vertex.',
		example: 'On open sites 2, 5, 8, 14 with jumps of 3 or 6, site 8 connects to 2, 5 and 14. Only the edge to 14 starts at 8 when listed smaller endpoint first.',
		check: 'A route visits 2, 8, 14. What length should you report?',
		answer: 'It has two moves and three visited sites. Use the unit named in the question, including the start if it counts sites.',
		foundations: ['shelf-pairs'],
		practice: ['prime-gap-pairs', 'jump-corridor'],
		papers: [[2016, 'ac']]
	},
	{
		id: 'q3-simple-paths', skill: 'enumerate', title: 'Visit a vertex once per path',
		recognise: 'All paths without repeated vertices count, even when some take extra moves.',
		method: 'For a small graph, extend the current path to each unused neighbour. Mark a vertex on entry and unmark it on return. Stop at the target. To compare two routes with the same endpoints and vertices, find their first different step. The vertex chosen by one route appears later on the other, so that step gives the other route a shortcut.',
		example: 'With edges S–U, U–T and S–T, the paths S–T and S–U–T both count. The direct edge also proves the longer route cannot be shortest.',
		check: 'Add edges S–V and V–U. Which extra path to T would a permanent visited mark at U lose?',
		answer: 'S–V–U–T. When the earlier branch through S–U has finished, U must be available to a path that has not used it yet.',
		practice: ['one-use-trails'],
		papers: [[2016, 'bd']]
	},
	{
		id: 'q3-multiset', skill: 'rank', title: 'Count permutations with repeated items',
		recognise: 'All items must be used. Exchanging equal copies leaves exactly the same arrangement.',
		method: 'For m items, divide m! by the product of the factorials of the multiplicities. Try each distinct next symbol once. With T orders and c copies of that symbol, its group contains T × c ÷ m orders. Multiply before dividing.',
		example: 'Three red and two blue tiles have 5! ÷ (3! × 2!) = 10 orders. Six start red and four start blue.',
		check: 'After choosing red first, how many completions also start the remaining row with red?',
		answer: 'Three. The remaining counts are two red and two blue, so the next red keeps 6 × 2 ÷ 4 orders.',
		practice: ['museum-placards', 'multiset-lineup'],
		papers: [[2015, 'ab']]
	},
	{
		id: 'q3-length-groups', skill: 'rank', title: 'Group increasing selections by length',
		recognise: 'Symbols must occur in a specified order. Shorter entries come first, even when their first symbol comes later.',
		method: 'Each subset has one permitted order. For length r from n symbols there are n choose r selections. After a choice, count only symbols that follow it. If any nonempty length is valid, each symbol can be in or out, with the empty selection excluded.',
		example: 'In the order Z, A, M, T, the one-symbol entries finish at T. The two-symbol entries begin ZA, ZM, ZT. The supplied order decides the comparison.',
		check: 'How many three-symbol entries start with A?',
		answer: 'One. Only M and T remain eligible after A, and both must be used.',
		foundations: ['bank-rank-three-drawers'],
		practice: ['ordered-subsets', 'bank-rank-microfilm-index'],
		papers: [[2014, 'abcd']]
	},
	{
		id: 'q3-successor', skill: 'rank', title: 'Recognise a change of first symbol',
		recognise: 'Every position changes from one rearrangement to the next. You need to know if that could happen twice in succession.',
		method: 'Changing the first symbol means leaving the last entry of one group and entering the first of the next. The old suffix is in decreasing order and the new one in increasing order, allowing ties. For two such changes in a row, the middle suffix must satisfy both orders.',
		example: 'Using A, B, C and D once, the last order starting B is BDCA and the first starting C is CABD. Only that join crosses between those two groups.',
		check: 'If all the items after the first are identical, can this group have both an earlier and a later group?',
		answer: 'No. The identical suffix gives the group only one entry, but the entire collection then has at most two distinct symbols. There are at most two first-symbol groups. Neither can have a group on both sides.',
		practice: ['multiset-lineup'],
		papers: [[2015, 'c']]
	},
	{
		id: 'q3-complementary-neighbours', skill: 'rank', title: 'Locate a pair that uses the whole alphabet',
		recognise: 'Consecutive increasing selections must use every symbol exactly once between them. They are sorted by length, then alphabetically.',
		method: 'If all lengths occur, consecutive lengths differ by at most one. Use the parity of their sum to decide which lengths to check. At equal lengths, the selection with the smallest symbol must come first. Inspect the last entry starting with that symbol and the first entry after it, then check for gaps or repeats.',
		example: 'With K, M, P, R, S, Z the total length must be six, so the lengths are three and three. The largest triple starting with K is KSZ. The next triple is MPR. Together they use each symbol once.',
		check: 'Why would a pair of lengths two and four fail even if the symbols fit perfectly?',
		answer: 'All the triples lie between the two entries in the list. Their lengths sum to six, but they cannot be neighbours.',
		practice: ['ordered-subsets', 'bank-rank-microfilm-index'],
		papers: [[2014, 'd']]
	},
	{
		id: 'q3-forced-rows', skill: 'event-and-constraints', title: 'Guess one row and force the rest',
		recognise: 'Each press advances a cell and its side neighbours through a cycle. The board is narrow.',
		method: 'Try each first-row press count modulo the cycle length. Once that row is processed, only the press directly below each cell can still correct it. Repeat row by row. At the bottom accept only a row already at the target.',
		example: 'On a panel cycling 0, 1, 2, 3, a processed row reads 3, 0, 2. To finish it at zero the row below must be pressed 1, 0, 2 times.',
		check: 'If the bottom row still has a wrong cell, can a different choice in the middle repair it without changing the first row of presses?',
		answer: 'No. The earliest changed press count would spoil the cell above it. Every lower row is forced once the first row of presses is fixed. Try a different first row and retain the press counts of a successful trial.',
		foundations: ['lc-1284-minimum-flips'],
		practice: ['ring-lights', 'bank-three-state-strip', 'tri-state-panel', 'bank-circular-dial-repair'],
		papers: [[2013, 'a']]
	},
	{
		id: 'q3-press-overlap', skill: 'event-and-constraints', title: 'Track the cells affected by each press',
		recognise: 'The sequence of presses is fixed or short. A forbidden reading might occur before the last press.',
		method: 'List the cells affected by each button, clipping at the boundary. For distinct presses in a fixed order, choose increasing indices. Apply one press at a time and test the restriction immediately. If the second hit on any cell is forbidden, the chosen sets of affected cells must be disjoint.',
		example: 'On a strip cycling 0, 1, 2, 3, a press advances its own cell and each neighbour. From 00000, pressing position 2 gives 11100. Pressing 4 next gives 11211. The two presses both reach position 3.',
		check: 'If two strips differ at position 3, can the same sequence finish with both strips showing zero everywhere?',
		answer: 'No. The two readings at position 3 receive the same total increment modulo four. Their difference remains nonzero, so they cannot finish at the same reading.',
		foundations: ['lc-1284-minimum-flips'],
		practice: ['ring-lights', 'bank-three-state-strip', 'tri-state-panel', 'bank-embroidery-repair'],
		papers: [[2013, 'bcd']]
	},
	{
		id: 'q3-frequency-edge', skill: 'shortest-routes', title: 'Compare bags of letters before searching',
		recognise: 'A move allows free rearrangement plus a limited number of individual insertions or deletions.',
		method: 'Add the absolute differences between letter counts to test one move. Keep distinct objects with identical counts as separate vertices and search by breadth-first layers. A direct neighbour can have at most the target’s letter count plus the edit budget. Divide this bound by the length of the shortest digit spelling to limit how many digits to try.',
		example: 'MINT and TIME share M, I and T. Removing N and adding E costs two changes. Adding the same prefix to both leaves that cost unchanged.',
		check: 'How can routes between single digits prove reachability for longer numbers without introducing a leading zero?',
		answer: 'Show that every nonzero digit can reach one common digit without using zero. Find a separate link from zero for other positions. Change one digit at a time along these routes. All unchanged letters contribute equally on both sides, preserving the edit cost.',
		practice: ['bank-reordered-labels', 'bag-of-letters-route'],
		papers: [[2012, 'abcd']]
	},
	{
		id: 'q3-mirrored-halves', skill: 'count', title: 'Choose the free half and the centre',
		recognise: 'Each position determines its partner at the other end. Odd lengths may force a special centre.',
		method: 'Count complete lengths first. With b independent options per pair and a forced centre when needed, h pairs give b to the power h entries. Within one length write the zero-based rank in base b with exactly h places. Use those digits as indices into the allowed left symbols, then attach the centre if needed and the partners in reverse order.',
		example: 'If opposite digits sum to 12, a left half 34 forces a right half 89. Inserting a middle 6 makes 34689. Removing the middle recovers the shorter object uniquely.',
		check: 'Using each digit in 3, 4, 5, 7, 8, 9 once, how many length-six rows have that property?',
		answer: 'There are 48. Arrange the three complementary pairs in six orders from outside to inside. Independently choose which member of each pair goes on the left, giving eight orientations.',
		practice: ['balanced-mirrors'],
		papers: [[2011, 'abc']]
	},
	{
		id: 'q3-insert-centre', skill: 'count', title: 'Pair even and odd lengths by inserting a centre',
		recognise: 'An odd-length object has a forced middle symbol. Which length has more objects containing that symbol somewhere?',
		method: 'First compare the unrestricted sets. Insert the required centre into each even object and prove that deleting it reverses the operation for every odd object. Then apply the extra condition. To prove a strict difference, exhibit a pair where just one member passes.',
		example: 'Suppose P pairs with R and Q pairs with itself. The even row PQ is invalid because the ends do not match. PR is valid and becomes PQR after inserting Q. Removing the centre gives back PR uniquely.',
		check: 'How do the two-letter rows pair with the three-letter rows? How many rows of each length contain Q?',
		answer: 'PR pairs with PQR, RP with RQP and QQ with QQQ. The two lengths have equal totals before filtering. All three longer rows contain Q, while only QQ passes among the shorter rows.',
		practice: ['balanced-mirrors'],
		papers: [[2011, 'd']]
	},
	{
		id: 'q3-last-move', skill: 'shortest-routes', title: 'Use the stopping rule of a move',
		recognise: 'A transfer continues until its source empties or its destination fills. A target may require several quantities at once.',
		method: 'Store amounts in fixed container order. Transfer the smaller of the available amount and the free space. A fill, empty or maximal transfer always leaves at least one container full or empty. Compare this condition with the target. For equivalent sets, the largest measurable amount fixes the largest capacity. Try distinct smaller capacities among the measurable amounts and compare the full sets reached by each search.',
		example: 'Sending 7 units into a tank holding 3 out of 8 transfers 5 units. The new amounts are 2 and 8, with the destination full.',
		check: 'Two searches can each reach amounts 2 and 4. Does that prove either can reach the tuple (2, 4)?',
		answer: 'No. The amounts could occur in separate states. A simultaneous target has to match a single reachable tuple.',
		practice: ['sealed-jugs'],
		papers: [[2010, 'abcd']]
	},
	{
		id: 'q3-fixed-sum', skill: 'count', title: 'Bound copies and length using a fixed sum',
		recognise: 'A sequence uses positive digits with a fixed total. Questions ask about a sufficient supply or extremes in two different orders.',
		method: 'For each digit d, at most floor(total ÷ d) copies can occur. Check the leftover can be filled, then add the separate maxima for the supply needed. For the smallest numerical value, minimise length then choose the smallest leading digit leaving enough capacity. For the last dictionary entry, take the largest feasible digit at every step.',
		example: 'Using digits 1 to 5 for a total of 13, at most three 4s fit and a 1 fills the gap. Three digits are necessary. A leading 2 leaves 11 for two places, too much.',
		check: 'Which arrangement comes first numerically and which comes last in dictionary order?',
		answer: 'Numerically 355 wins. A leading 3 is the smallest feasible choice and forces both other positions to be 5. Dictionary order favours the largest possible prefix, giving 553. The remainder goes at opposite ends. If the total is a multiple of 5, there is no remainder to place.',
		practice: ['rank-composition', 'bank-rank-ticket-strips'],
		papers: [[2009, 'bc']]
	},
	{
		id: 'q3-palindrome-sum', skill: 'count', title: 'Count symmetric arrangements with a fixed total',
		recognise: 'A row of positive values must read the same backwards. Both odd and even lengths are possible.',
		method: 'Try no centre and each legal single centre separately. Subtract its value from the target, taking zero for no centre. Discard negative or odd remainders. The left half must make half the remainder. Count its ordered arrangements by remaining sum, with one way to make zero. Each choice forces the right half.',
		example: 'With tiles worth 1 or 2 and total 6, no centre leaves 3 per side. The three left halves are 111, 12 and 21. A centre worth 1 leaves an odd remainder.',
		check: 'How many extra rows come from a centre worth 2?',
		answer: 'Two. Each side must total 2, so the left half is 11 or 2. The complete rows are 11211 and 222. These cannot duplicate an even-length row.',
		practice: ['rank-composition', 'balanced-mirrors'],
		papers: [[2009, 'd']]
	},
	{
		id: 'q3-rewrite-count', skill: 'count', title: 'Skip whole branches of a rewrite',
		recognise: 'Every symbol expands simultaneously for many rounds, but only counts in a prefix are needed.',
		method: 'For each symbol and remaining depth, save the expanded length and counts of each symbol. Build them by adding the previous depth’s results for its children. Scan in order, taking whole branches that fit and descending only into the first partial branch.',
		example: 'Under X → YY and Y → YX, two rounds turn X into YXYX and Y into YXYY. For the first five symbols from XY, take the entire YXYX and one Y from the second branch.',
		check: 'If the prefix ends at position 4, which branch must be opened to inspect individual symbols?',
		answer: 'Neither. The first branch has exactly length 4. Its saved counts fill the request and the second branch contributes nothing.',
		practice: ['bank-lazy-flat-blocks', 'rewritten-prefix-counts'],
		papers: [[2007, 'ab']]
	},
	{
		id: 'q3-rewrite-runs', skill: 'enumerate', title: 'Bound a run across replacement boundaries',
		recognise: 'A question asks whether a run of identical letters can ever appear after simultaneous rewriting.',
		method: 'Look at the last round. List all replacements containing the letter. Bound the longest run inside one replacement, then add the longest matching suffix and prefix across a join. This covers every run if no replacement consists entirely of that letter. Otherwise also check runs spanning whole replacements.',
		example: 'Suppose the possible replacements are RRQ, QR and RQR. A single replacement has at most two consecutive Rs. A join can have one R from the left and two from the right, as in QR | RRQ.',
		check: 'Would the same upper bound hold if R alone were an extra replacement?',
		answer: 'No. QR | R | RRQ has four consecutive Rs. The entire middle replacement is part of the run, so inspecting just two neighbouring replacements would miss it.',
		practice: ['rewritten-prefix-counts', 'museum-recording'],
		papers: [[2007, 'c']]
	},
	{
		id: 'q3-preimages', skill: 'enumerate', title: 'Prove ambiguity and check growth',
		recognise: 'Two starting strings must produce the same result, with an extra condition that every nonempty start eventually grows.',
		method: 'Try making one long replacement equal to several short ones joined together. The two starting strings can have different lengths. Check eventual growth from every single symbol. To bound the smallest rules, observe that with one symbol the output length determines the input length, while rules that all emit one symbol can never grow.',
		example: 'Suppose X becomes XXX and Y becomes X. Both X and YYY give XXX in one round. Even a single Y grows after a second round. Now try shortening the longer replacement while keeping both properties.',
		check: 'Would changing the first rule to X → X preserve both requirements?',
		answer: 'No. The two different inputs X and Y still give X, but every replacement has length one, so every starting length stays fixed.',
		practice: ['rewritten-prefix-counts', 'museum-recording'],
		papers: [[2007, 'd']]
	}
];
