# BIO Round One, Question 3, 2007–2026

In the latest decade, six programs count choices or navigate ordered groups, three search arrangements and one branches at events. Written parts carry **94 of 340 marks** in those ten papers. A correct program can often help with the next part, but a change of order, target or counting rule can require a different calculation.

| Years | Programs | Written parts | Program marks | Written marks | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2017–2026 | 10 | 25 | 246 | 94 | 340 |
| 2007–2016 | 10 | 29 | 243 | 104 | 347 |
| All | 20 | 54 | 489 | 198 | 687 |

The marks in parentheses come from each linked scheme. The methods are ways to meet the limits, including cases where the scheme gives only a result. Practice names refer to adaptations, so check the paper for its particular moves, outputs and limits.

## Where to focus

The [part inventory](../src/lib/curriculum/coverage/index.ts) already included a related program for each year and a written exercise for each follow-up. Six written demands had limited practice at scale. The [technique guides](../src/lib/curriculum/techniques/q3.ts) now link to [six new runnable exercises](../src/lib/curriculum/techniques/practice3.ts), shown in bold below.

| Common error | Practice sequence | Test of transfer |
| --- | --- | --- |
| A count is correct but the requested rank is one out. | Finish the ribbon → Position of a ribbon → Ribbon at a given position → Single-drop rank | Recover the first and last entries of a group, then the first of the next. Check a group with zero completions. |
| A solution lists words to compare adjacent entries. | Word Rank → **First and last signals** → **Neighbouring fanfares** → **Beacon differences** | Combine the pairs inside each group with exactly one pair at each join. Distinguish a singleton from a group containing a pair with gap zero. |
| A visited set silently removes valid answers. | Tray Transfers → **Shunting rounds** → Conveyor arrangements → **One stamp per stop** | On the same tiny graph count states after exactly k moves, states first reached at k, shortest move sequences and all paths without repeated vertices. Explain the differences. |
| The unit being counted changes. | Bounded packs → Equal-weight kits → Parking preference rank → **Studio bookings** | Decide which objects have labels, whether exchanging them changes the outcome and how many choices lead to each next state. |
| A time interval is lost or invented. | When the bells ring → Clock intervals → Duet scheduler | Trace a simultaneous finish, a change of speed and a span between two nonconsecutive marks in one schedule. Check whether zero belongs. |

## Recent decade

### [2026 · Raindrop Numbers](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf#page=3)

**a (24)** The bound can approach 2⁶³. Count positive integers through the inclusive bound by position, previous real digit, strict drops used and whether the prefix still equals the bound. Ignore padding. Equal digits leave the count unchanged. Reject a second drop and require one at the end. Use exact counts beyond 32 bits.

**b (2), c (4)** For a strict successor of t, seek rank F(t) + 1 where F counts through t. For any rank, binary search the first bound attaining it or skip complete lengths and then digit groups.

**d (4)** Treat lengths through 100 separately. Cache first and last suffixes and internal pair counts. At each join compare the last and first entries of consecutive nonempty groups. Inside a group the shared digit consumes one of the allowed agreements. Once two positions already agree, only endpoints are needed.

**Practice** · One-Rise Numbers reverses the comparison. Single-drop rank changes the base. Beacon differences tests adjacent pairs within one length.

### [2025 · Short Fuse](https://www.olympiad.org.uk/papers/2025/bio/bio25-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2025/bio/bio25-marks.pdf#page=3)

**a (25)** At zero and at each finish, choose starts and second ends together. Permit waiting while something burns. Advance to the earliest completion and remove all ties. At most four finish events can introduce four halvings, so 16 ticks per unit suffice. Subtract every earlier mark on this branch from each new one. Include zero. Histories with different earlier marks can produce different spans even with identical work left.

**b (2)** List the full set for the two given durations. **c (6)** Maximise separately for two (2 marks) and three (4 marks). Scaling durations preserves ties. For a systematic check, express each finish as start plus duration, or half the sum of the two lighting times and the duration. Enumerate finish orders and earlier lighting marks. The resulting linear comparisons divide the possible duration ratios into regions. Count distinct feasible interval expressions in each, including tied cases, then verify a candidate with the event search. A single successful trial only establishes a lower bound.

**Practice** · Clock intervals includes zero at constant speed. Duet scheduler adds acceleration and asks for positive spans. The paper still tests maximisation across inputs.

### [2024 · Word Game](https://www.olympiad.org.uk/papers/2024/bio/bio24-exam.pdf#page=4) · [scheme](https://www.olympiad.org.uk/papers/2024/bio/bio24-marks.pdf#page=3)

**a (25)** Cache counts by remaining score and last letter. Zero remaining has one empty suffix. Start the rank at one and add all legal earlier next-letter groups at each position. The 12-letter input limit does not cap lengths of competing words. Allocate for the full score of 75.

**b (2), c (4)** Choose the first next letter with a completion, then repeat. The count at the root gives the entire score class. **d (5)** Cache first and last lengths, best internal gap and its multiplicity. Add one gap per join. Take the maximum (3 marks) and sum all ties (2 marks).

**Practice** · Word Rank uses a smaller alphabet. First and last signals and Neighbouring fanfares extend it to the two endpoint calculations.

### [2023 · Dreaming Spires](https://www.olympiad.org.uk/papers/2023/bio/bio23-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2023/bio/bio23-marks.pdf#page=3)

**a (23)** Breadth-first search (BFS) on four ordered stacks, preserving empties and the top end. A matching start and goal takes zero moves.

**b (2)** Count nonempty sources times legal destinations. For each qualifying occupancy pattern, cut a permutation of the four distinct balls at the stack boundaries. **c (5)** Replace a set of states by the union of successors each round. Count at moves two (2 marks) and four (3 marks), allowing a return to the start. **d (4)** The balls become identical. Try nondecreasing capacity tuples and count ways to split the total among labelled pegs by adding one bounded occupancy at a time. Any ordering of the recovered capacities earns credit.

**Practice** · Tray Transfers changes the capacity. Shunting rounds requires revisits. Bounded packs supplies the forward count for the inverse problem in d.

### [2022 · Parking](https://www.olympiad.org.uk/papers/2022/bio/bio22-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2022/bio/bio22-marks.pdf#page=4)

**a (25)** Replay arrivals into their fixed final bays. Each valid starting range runs from just after the preceding vacant bay through the target. All its requests leave the same state. Use products of later range sizes to recover a one-based rank.

**b (2)** Simulate requests forwards and read cars in bay order. **c (3)** A product of two requires a single factor of two. In the final order there is one adjacent rising pair. All larger labels than its second member must precede the pair in descending order. The other unused labels follow in descending order. Count choices of the pair. **d (4)** With c possible requests, one is exact and c − 1 are alternatives. Update the count for j exact requests from the old counts at j and j − 1.

**Practice** · First Parking List → Parking preference rank → Studio bookings. The last exercise searches towards earlier slots.

### [2021 · Window Dressing](https://www.olympiad.org.uk/papers/2021/bio/bio21-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2021/bio/bio21-marks.pdf#page=4)

**a (24)** Search from the empty string. Length determines the next box. Allow reordering before all additions. Rotate the first box to the back.

**b (3)** Filter full arrangements by first distance. An extra incorrect entry loses all credit. **c (5)** Sum ways over every move that advances one BFS layer. At length two, swap and rotation lead to the same state but are distinct operations. Finish the predecessor layer before reading the count.

**Practice** · Conveyor arrangements reverses rotation direction and tests both distance and operation counts.

### [2020 · False Plan](https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=4)

**a (27), b (3)** Cache legal suffix counts by length left, last letter and current run. Subtract earlier groups for lookup and add them for both ranks in b. Test a one-letter alphabet and the exact run limit.

**c (5)** Explain why equal forward and reverse rank requires a unique middle. Reverse the alphabet everywhere to pair legal strings. Only a constant string on a central letter could pair with itself. Relate its existence to both alphabet parity and the run limit. The scheme credits the conclusions and the justification separately.

**Practice** · Ranked words with a run limit, followed by the written pairing argument.

### [2019 · Block-chain](https://www.olympiad.org.uk/papers/2019/bio/bio19-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2019/bio/bio19-marks.pdf#page=3)

**a (24)** A new minimum is safe. Any other choice must be the largest unused label, since a larger remaining label would eventually complete a rising triple. Validate the supplied prefix this way. Cache counts by the number remaining and the number below the minimum. When all are below, the largest is already among the new minima.

**b (2)** Check all small permutations for subsequences, including nonadjacent positions. **c (4)** Show necessity and sufficiency. A rising pair in either segment can be extended using the other. With both segments decreasing, a rising subsequence uses at most one from each. **d (5)** Use the counts to select the first (1 mark) and distant (4 marks) entries in alphabetical order.

**Practice** · No rising triple accepts larger inputs. Combine it with Ribbon at a given position for d.

### [2018 · Serial Numbers](https://www.olympiad.org.uk/papers/2018/bio/bio18-exam.pdf#page=4) · [scheme](https://www.olympiad.org.uk/papers/2018/bio/bio18-marks.pdf#page=3)

**a (24)** Check both outside neighbours of a proposed adjacent swap for a value strictly between the pair. Run BFS to exhaustion. An isolated start has maximum distance zero.

**b (4)** Run BFS from every vertex in each specified component to get its diameter. **c (6)** Across all permutations, flood each unseen component once. One representative per component gives the largest pairwise inequivalent set.

**Practice** · Bracket swaps exercises the local rule and a single search. Reuse its neighbour generator for the two global questions.

### [2017 · Mystery Parcel](https://www.olympiad.org.uk/papers/2017/bio/bio17-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2017/bio/bio17-marks.pdf#page=4)

**a (25)** Count one parcel by weight type, total weight and number of items. Combine parcel counts one recipient at a time, summing over item splits and multiplying independent options. Equal contents create no extra permutations. The five single-parcel tests earn 7 marks.

**b (2)** Sum over possible common weights. The total weight of the three parcels lies between 6 and 18, so test common weights 2 through 6. **c (6)** Drop the fixed-weight condition. Order multiplicity vectors by descending count at the heaviest type first. Count ways to distribute remaining identical items among remaining types using dividers. Both lookup and ranking carry 3 marks.

**Practice** · Equal-weight kits covers the two counting stages. Bounded packs practises splitting a fixed total by type.

## Earlier decade

### [2016 · Prime Connections](https://www.olympiad.org.uk/papers/2016/bio/bio16-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2016/bio/bio16-marks.pdf#page=4)

**a (27)** Sieve up to the limit. Generate neighbours by adding and subtracting powers of two starting at one. BFS gives moves, so add one for the number of primes visited. For a large search use compact flags and expand from both ends by complete layers.

**b (2)** Count all simple paths with a visited set local to the current path. **c (3)** Test only positive offsets to count undirected edges once. **d (3)** A different simple route on the same vertices must use an edge skipping part of the first route. Show how to shorten it.

**Practice** · Prime pairs within a gap → Power-of-two corridors. One stamp per stop changes the target to all simple paths.

### [2015 · Modern Art](https://www.olympiad.org.uk/papers/2015/bio/bio15-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2015/bio/bio15-marks.pdf#page=4)

**a (25), b (2)** Count permutations of repeated objects by dividing the factorial of the length by all multiplicity factorials. Try each available letter once. Subtract groups to recover the requested entry and add them for the reverse task.

**c (5)** A first-letter change ends one group on its greatest suffix and begins the next on its least. Two consecutive changes would require a suffix sorted both ways. Address the all-equal suffix separately, using the earlier first-letter increase to establish whether any later group exists.

**Practice** · Multiset lineup. Check the successor argument by generating all tiny orders with repeated letters.

### [2014 · Increasing Passwords](https://www.olympiad.org.uk/papers/2014/bio/bio14-exam.pdf#page=4) · [scheme](https://www.olympiad.org.uk/papers/2014/bio/bio14-marks.pdf#page=3)

**a (25), b (2), c (3)** Use the given alphabet with digits after letters. Increasing strings correspond to nonempty subsets. Count each length by a binomial coefficient and each prefix by the available symbols after its last one. Respect length before dictionary order.

**d (5)** Adjacent lengths are equal or differ by one. The required even total forces equal lengths. Show that the first symbol of the alphabet must belong to the earlier member. Check the unique join leaving that prefix and give the actual pair.

**Practice** · Ordered subsets. Use a supplied alphabet whose order differs from character codes.

### [2013 · Unlock](https://www.olympiad.org.uk/papers/2013/bio/bio13-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2013/bio/bio13-marks.pdf#page=4)

**a (24)** Try 3⁵ first rows. Every subsequent press count is forced by the residue immediately above it. Check the final row and emit any valid solution in the required case and alphabetical order, or the specified failure token.

**b (2), c (4)** Trace all affected cells, clipping at the boundary. Try unordered triples of distinct presses in alphabetical order, checking illumination after each. **d (5)** Show that the same sequence adds a fixed residue to each cell independently of its start. A difference at any one cell persists.

**Practice** · Two-column light panel → Three-state panel. These count solutions. Also practise constructing one.

### [2012 · Number Ladder](https://www.olympiad.org.uk/papers/2012/bio/bio12-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2012/bio/bio12-marks.pdf#page=3)

**a (23)** Precompute letter counts of digit names. The sum of absolute differences counts insertions and deletions. Keep distinct numbers even when counts coincide. All three BFS outputs in a test must be correct.

**b (2)** Compare directly to ZERO. Each spelled digit has at least three letters, so four digits already exceed the allowable length. **c (4)** BFS from every start. Count ordered start–finish pairs attaining the diameter, once per pair even with multiple shortest routes. **d (6)** Demonstrate connectivity among nonzero single digits and a link for zero. Show that unchanged digits cancel from the comparison, so replacements extend to arbitrary length without making a leading zero. [Proof marks](https://www.olympiad.org.uk/papers/2012/bio/bio12-marks.pdf#page=4)

**Practice** · Bag-of-letters route, then repeat the search from each start.

### [2011 · Upside-Down](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Marks.pdf#page=3)

**a (24), c (3)** Count complete lengths from the number of free pairs. Within a length decode the zero-based offset in base nine, shifting digits to 1–9. Append the forced centre if needed and reverse the complements. Build the output as text.

**b (2)** Arrange distinct pairs and choose their orientations. **d (6)** Prove a bijection by inserting or deleting the forced centre. Then show that the additional digit condition excludes some shorter entries and no longer ones.

**Practice** · Balanced mirror numbers changes the alphabet and makes a large rank compulsory.

### [2010 · Juggl(ug)ing](https://www.olympiad.org.uk/papers/2010/bio/bio-10-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2010/bio/bio-10-marks.pdf#page=4)

**a (23), b (2)** Search tuples in fixed jug order. Fill, empty or transfer the smaller of the source amount and available space. Save parent moves for an ordered witness.

**c (5)** The largest measurable amount fixes the maximum capacity. Enumerate sets of distinct smaller capacities, comparing all reachable positive amounts. Count two- and three-jug cases separately. **d (5)** Analyse every possible last move. Each leaves a full or empty jug. Compare that necessary condition with the simultaneous target.

**Practice** · Three-jug targets distinguishes a single reachable tuple from several individually reachable amounts.

### [2009 · Child’s Play](https://www.olympiad.org.uk/papers/2009/bio/bio09-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2009/bio/bio09-marks.pdf#page=4)

**a (23)** Count ordered compositions by remaining sum, with one way to finish at zero. Subtract prefix counts in digit order. **b (2)** Take each digit’s largest possible demand separately and check that ones can fill any remainder.

**c (5)** Compare the largest dictionary prefix with the shortest possible numerical representation. Justify where a nonzero remainder must appear in each. **d (5)** Count halves by remaining sum after removing a possible centre. Include even lengths with no centre.

**Practice** · Rank and recover a composition changes the set of legal parts. Balanced mirror numbers isolates the centre case.

### [2008 · Shirts](https://www.olympiad.org.uk/papers/2008/bio/bio08-exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2008/bio/bio08-marks.pdf#page=3)

**a (24), c (4)** The four moves come in inverse pairs. BFS once from the sorted target. Keep a furthest arrangement as a witness as well as its distance.

**b (3)** Use fresh sets for exact move counts, allowing undo moves. **d (4)** Relabel by positions in the desired target. Every operation acts on positions, so relabelling and its inverse preserve entire routes and hence shortest lengths.

**Practice** · Shelf cycle distance → Shunting rounds. Contrast first arrival with exact-step reachability.

### [2007 · String rewriting](https://www.olympiad.org.uk/papers/2007/bio/bio07exam.pdf#page=5) · [scheme](https://www.olympiad.org.uk/papers/2007/bio/bio07marks.pdf#page=4)

**a (25), b (2)** Tabulate lengths and symbol counts by source letter and remaining rounds. Consume complete expansions that fit, then descend only into the partially covered one. A prefix ending at a block boundary is already complete.

**c (5)** Inspect every way the target character can be produced, including runs straddling two replacements. **d (3)** Construct two different predecessors with one common image. Check eventual growth from each starting letter. Rule out a one-symbol alphabet by length, and observe that some replacement must grow.

**Practice** · Rewritten prefix counts for a and b. Museum recording practises different segmentations of one output.

## Checking the hardest distinctions

- For 2026 d and 2024 d, compare a cached calculation against a tiny sorted list. For m entries a nonempty list must contribute exactly m − 1 adjacent pairs across all internal groups and joins.
- For 2023 c and 2008 b, trace a move followed by its inverse. For 2021 c, trace two operations reaching the same neighbour and check that both contribute to its shortest count.
- For 2019 a, compare counts against all permutations of up to seven labels, including fixed prefixes that force failure later.
- Finish with an unseen paper. Mark written lists, witnesses, proofs and altered rules separately. Completing a related program alone gives no evidence for those marks.
