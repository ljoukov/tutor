import type { Technique } from './types';

export const q1: Technique[] = [
	{
		id: 'q1-grid-digits', skill: 'integer-rules', title: 'Read a grid address as two numbers',
		recognise: 'Each letter chooses a smaller square. The diagram reads downwards while the vertical coordinate increases upwards.',
		method: 'For a base b, split each zero-based label number into row and column with divmod. Append the column to x and b − 1 − row to y, multiplying each previous value by b first. Add the origin once at the end. To go back, remove the origin and extract exactly one digit per level from each axis, starting at the right.',
		example: 'In a 2 × 2 key with A B above C D, DA means right then left, bottom then top. Its digits are x = 10 and y = 01 in binary. With a one-based origin the coordinates are (3, 2).',
		check: 'In that key, which two-letter address lands at (1, 1)?',
		answer: 'CC. Subtracting the origin gives two zeroes on each axis. Both levels choose the bottom left, including the leading zero level.',
		foundations: ['bank-gallery-tile', 'bank-display-total'],
		practice: ['tile-address'],
		papers: [[2026, 'ab']]
	},
	{
		id: 'q1-grid-borders', skill: 'integer-rules', title: 'Search only the boundaries where a prefix changes',
		recognise: 'A huge grid asks for cells with a neighbour whose address uses an entirely different set of symbols.',
		method: 'Two cells in the same largest block share their first symbol. Visit each pair across an internal boundary between largest blocks, horizontally and vertically. If their full sets of symbols are disjoint, put both coordinates in a set. Its size counts each square once. To find squares with two qualifying neighbours, also tally each coordinate’s occurrences.',
		example: 'Label each 4 × 4 subdivision A to P in reading order. At the bottom right of block A, cell AP touches BM to its right and ED below. Both pairs qualify. Together they put three distinct cells in the set because AP occurs twice.',
		check: 'Can labels AB and CA qualify if all matching positions differ?',
		answer: 'No. Both use A, in different positions. Comparing the letters position by position would accept this pair incorrectly.',
		foundations: ['tile-address'],
		practice: ['tile-frontier'],
		papers: [[2026, 'c']]
	},
	{
		id: 'q1-scan-candidates', skill: 'scan-input', title: 'Decide what to keep as each candidate arrives',
		recognise: 'The question asks for the first match, a count or the best eligible result. A candidate might be a single record, a group or a gap between records.',
		method: 'Decide when a candidate is complete. For a moving group, subtract the departing value and add the incoming one before testing its total. Test each candidate once. Stop at the first match only if the scan order gives it priority. For a count, add one per success. For a best result, start with the first eligible candidate and replace it only when the comparison, including any tie rule, prefers the newcomer.',
		example: 'A team keeps its earliest lap with the fewest errors, ignoring laps over 4 errors. Counts 6, 3, 3, 1 give no leader, then lap 2, still lap 2, then lap 4. Three laps qualified, but only one won.',
		check: 'If lap 4 also had 3 errors, which lap would win? What would replacing the leader on equality do?',
		answer: 'Lap 2 would win because it reached 3 first. Replacing on equality would move the lead to lap 3 and then lap 4.',
		foundations: ['two-baskets', 'score-after-each-round'],
		practice: ['vote-cards', 'bank-first-breach', 'bank-warmest-room', 'bank-shift-audit', 'bank-market-day', 'bank-visitor-badges', 'bank-balanced-load', 'bank-wind-window'],
		papers: [[2025, 'a'], [2018, 'c'], [2012, 'c'], [2008, 'a']]
	},
	{
		id: 'q1-sum-order', skill: 'enumerate', title: 'Minimise the number of terms before breaking ties',
		recognise: 'A total must be built from an allowed set. Repetition is legal, and the smallest then the largest term decide a tie.',
		method: 'Generate the allowed values once and keep a set for lookups. Try one term, then pairs, then triples if needed. Pick terms in nondecreasing order and test the required last term by subtraction. At the first successful length, minimise the first term and then maximise the last. When asked to list every shortest sum, keep all ties before applying either preference.',
		example: 'With allowed values 2, 4, 5, 6 and 8, total 15 has no pair. Its shortest sums are (2, 5, 8), (4, 5, 6) and (5, 5, 5). The first triple wins on its smallest term.',
		check: 'For a fixed total and first term, why does the smallest feasible middle term give the largest final term?',
		answer: 'The remaining two terms have a fixed sum. Decreasing the middle term by one increases the last by one. This also explains why an ascending search can stop at the first valid triple.',
		foundations: ['two-stamps'],
		practice: ['fewest-coins', 'mirror-change'],
		papers: [[2025, 'ab']]
	},
	{
		id: 'q1-reachable-sums', skill: 'enumerate', title: 'Mark all reachable totals in one pass',
		recognise: 'The question switches from constructing one sum to counting the targets that require more terms.',
		method: 'Make a table indexed by total. Mark every permitted pair sum within the limit, including equal terms if allowed. For a shortest-length question mark single values too. Count unmarked targets only after checking that the next length always suffices, or mark that next length separately.',
		example: 'Using 1 and 3 repeatedly, two terms make 2, 4 or 6. Through 6, the singletons add 1 and 3. The only gap, 5, is reached by 1 + 1 + 3.',
		check: 'If exactly two terms are required and zero becomes legal, what extra positive totals can appear?',
		answer: 'Every allowed positive single value can be paired with zero. Mark those values even if no two positive terms reach them.',
		foundations: ['stamp-value-pairs'],
		practice: ['mirror-change'],
		papers: [[2025, 'c'], [2019, 'c']]
	},
	{
		id: 'q1-symbol-positions', skill: 'digits-and-symbols', title: 'Read symbols by position without losing zeroes',
		recognise: 'A digit or letter has a job determined by its position. Even a zero may occupy a place that matters.',
		method: 'Keep the input as text while positions matter. Check which end to count from. If positions start at one and indices start at zero, position p from the left has index p − 1. From the right it has index n − p in a row of length n. Read the original row when moving symbols. Convert individual digits to numbers only when their values are needed.',
		example: 'A printer underlines the third symbol from each end of 00741. Both positions have index 2, so only the 7 is underlined. Reading the whole label as a number first would leave just 741 and change both positions.',
		check: 'Which two symbols would the printer underline on 007418?',
		answer: 'The 7 and the 4. From the left the index stays 2, while from the right it becomes 6 − 3 = 3.',
		foundations: ['display-reading', 'bank-bookends'],
		practice: ['read-the-label', 'bank-split-nameplate', 'shortened-labels', 'bank-entry-seal', 'bank-rotated-serial', 'bank-corrected-stamp'],
		papers: [[2024, 'ab'], [2019, 'a'], [2014, 'a']]
	},
	{
		id: 'q1-stream-offset', skill: 'digits-and-symbols', title: 'Skip blocks of equal-width numbers',
		recognise: 'An index lies far out in a stream of consecutive integers, possibly starting partway through a digit width.',
		method: 'Subtract one from the position. Starting at n of width w, the block before the next power of ten has (10ʷ − n) × w digits. Skip it when the offset is at least that large. Within the final block, divide the offset by w to find how many numbers to skip and which digit to take. For short prefixes, stop at the requested digit even inside a number.',
		example: 'Starting at 97, the first six digits come from 97, 98 and 99. Position 8 has offset 7, then 1 after the skip. It is the second digit of 100.',
		check: 'Which integer supplies position 10 in this stream?',
		answer: '101. Its first digit has offset 9. Removing the six-digit block leaves offset 3, exactly one three-digit number.',
		foundations: ['next-ticket', 'read-the-label'],
		practice: ['sequence-digit'],
		papers: [[2024, 'ab']]
	},
	{
		id: 'q1-stream-match', skill: 'digits-and-symbols', title: 'Locate the first match across number boundaries',
		recognise: 'A digit pattern may cross several consecutive numbers. Writing the stream up to a guaranteed occurrence would take too long.',
		method: 'If the first digit is nonzero, the target itself appears as a whole number. Try each starting width up to the target length and each offset. At offset zero, read the first number directly. Otherwise the visible tail of that number fixes the last digits of its successor. Add one, keeping the same tail width. Match this with the visible start of the successor and try width changes separately. Write out consecutive numbers to verify each candidate. Keep the earliest position in the stream.',
		example: 'Try to fit 834 across three-digit numbers as 8 followed by 34. The next number starts with 34 and must end in 9, so it is 349. The end of 348 and start of 349 give 834. Other alignments still need checking.',
		check: 'Why must a search for 9100 also try a change of width?',
		answer: 'The final 9 of 99 followed by 100 gives a valid match. A rule assuming equal widths on both sides would overlook that boundary.',
		practice: ['stream-fragment', 'first-stream-match'],
		papers: [[2024, 'c']]
	},
	{
		id: 'q1-greedy-terms', skill: 'integer-rules', title: 'Explain why a greedy choice forces a gap',
		recognise: 'A sequence starts at 1, 2 and each later term adds the previous two. A representation must avoid adjacent terms.',
		method: 'Generate terms just beyond the limit, checking whether equality is allowed. Walk downwards, taking the largest term that fits the remainder. The remainder before taking a term is smaller than the next term. After subtraction it is therefore smaller than the preceding term.',
		example: 'For 30, take 21. The remainder 9 is too small for 13, so take 8, leaving 1. The chosen indices are separated.',
		check: 'If the cutoff is 34, does the largest single term change when the bound becomes strict?',
		answer: 'Yes. Allowing equality includes 34. Requiring less than 34 leaves 21 as the largest eligible term.',
		practice: ['fibonacci-sum'],
		papers: [[2023, 'ab']]
	},
	{
		id: 'q1-spaced-picks', skill: 'count', title: 'Remove the compulsory gaps between choices',
		recognise: 'Choose exactly k positions with at least one unused position between neighbours.',
		method: 'Write the chosen indices in increasing order. Subtract 0, 1, 2 and so on from them to remove the required gaps. This gives an ordinary choice of k positions from n − k + 1. Adding the offsets back reverses the operation. Check separately that every allowed selection satisfies any sum limit.',
		example: 'The positions 2, 4, 7 in a row of seven become 2, 3, 5 in a row of five. The shift preserves order and removes exactly two compulsory gaps.',
		check: 'How many ways are there to choose two nonadjacent positions from six?',
		answer: 'Ten. After removing one gap there are five positions, so the count is 5 × 4 ÷ 2. The shifted positions must still be distinct.',
		practice: ['separated-picks', 'fibonacci-budgets'],
		papers: [[2023, 'c']]
	},
	{
		id: 'q1-bounded-picks', skill: 'bounded-counts', title: 'Count representations up to an inclusive bound',
		recognise: 'A range contains billions of values, but each has a short unique representation and a particular term is forbidden.',
		method: 'Express the bound in the same Fibonacci weights, extending them if needed. Scan high to low. Cache counts by position, previous bit, picks left if specified, and whether the prefix still matches the bound. While equal, respect its next bit. Force zero after a one and at every forbidden or unavailable weight. Subtract the count through L − 1 from the count through R, taking negative limits to give zero.',
		example: 'For weights 8, 5, 3, 2, 1 the bound 11 is 10100. Starting 100 leaves a smaller prefix, so 10010 is permitted. Starting 101 keeps the bound tight, so 10101 is too large.',
		check: 'Why is comparing bits from the largest term safe here?',
		answer: 'Before forbidding any weights, the largest nonadjacent sum using lower weights is one less than the next weight. Below 8 we can make 5 + 2 = 7. Below 13 we can take 8, skip 5 and add at most 4, giving 12. Skipping 8 gives at most 7. The pattern repeats and removing choices cannot raise the bound. The highest differing bit decides the order.',
		foundations: ['fibonacci-sum', 'separated-picks'],
		practice: ['fibonacci-budgets'],
		papers: [[2023, 'cd']]
	},
	{
		id: 'q1-modular-updates', skill: 'integer-rules', title: 'Distinguish a running total from a neighbour sum',
		recognise: 'Values wrap around a dial, and the previous entry may already have changed when the next update reads it.',
		method: 'Write one line showing exactly which old or updated value each step reads. Use the remainder after addition or subtraction. For labels 1 through m, map remainder zero to m. A change in update order can change every result after the second entry.',
		example: 'On a dial of size 7, the row 2, 4, 3 gives running totals 2, 6, 2. Using only original neighbours gives 2, 6, 0. The final additions use different left entries.',
		check: 'On a dial labelled 1 to 7, which label follows 5 after two steps? Which label was three steps before 2?',
		answer: '7 and 6. The first sum has remainder zero. For the second, moving back past 1 wraps to 7 and then to 6.',
		foundations: ['score-after-each-round', 'bank-rotating-drawer', 'gaps-between-readings'],
		practice: ['letter-recurrence'],
		papers: [[2022, 'a'], [2011, 'ab']]
	},
	{
		id: 'q1-round-inputs', skill: 'simultaneous-updates', title: 'Use the same starting row for every change in a round',
		recognise: 'Several changes depend on the same entries. A value produced in this round can first affect another calculation in the next round.',
		method: 'Mark the groups that each rule reads, including what happens at the ends. Keep the old row intact. Write results into a fresh row, or collect changes per position if several groups affect it. Switch rows only after every group has been read. When a change spreads one position per round across a long row, track when each position changes to avoid scanning the whole row every round.',
		example: 'Replace each entry except the first by the larger of itself and its left neighbour. From 8, 2, 5, the second entry becomes 8. The third still sees 2 on its left, so the row becomes 8, 8, 5.',
		check: 'What would the same example give if you wrote each result directly into the row from left to right?',
		answer: 'It would give 8, 8, 8. The new second entry would reach the third position a round early.',
		foundations: ['bank-hilltop-readings'],
		practice: ['bank-signal-relay', 'bank-retired-colours', 'bank-ink-proof', 'bank-differential-scores', 'bank-badge-packets', 'bank-thaw-line'],
		papers: [[2022, 'a'], [2020, 'a'], [2017, 'a'], [2014, 'a']]
	},
	{
		id: 'q1-returns', skill: 'repeat-state', title: 'Count states that return after exactly k steps',
		recognise: 'You need a fixed point, the first positive return, or the number of configurations restored after a huge number of identical updates.',
		method: 'Treat the entire configuration as one state. Follow transitions from each unvisited state until a repeat or a known path. On a new cycle, its length d is the first return time of each member. Count its d members exactly when d divides k. States leading into a cycle never return. A fixed point has d = 1.',
		example: 'Suppose A and B swap, C stays put and D moves to C. After six updates A, B and C return to their starts. D does not.',
		check: 'In the same system, how many states return after nine updates?',
		answer: 'Only C. Nine is odd, so the swap is incomplete. D has left its starting point permanently.',
		practice: ['repeating-pairs', 'shuffle-and-split'],
		papers: [[2022, 'bcd']]
	},
	{
		id: 'q1-reversed-splits', skill: 'digits-and-symbols', title: 'Validate both sides of a recursive split',
		recognise: 'A word can be accepted by a cut only if both smaller pieces satisfy the rule after reversal.',
		method: 'Accept the one-letter base case. Try each internal cut. Compare the smallest left letter with the largest right one to enforce strict separation. Reverse each piece separately and require both recursive checks to pass. Cache results by word. For a small list of permutations, apply the same test to each candidate.',
		example: 'In VKT, the cut V | KT passes the order test. The smaller checks are V and TK. Checking KT without reversing it would reject this valid cut.',
		check: 'Can ZYT pass just because both cuts satisfy the letter comparison?',
		answer: 'No. The first cut leaves TY after reversal, and the second leaves YZ. Neither increasing pair can be split as required.',
		practice: ['mirror-split-count'],
		papers: [[2021, 'ab']]
	},
	{
		id: 'q1-end-ranks', skill: 'count', title: 'Carry a first-letter constraint through reversal',
		recognise: 'A recursive word uses every rank once. You must count arrangements starting at a fixed rank without generating every permutation.',
		method: 'Suppose the left ranks must all be higher. The j letters on the right are then the lowest j ranks. An initial rank r must exceed j and becomes the last rank r − j of the reversed left piece. A final rank becomes the first rank of the reversed right piece. Multiply the two counts and sum over cuts. Cache by size and required ends. If low ranks go left, exchange the rank ranges.',
		example: 'For ranks 1 to 6 and right size 2, the left ranks are 3 to 6. If the whole word begins with rank 5, the reversed left piece must end at local rank 3.',
		check: 'Why can two different cuts never both give valid decompositions under this rule?',
		answer: 'If two cuts separate higher ranks from lower ones, the suffix after the earlier cut has a higher block followed by a lower one. Reversing it puts every low rank before every high rank, so it has no valid cut.',
		foundations: ['mirror-split-count'],
		practice: ['prefix-parades'],
		papers: [[2021, 'bc']]
	},
	{
		id: 'q1-runs', skill: 'scan-input', title: 'Rewrite complete runs before scanning again',
		recognise: 'A whole run becomes its length followed by its symbol, and the output is read again next round.',
		method: 'Keep extending the current run while the symbol agrees. Emit its count in the requested notation and one symbol when the run ends. Flush the final run too. Join the pieces before starting the next pass, since previously separate pieces may now touch.',
		example: 'With decimal counts, 2221 has runs 222 and 1. The pieces are 32 and 11, making 3211. On the next pass the two final ones form a single run.',
		check: 'If the input has twelve copies of X, how many runs and how many output characters does decimal counting give?',
		answer: 'One run and three characters. The whole count 12 is written before X. Splitting it into shorter runs changes the rule.',
		foundations: ['stone-removals', 'longest-run'],
		practice: ['look-and-say', 'roman-run-counts'],
		papers: [[2020, 'a']]
	},
	{
		id: 'q1-canonical', skill: 'digits-and-symbols', title: 'Separate valid spellings from distinct outputs',
		recognise: 'Every starting word has a standard spelling. A rewrite can create a nonstandard word or give two inputs the same result.',
		method: 'Generate every standard starting word once. For Roman notation, use descending values including all six subtractive pairs. Store the words in a set. Test each rewritten word for membership and record the successful outputs if a list is requested. Count qualifying inputs individually. For distinct results, collect all rewritten words in a separate set.',
		example: 'A toy catalogue contains A, AB and BA. A machine returns the first letter, so its outputs are A, A and B. Two inputs give a catalogue word, while the set of all outputs is {A, B}.',
		check: 'If the machine now returns A for every input, how do the counts change?',
		answer: 'All three inputs give a valid spelling, but only one distinct output remains. Discarding duplicates before the membership count would lose two inputs.',
		foundations: ['bank-roman-label'],
		practice: ['roman-run-counts'],
		papers: [[2020, 'abc']]
	},
	{
		id: 'q1-mirror-step', skill: 'digits-and-symbols', title: 'Construct the next palindrome from its left half',
		recognise: 'The input has many digits and the answer must be strictly larger, even when the input already reads the same backwards.',
		method: 'Copy the left half, including an odd centre, and reflect it without doubling the centre. Compare equal-length strings. If the result is too small or equal, increment the saved prefix and reflect again. For an all-nine input, put a 1 at each end of a number one digit longer, with zeroes between.',
		example: 'For 47974 the first reflection gives the input itself. Prefix 479 becomes 480, so the next palindrome is 48084.',
		check: 'Would incrementing the prefix immediately work for 47012?',
		answer: 'No. Its first reflection, 47074, is already greater. Raising the prefix would skip it.',
		foundations: ['counter-wheels', 'mirror-prefix'],
		practice: ['next-mirror'],
		papers: [[2025, 'a'], [2019, 'a']]
	},
	{
		id: 'q1-mirror-gap', skill: 'digits-and-symbols', title: 'Bound the jump between successive palindromes',
		recognise: 'The largest difference is needed across many digit lengths, including carries and changes of width.',
		method: 'If the mirrored suffix has k digits, incrementing the prefix adds 10ᵏ before the suffix changes. At odd widths, a centre change alone leaves the suffix fixed. When a carry crosses the centre, or at even widths, the last digit being mirrored rises by one or resets from 9 to 0. The first case adds one leading unit to the suffix. A reset makes the suffix smaller. Check width changes separately.',
		example: 'At eight digits, 23666632 → 23677632 adds 10000 + 1000. For 23699632 → 23700732 the suffix drops from 9632 to 0732, leaving a jump of 1100. At seven digits, 2369632 → 2370732 carries past the centre and adds 1000 + 100.',
		check: 'Can changing from eight digits to nine produce a larger jump than 11000?',
		answer: 'No. The only such transition is 99999999 → 100000001, a jump of 2. The same boundary argument works at every width.',
		foundations: ['counter-wheels'],
		practice: ['next-mirror'],
		papers: [[2019, 'b']]
	},
	{
		id: 'q1-payment-order', skill: 'integer-rules', title: 'Round each payment step in whole units',
		recognise: 'A share or charge must be a whole number of pennies. Rounding can change the amount available for the next step.',
		method: 'Work in whole pennies. For a fraction p/q of a nonnegative amount x, divide x × p by q. Keep the remainder to compare shares with the same denominator. To round upwards, add one penny if the remainder is positive. For p percent this gives (x × p + 99) // 100. Add the rounded charge first. Compute the rounded percentage payment from that new amount, apply the minimum, then cap it at the outstanding balance. Track the sum paid and the payment count separately.',
		example: 'A balance of 41 with a 10% charge grows by 5 to 46. A 25% payment rounds up to 12. With a minimum of 10 that leaves 34.',
		check: 'If a later balance after charges is 7 and the minimum is 10, how much goes into the total paid?',
		answer: 'Only 7. The account closes at zero and that final payment still counts as one instalment.',
		foundations: ['packing-trays', 'bank-delivery-brackets', 'square-flooring'],
		practice: ['bank-service-charge', 'bank-exchange-vouchers', 'repayment-rounding', 'bank-club-budget'],
		papers: [[2018, 'ab']]
	},
	{
		id: 'q1-payoff', skill: 'integer-rules', title: 'Reject rate pairs that never clear a balance',
		recognise: 'A simulation is guaranteed to finish for the supplied input, but a follow-up asks for the best choice across all rates.',
		method: 'Check that the next balance never decreases when its starting balance increases. For a payment rate up to 100%, each extra unit of gross balance raises the rounded payment by at most one. A minimum payment and a cap preserve this property. If one step leaves a positive balance unchanged or larger, later steps cannot clear it. Discard that rate pair and compare only completed runs.',
		example: 'With a balance of 40, a 25% charge adds 10. Paying 20% of 50 returns the balance to 40 if the minimum is at most 10. Repeating this month cannot finish.',
		check: 'Why is a fixed limit of 100 months a poor substitute for this test?',
		answer: 'A valid run can still be dropping slowly after 100 months. The comparison of consecutive balances rules out precisely the stalled or growing runs under the stated monotonicity condition.',
		practice: ['repayment-rounding'],
		papers: [[2018, 'c']]
	},
	{
		id: 'q1-adjacent', skill: 'simultaneous-updates', title: 'Read overlapping pairs from a single row',
		recognise: 'Each adjacent pair makes one new entry, so a middle value contributes to two different outputs.',
		method: 'Build a fresh row by combining positions i and i + 1 for each possible i. Replace the old row only when the pass is complete. Check that a row of length n produces n − 1 outputs and a single entry needs no pass.',
		example: 'Using absolute differences, 6, 2, 9 gives 4, 7 and then 3. Both first-round differences use the original 2.',
		check: 'What happens if you take disjoint pairs from 4, 1, 6, 8?',
		answer: 'You get 3 and 2 but lose the middle difference 5. All three outputs, 3, 5, 2, are needed for the next round.',
		practice: ['gaps-between-readings', 'last-two-digits', 'adjacent-colours'],
		papers: [[2017, 'a']]
	},
	{
		id: 'q1-rebuild-row', skill: 'simultaneous-updates', title: 'Rebuild a row from one known entry',
		recognise: 'You know the result of combining two inputs. Either input, together with that result, determines the other.',
		method: 'Given the complete shorter row, start at a known entry of the longer one and solve for its neighbours in both directions. If no entry is supplied, try each possible first value. To prove uniqueness across several rows, start at the fully known shortest row and repeat the forced extension.',
		example: 'With pair sums modulo 5, outputs 1, 4 and a known middle input 3 force left input 3 and right input 1. The checks are 3 + 3 ≡ 1 and 3 + 1 ≡ 4.',
		check: 'If the middle input were unknown, how many rows of three would give the same two outputs?',
		answer: 'Five. Any of the five middle values forces exactly one left and one right value. Different middle values give different rows.',
		foundations: ['adjacent-colours'],
		practice: ['ring-lights'],
		papers: [[2017, 'bc']]
	},
	{
		id: 'q1-influence', skill: 'simultaneous-updates', title: 'Track which starting positions affect the final value',
		recognise: 'You need a statement about every possible starting row under a linear pair rule.',
		method: 'Represent the symbols by residues and check the pair formula for equal and unequal inputs. Start the final value with weight 1 and work backwards. Each weight contributes to both parents according to the formula. Add overlapping contributions modulo the base. A zero weight means the corresponding input cannot affect the final result.',
		example: 'With pair addition modulo 2, one step back gives weights 1, 1. The next step gives 1, 2, 1, which becomes 1, 0, 1. The middle input cancels.',
		check: 'For the same rule, do all interior positions cancel one step further back?',
		answer: 'No. The row 1, 0, 1 sends contributions to give 1, 1, 1, 1. Each of the four starting bits now matters.',
		foundations: ['adjacent-colours'],
		practice: ['apex-switches'],
		papers: [[2017, 'd']]
	},
	{
		id: 'q1-ternary-weights', skill: 'simultaneous-updates', title: 'Count weights without building a huge triangle',
		recognise: 'Each pair contributes the negative of its sum modulo 3, and even one full row is too large to store.',
		method: 'A row of length n needs t = n − 1 rounds. Each round adds neighbouring weights and flips their sign. This gives the coefficients of (1 + x) to power t, negated for odd t. Modulo 3, cubing 1 + x leaves 1 + x³. Read t in base three. Digits 0, 1 and 2 contribute coefficient lists [1], [1, 1] and [1, 2, 1]. Multiply choices across digits and tally products 1 and 2 modulo 3. Swap the totals for odd t. All other positions have weight zero.',
		example: 'For six rounds, 6 is 20 in base three. Only powers 0, 3 and 6 occur, with weights 1, 2 and 1. The other four positions have no influence.',
		check: 'If there are a products equal to 1 and b equal to 2, what does another digit 2 do to the counts?',
		answer: 'Before the final sign change, the counts become 2a + b and a + 2b. The two local ones preserve each product. The middle factor of 2 swaps 1 and 2 because 2 × 2 leaves remainder 1.',
		practice: ['apex-switches'],
		papers: [[2017, 'd']]
	},
	{
		id: 'q1-mediants', skill: 'integer-rules', title: 'Walk between exact fraction bounds',
		recognise: 'Each turn remembers the fraction just visited on that side. A bound can even have denominator zero.',
		method: 'Store each bound as two integers, initially 0/1 and 1/0. Their mediant adds the numerators and adds the denominators. On a left move set the upper bound to the mediant, and on a right move set the lower bound to it. Recompute after the final move. For a target fraction, compare by cross multiplication to choose the next direction.',
		example: 'From 1/1 a right move gives bounds 1/1 and 1/0. The new middle is 2/1. For target 5/3, the comparison 5 × 1 < 2 × 3 sends the next move left.',
		check: 'How do you add two actual fractions before looking for their path?',
		answer: 'Use ordinary addition, (a × d + b × c)/(b × d) for a/b and c/d. Taking the mediant of 1/2 and 1/3 would give 2/5 instead of their sum 5/6.',
		practice: ['fraction-walk'],
		papers: [[2016, 'ab']]
	},
	{
		id: 'q1-path-runs', skill: 'integer-rules', title: 'Prove a pattern for an arbitrary number of turns',
		recognise: 'The same move repeats many times, or a question asks whether any finite path can leave an allowed range.',
		method: 'With repeated turns, one bound stays fixed and the current fraction adds that pair once per step. Write a formula after k steps and verify the next step. Solve for k from a changing component, then check the other component too. For an invariant, test both starting bounds and show how either update preserves it.',
		example: 'If a moving pair starts at (2, 3) and keeps adding (1, 2), after k additions it is (2 + k, 3 + 2k). One more addition gives exactly the formula for k + 1.',
		check: 'If both starting numerators are even, can any sequence of these updates make an odd numerator?',
		answer: 'No. Each new numerator adds two even numbers and the unchanged numerator remains even. This reasoning applies again after every step.',
		practice: ['fraction-walk'],
		papers: [[2016, 'cd']]
	},
	{
		id: 'q1-blocks', skill: 'digits-and-symbols', title: 'Reverse the order of blocks while preserving their text',
		recognise: 'Several ways to cut a word can produce a symmetric list, even if the letters within a block have no symmetry.',
		method: 'For a short word, try every nonempty subset of its internal gaps as cuts. Compare the resulting list with the list in reverse order. For larger words, match equal outer blocks and cache counts for the interior. An empty centre adds zero blocks and a whole nonempty centre adds one. Exclude the unsplit original word when the minimum is two blocks.',
		example: 'In PQ | R | PQ, reversing the block list leaves it unchanged. Reversing the letters of each PQ would test a different property.',
		check: 'Why can four or more symmetric blocks always be regrouped as three? What is special about a split into two?',
		answer: 'Keep the identical outside blocks and join everything between them into one nonempty centre. Two blocks leave no interior to join. They must be identical, so the total length is twice a block length and the cut can only be at the midpoint.',
		practice: ['symmetric-fragments'],
		papers: [[2015, 'abc']]
	},
	{
		id: 'q1-sieve', skill: 'simultaneous-updates', title: 'Delete by current position and preserve order',
		recognise: 'A surviving value sets the next step size, but the deletions count positions in the current list.',
		method: 'Choose the step before the round. Read the list with positions starting at one and keep entries whose positions are not multiples of the step. For increasing steps, a step larger than the remaining list length ends all changes to this prefix. Extend the starting range and rerun if you still need an upper neighbour.',
		example: 'Removing every fourth position from 2, 4, 6, 8, 10, 12 removes only 8. Removing multiples of four would also delete 4 and 12.',
		check: 'If you next remove every third position, does 10 survive?',
		answer: 'Yes. After the first round the list is 2, 4, 6, 10, 12. The third position holds 6, and 10 has moved to fourth.',
		foundations: ['bank-split-nameplate', 'bank-retired-colours'],
		practice: ['position-sieve'],
		papers: [[2014, 'ab']]
	},
	{
		id: 'q1-neighbours', skill: 'count', title: 'Count strict-neighbour answers by gaps',
		recognise: 'Many consecutive queries ask for the closest surviving values strictly on either side. Only the number of distinct pairs matters.',
		method: 'Every query strictly between consecutive survivors gives the same pair. If survivors all have the same parity, each gap contains an integer. A query equal to a survivor skips it, giving a pair two places apart. Count the gaps and the survivor queries separately.',
		example: 'With survivors 2, 6, 8, 12, 14, queries 3 to 5 all give (2, 6). Query 6 gives (2, 8). The gap from 6 to 8 contributes one more pair because it contains 7.',
		check: 'How many different answers do queries 3 through 12 inclusive produce?',
		answer: 'Six. There are three gaps up to 12. The survivor queries 6, 8 and 12 give three further pairs. The last one gives (8, 14), using a survivor beyond the query range.',
		practice: ['position-sieve'],
		papers: [[2014, 'c']]
	},
	{
		id: 'q1-dial', skill: 'integer-rules', title: 'Use relative speed to find the first meeting',
		recognise: 'Two pointers start together and move by fixed amounts. They are compared only after whole ticks.',
		method: 'For a dial of size m and steps a and b, the separation after t ticks is t × (a − b) modulo m. The first positive meeting is m divided by gcd(m, |a − b|). It can never take longer than m ticks. If the given rates are gains, add the usual motion back when computing the reading. Test every permitted rate, including zero, at its first meeting only.',
		example: 'On a 12-step dial, steps 7 and 3 have difference 4. The pointers meet after 12 ÷ 4 = 3 ticks, at position 9 if both began at zero.',
		check: 'What happens if the two steps are equal? Which difference gives the longest possible wait?',
		answer: 'Equal steps agree at tick 1 because gcd(m, 0) = m. A difference of 1 gives a wait of m ticks, attaining the upper bound.',
		foundations: ['bank-ribbon-cuts', 'bank-two-departures'],
		practice: ['dial-reunion'],
		papers: [[2013, 'abc']]
	},
	{
		id: 'q1-factor-set', skill: 'integer-rules', title: 'Keep each prime divisor once',
		recognise: 'The result depends on which primes divide a number, even when some divide it repeatedly.',
		method: 'Test divisors from 2 while their square fits the remaining number. On a hit, record the divisor once and divide out every copy. A remainder above 1 is a final prime. To find the smallest k numbers with a given prime set, generate products up to a limit using each required prime at least once and no others. Double the limit until you have k or more, then sort and take the first k.',
		example: 'For 252, removing both 2s leaves 63. Removing both 3s leaves the final prime 7. The distinct-prime product is 2 × 3 × 7.',
		check: 'Would a number with only 3 and 7 as its required prime divisors be allowed to equal 63? What about 27?',
		answer: '63 works because it contains both primes. Although 27 has no unwanted prime, it lacks 7.',
		foundations: ['bank-prime-window-count'],
		practice: ['distinct-factor-summary'],
		papers: [[2012, 'ab']]
	},
	{
		id: 'q1-prime-sieve', skill: 'integer-rules', title: 'Process all multiples of a prime together',
		recognise: 'Many numbers up to a shared limit need primality tests or a product of distinct prime divisors.',
		method: 'Start a primality table with 0 and 1 excluded. For each surviving prime p, cross out multiples starting at p² because smaller multiples already have a smaller factor. To build distinct-prime products instead, start every product at 1 and multiply each multiple of p once, beginning at p itself. Tally the finished products to find the most common.',
		example: 'At 12, visits from 2 and 3 make the product 6. The visits to 18 are identical, so both contribute to the same frequency.',
		check: 'Why would starting the product updates at p² fail for p = 5?',
		answer: 'It would miss 5, 10, 15 and 20. Even a number already known to be composite still needs its factor 5.',
		practice: ['bank-prime-window-count', 'prime-gap-pairs', 'distinct-factor-summary'],
		papers: [[2012, 'c'], [2008, 'ab']]
	},
	{
		id: 'q1-pair-state', skill: 'repeat-state', title: 'Index a recurrence by its last two terms',
		recognise: 'The next term uses both previous terms, and the target index can be much larger than the number of possible pairs.',
		method: 'Store the ordered pair whose first entry is the current term. Record its index before advancing both entries together. A repeat at indices i and j gives period j − i. For a target n at or beyond i, look up index i + ((n − i) mod (j − i)).',
		example: 'Adding modulo 4 from 1, 1 gives 1, 1, 2, 3, 1, 0, 1, 1. The first value repeats immediately, but the starting pair next appears at position 7.',
		check: 'Which term is at position 14 when the sequence starts at position 1?',
		answer: 'The period is 6. Subtracting two full periods gives position 2, whose value is 1.',
		foundations: ['two-step-dial'],
		practice: ['repeating-pairs'],
		papers: [[2011, 'ac']]
	},
	{
		id: 'q1-digit-counts', skill: 'digits-and-symbols', title: 'Compare digit frequencies after multiplication',
		recognise: 'Reordering is allowed but every copy of a digit, including zero, must survive.',
		method: 'Compare sorted digit strings or frequency tables for the original and each product. To recover possible originals, try only permitted multipliers that divide the product exactly. If starting digits must be distinct, generate them without repetition or a leading zero. When counting originals, stop at the first successful multiplier for each.',
		example: 'The strings 7002 and 2070 both contain two zeroes. Comparing sets would also admit 2702, which has only one zero.',
		check: 'If three multipliers work for one number, what should be recorded?',
		answer: 'List all three when asked for multipliers. Add one when counting qualifying starting numbers. The unit being counted has changed.',
		foundations: ['bank-reordered-labels'],
		practice: ['base-multiplier-catalogue'],
		papers: [[2010, 'abc']]
	},
	{
		id: 'q1-subsequence', skill: 'scan-input', title: 'Find or count a subsequence with gaps',
		recognise: 'Deleting symbols preserves order. Several choices of positions may spell the same target.',
		method: 'For existence, match the earliest available occurrence of each needed symbol. This leaves the longest possible suffix. For counts, start with one way to spell the empty prefix. At each input symbol update matching target lengths from longest to shortest, adding the ways to spell the preceding prefix.',
		example: 'For target AA, reading the first A gives counts 1, 1, 0 for prefix lengths 0, 1, 2. A second A gives 1, 2, 1. A third gives 1, 3, 3.',
		check: 'What goes wrong if you update shorter target prefixes first?',
		answer: 'The first A would update both length 1 and then length 2 using the new length-1 count. A single position would be used twice.',
		practice: ['pattern-in-trail'],
		papers: [[2009, 'ab']]
	},
	{
		id: 'q1-common-word', skill: 'shortest-routes', title: 'Build the shortest word containing several subsequences',
		recognise: 'Each target may skip symbols, and one new symbol can help several targets at once.',
		method: 'Store a set of nonempty unmatched suffixes. Append one of their first symbols and remove it from every suffix starting with it. Other symbols would make no progress. Drop completed targets and merge duplicates. Search by increasing numbers of appended symbols, visiting each set once. The first empty set gives the shortest length.',
		example: 'With targets PA and PB, appending P leaves A and B. Either order of the two remaining symbols works. No two-letter result could contain all three distinct symbols.',
		check: 'If the remaining suffixes include both AT and ACT, can one be dropped?',
		answer: 'Drop AT. Every continuation spelling ACT as a subsequence also spells AT. Different targets can reuse the same positions, so this shortcut also works for identical suffixes.',
		practice: ['pattern-in-trail', 'bracket-swaps'],
		papers: [[2009, 'c']]
	},
	{
		id: 'q1-prime-pairs', skill: 'integer-rules', title: 'Check complements and isolate the even prime',
		recognise: 'Pairs of prime numbers must sum to a given value. Swapping a pair does not create a second answer.',
		method: 'Try primes p through half the target, including the midpoint, and check the complement by table lookup. For an odd total one addend must be even. The only even prime is 2, leaving one possible complement to test.',
		example: 'For 14, the pairs 3 + 11 and 7 + 7 illustrate why the midpoint matters. For 15, testing 13 already settles the question.',
		check: 'Can 27 be written as a sum of two primes?',
		answer: 'No. The even term would have to be 2, and 25 has a factor of 5.',
		foundations: ['two-even-piles', 'bank-prime-window-count'],
		practice: ['prime-gap-pairs'],
		papers: [[2008, 'abc']]
	},
	{
		id: 'q1-indexed-subsets', skill: 'enumerate', title: 'Count choices of physical items',
		recognise: 'Equal values on separate items can score in several different pairs or groups.',
		method: 'Label each item by position. A value appearing f times supplies f × (f − 1) ÷ 2 equal pairs. Count groups independently by taking or skipping each position once, testing the sum and any size restriction. To construct a zero score, rule out every scoring rule.',
		example: 'With three separate 4s and one 6, there are three equal pairs. There are also three ways to reach 10 because any of the three 4s can join the 6.',
		check: 'How many ways are there to select exactly two of four identical-looking tokens when the positions matter?',
		answer: 'Six. Four choices for the first and three for the second count each unordered pair twice.',
		practice: ['two-stamps', 'tagged-chip-score'],
		papers: [[2007, 'ab']]
	},
	{
		id: 'q1-multisets', skill: 'enumerate', title: 'Count value collections with a repetition limit',
		recognise: 'Only the values distinguish two collections. Order is irrelevant, and a value may be used up to a stated cap.',
		method: 'Choose values in nondecreasing order, or choose the number of copies of each value once. Track slots and sum still needed, and reject excess copies. At the end require both slots and sum to be zero.',
		example: 'With values 1 to 3 and at most two copies of each, three entries totalling 6 can be 1, 2, 3. The only other sorted possibility, 2, 2, 2, exceeds the cap.',
		check: 'Why would dividing the number of ordered lists by six fail when duplicates are legal?',
		answer: 'The collection 1, 2, 3 has six orderings, while 1, 1, 2 has only three. No single divisor works for both.',
		practice: ['stamp-value-pairs', 'lc-90-subsets-ii', 'equal-weight-kits'],
		papers: [[2025, 'b'], [2007, 'c']]
	}
];
