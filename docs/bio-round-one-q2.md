# BIO Round One · Question 2, 2007–2026

The 20 papers contain 20 programming parts and 57 written parts. The 2017–2026 papers give **99 of 344 Q2 marks** for written work. A learner who can run the simulation still needs to change rules, justify why a result holds, or search over the inputs.

| Papers | Program marks | Written marks | Q2 total | Parts |
| --- | ---: | ---: | ---: | ---: |
| 2017–2026 | 245 | 99 | 344 | 38 |
| 2007–2016 | 246 | 103 | 349 | 39 |
| 2007–2026 | 491 | 202 | 693 | 77 |

Marks in parentheses below follow the published order **a, b, c, d**. The three shorter questions end at c. Each year links to the original Q2 and its scheme, including the diagrams. Methods are suggested approaches. A correct alternative can earn full marks.

## What to practise first

1. **Write a single transition.** Keep setup, choosing a move, changing the state and reporting results separate. For a trace, record the player, position, chosen action and changed cells. A small trace should explain why each rejected option failed.
2. **Keep the original question available for a transfer check.** Use the [technique guides](../src/lib/curriculum/techniques/q2.ts) and their linked drills first. Then choose an unseen paper. Re-read its coordinates, timing, equality rules and tie order. Several drills change those details deliberately.
3. **Reuse the working program for the written parts.** Make the initial state an argument. Expose the required checkpoint and reset everything between trials. Decide whether to count inputs, outputs, histories or inputs admitting at least one successful history. Give a witness if requested. For a proof, explain why the observed behaviour must continue or exhibit a counterexample covering every given condition.

Five [practice problems](../src/lib/curriculum/techniques/practice2.ts) isolate gaps in the earlier route.

| Earlier practice | New problem | What the learner has to do next |
| --- | --- | --- |
| Bracketed lists | **Prefix families** | Generate every permitted grouping and distinguish expressions from equal output prefixes. |
| Joined Tiles | **Three stamps** | Let a third pattern bridge the first two. Compare the resulting sets of shapes. |
| Triangular tile boundary | **Triangle patrol** | Walk a changing perimeter and update two markers after an edge disappears. |
| Tree rotors | **Parity switches** | Make a local choice using the parity of directed departures, including the last exit. |
| Chalk walk | **Drifting trail** | Decide whether the path stops or repeats up to a translation, preserving mark ages. |

## The recent decade

### 2026 · Playing Codes (25, 2, 4, 5) · [paper](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf#page=2)

- **a.** Trace positions through the interleave and cut. Split by occurrence in encounter order. During play, read the aligned pair before either row’s separate edits. Test zero shuffles, a cut longer than the row, repeated letters and the middle insertion for both odd and even lengths. At most 5,000 setup rounds over 52 cards fit a direct simulation.
- **b–d.** The tasks change from reading a known pair of rows in the other direction to choosing an initial ordering for a lexicographic objective, then counting starting arrangements that admit at least one qualifying sequence. The scheme accepts two alternative orderings for c. Count a start once even when several witnesses exist in d.
- **Practice.** **Shuffle and split** exercises setup. **Deck Translator** exercises the paired rows with different edits. The written exercises add constrained ordering and existence.

### 2025 · Safe Haven (25, 2, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2025/bio/bio25-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2025/bio/bio25-marks.pdf#page=2)

- **a.** Red takes position 1 before counting begins. Remove from a shrinking ring and resume at the successor. Flood through occupied neighbours of either colour. Among mixed regions minimise opponent count, then maximise own count, then maximise the highest cell number. Only inside that region minimise the eligible source and then the destination. Rebuild after a transfer. Each turn removes one occupied cell, so play must stop.
- **b–d.** Handle huge counts modulo the current ring size and draw the setup. Search the ordered modifier pairs below 50 for the alternating grid. In d, test each legal transfer for a *new* safe component. Earlier safe components persist because all transfers start inside mixed ones. Rank qualifying moves by source and destination and use the original policy if there are none.
- **Practice.** Ring draft, Safe Regions, River claims and Safe transfer separate these decisions. River claims breaks the region tie with the earliest cell. The paper uses the highest.

### 2024 · Parsing Lists (25, 2, 5) · [paper](https://www.olympiad.org.uk/papers/2024/bio/bio24-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2024/bio/bio24-marks.pdf#page=2)

- **a.** Parse each bracketed group as one child and combine siblings from the left. Every combined lookup visits the right, left and right children in that order. Evaluate just the requested index. For a run of k copies of k, find the least k with k(k+1)/2 ≥ i using exact integer arithmetic. The index can reach 2⁶⁰. Check each side of a triangular number.
- **b–c.** Trace an interval of positions backwards through nested runs to find a multiplicity. For c, split each allowed leaf count between two subtrees in every possible way. Keep the descriptions needed to evaluate later positions. Compare the first 100,000 values of each complete result that contains the target there. A binary search can reject misses first because the lists are nondecreasing.
- **Practice.** Left and right lists → Bracketed lists → **Prefix families**. The last drill counts expressions and outputs separately. The official question asks only for distinct qualifying prefixes.

### 2023 · Pentominoes (23, 2, 5, 4) · [paper](https://www.olympiad.org.uk/papers/2023/bio/bio23-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2023/bio/bio23-marks.pdf#page=2)

- **a.** Preserve all 18 orientations in the diagram. For every occupied cell in each piece, translate one to a side neighbour of the other, reject overlaps and store the sorted union after subtracting its minimum row and column. This covers every legal contact, including repeated types. Keep rotations and mirror images distinct.
- **b–d.** Intersect the target outline set with the union from alternative pairs. For three pieces, hold one fixed and try attaching either of the other two next. For holes, flood a padded frame through empty side neighbours and check for unreached cells. Count each unordered pair of types once if any placement works. Include identical types.
- **Practice.** Joined Tiles → **Three stamps** and Shape cavities. Shape assembly changes the rule to allow turns and reflections.

### 2022 · Game of Drones (27, 3, 4) · [paper](https://www.olympiad.org.uk/papers/2022/bio/bio22-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2022/bio/bio22-marks.pdf#page=2)

- **a.** Check the staggered rows against the diagram. Keep one owner per physical edge and retain both local names for tie-breaking. In the first phase claim, turn and jump in order. In the second, evaluate unowned sides by control gained, opposing control lost, then the player’s tile and direction preferences. Blue sees Red’s change. Six tests with zero feuds supply 11 marks, including the empty board.
- **b–c.** Mark exactly the fourteen final claims with their colours. To find both extremes try each ordered jump pair and detect the first opposite-colour overwrite, even during a round. Count only full earlier rounds. After 150 rounds both drones repeat their tile and direction, since 150 is divisible by 25 and 6. If no overwrite occurred, the two sets of visited edges are disjoint and will stay so.
- **Practice.** Shared hex edges → Hex gate latches → Hex edge rounds. The latter has a different selection policy. Practise the paper’s gain and loss comparison on a shared side.

### 2021 · Tri-iso-game (24, 4, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2021/bio/bio21-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2021/bio/bio21-marks.pdf#page=2)

- **a.** Orient exposed unit edges with filled tiles on the right. At a shared vertex start from the reverse incoming ray and scan clockwise for the next outgoing side. Save the starting neighbour, traverse at least one step, and check potential scores on the old board. Fill the saved cell. Each adjacent triangle can be the centre of a scoring pattern if its two other neighbours match the new corner. Reset every marker whose side was covered. The score block and outside perimeter earn separate marks.
- **b–d.** For each of two limits draw the actual numbered layout. Try allowances in ascending order against the complete target diagram. After the long game, count empty triangles cut off from a padded exterior. The sum of all exposed edges includes holes.
- **Practice.** Triangular tile boundary → **Triangle patrol**. Finish with the early stop and scoring rule on the paper. A check against all ten scheme cases distinguished the clockwise rule from scanning the other way, which passed the short examples and failed four larger cases.

### 2020 · Alpha Complex (24, 2, 4, 4) · [paper](https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=2)

- **a.** Track remaining code frequencies to choose the smallest unused leaf. Consume one occurrence, connect the last two rooms and sort neighbours. Keep exit histories by room and direction. An odd visit uses the first exit. On an even visit find the first odd-use exit and advance one slot unless already last. The adjacency lists earn 9 marks independently of the 15 for the pair of locations.
- **b–d.** Encode the two stars by leaf removal. For c, count past departures modulo two, state the first-visit case and show what flipping one exit bit does before the next visit. For d, each of the 8⁶ plans is small enough to test. Compare the first four undirected connections as a set.
- **Practice.** Build the signal tree → Tree rotors → **Parity switches**. The middle exercise uses cycling pointers. The last isolates the departure rule.

**Marking discrepancy in d.** The [published scheme](https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=3) gives 96. Applying the [smallest eligible room rule](https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=3) to [all 262,144 plans](../scripts/official-2020-tree.test.mjs) gives **54**. A second check starts with the trees. The first four edges are disjoint, so deleting their leaves must leave one endpoint from each pair. For each of the 16 possible survivor sets, try all 16 labelled trees on those four rooms. Attach the four removed partners. In 54 of these 256 trees, deleting the smallest available leaf four times gives exactly the requested edges. The tutor’s grading instructions accept both the published and the independently calculated answers for full marks.

### 2019 · Trail (24, 2, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2019/bio/bio19-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2019/bio/bio19-marks.pdf#page=2)

- **a.** Turn once per command, then try up to four headings clockwise, retaining the successful one. A square left on move j has age one at that move’s end. It disappears at the end of move j + t − 1. Failed retries leave time unchanged. Stop if all choices fail.
- **b–d.** Draw ages as well as the heading. With a permanent trail, include the origin and record the first time the entire requested square is covered. For a finite lifetime, compare positions of active marks relative to the walker in age order, with heading and instruction phase. A repeat certifies indefinite travel for that lifetime. A long run alone cannot establish the maximum. The scheme gives a number for d without a proof of an upper bound.
- **Practice.** Quarter turns → Chalk walk → **Drifting trail**. Chalk walk keeps its mark through move j + T. The latter drill uses the paper’s timing.

### 2018 · Decoder Ring (24, 3, 4, 4) · [paper](https://www.olympiad.org.uk/papers/2018/bio/bio18-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2018/bio/bio18-marks.pdf#page=2)

- **a–b.** Select by an inclusive count, shorten the ring and continue at the successor. Reduce the count again after each removal. The first six selected symbols and the result of reading the rotating row score separately. The large count in b tests wraparound.
- **c–d.** For a reachability proof, follow positions and combine the reader’s stride with the dial’s shift. Explain why changing labels cannot change which slots coincide. With a fixed permutation, combine return times by least common multiple and compare the possible cycle-length partitions within the size budget.
- **Practice.** Cut and deal → Rotating alphabet. Paired dials and Shuffle and split rehearse periods. Maximising the joint period is a separate written step.

### 2017 · Dots and Boxes (24, 2, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2017/bio/bio17-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2017/bio/bio17-marks.pdf#page=3)

- **a.** Track each player’s current dot. Apply the modifier once, then step by one if trapped. Use the player’s direction order. Record a physical edge once, check both adjacent boxes and pass the turn only if neither closes. The scheme scores the ownership grid separately from the two totals.
- **b–d.** When strategy is unrestricted, bound the possible score by boxes still available and check for a legal chain of captures. Count complete input tuples for c and discard a run as soon as the wrong player scores. For d, compare the number of boxes incident to an interior or outside edge. Explain which of those boxes the final move must complete.
- **Practice.** Board Claims → Fence relay. The latter supplies edge events, so the player-specific search for an available dot still needs the paper.

## Earlier papers

### 2016 · Migration (24, 2, 4, 4) · [paper](https://www.olympiad.org.uk/papers/2016/bio/bio16-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2016/bio/bio16-marks.pdf#page=2)

- **a.** Wrap the injection index in 1–25. Use a sparse map for the unbounded grid and queue overloaded sites until stable. Transfers across the printed frame still count. Relief cascade instead discards parcels at its boundary.
- **b.** Before the first outside migration, the outside square has only one source inside. Pause just after that source sends its fourth batch. A neighbour that never sent a batch still has all four arrivals. A neighbour that did send has the latest arrival, and the last crossing of each of its three other edges accounts for a person still at the receiving end. Otherwise that end would have sent someone back across the edge. No two neighbours of the source share an edge, so these counts are disjoint. Repeated additions at one boundary square attain the bound.
- **c–d.** Replay all 25⁴ choices of start and three increments, retaining a witness as well as the count. To disprove uniqueness, trigger a return to the injection square. Remove one person there from the stable result to obtain a second start. Replay the same addition and compare the full landscapes.

### 2015 · Battleships (27, 2, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2015/bio/bio15-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2015/bio/bio15-marks.pdf#page=2)

- **a.** Use two generator advances per proposal, including rejections and singletons. Check the whole ship and its eight-neighbour exclusion area. Keep the bottom-left origin. The scheme grades groups of lines independently. Seeded fleet uses a different generator and origin.
- **b–d.** Record the coordinate outputs at the correct phase of the generator cycle. Remove and relocate each possible ship before taking the union of potentially occupied cells. Count smaller-board arrangements by backtracking over distinct footprints. A singleton’s direction matters in the simulation and disappears in the layout count.

### 2014 · Loops (25, 2, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2014/bio/bio14-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2014/bio/bio14-marks.pdf#page=2)

- **a.** Convert the diagram into two port tables. For each colour separately, a component scores its size exactly when every tile has both ports matched. Pipe circuits practises one colour. The linked 2014 scheme has a 2013 running header, but its examples and follow-ups match Loops.
- **b–d.** Try each genuine one-tile change. For full coverage, require every red port to match and prune as soon as an edge or earlier tile conflicts. For the proof, show why every closed grid walk has even length, then carry that parity through sums and the score difference.

### 2013 · Neutron (26, 3, 4) · [paper](https://www.olympiad.org.uk/papers/2013/bio/bio13-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2013/bio/bio13-marks.pdf#page=3)

- **a.** Slide maximally in one of eight ordered directions. Handle immediate endings before checking the next designated piece on the updated board. Preserve both players’ piece cycles. Each of three snapshots earns marks independently.
- **b–c.** Ignore the fixed strategy. Count ending neutron moves once and otherwise enumerate all legal second moves. To recover earlier layouts, try both players and every possible origin, undoing the second slide first. Verify by replay and deduplicate boards. Two-slide turns practises the nonterminal case.

### 2012 · On the Right Track (23, 2, 6, 4) · [paper](https://www.olympiad.org.uk/papers/2012/bio/bio12-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2012/bio/bio12-marks.pdf#page=2)

- **a–b.** Use a directed track and per-junction state. Distinguish a branch arrival that sets a pointer from a stem arrival that flips one. Include the link omitted from the drawing. Stop the trace at the requested passage. Rail switch log isolates the junction rules.
- **c–d.** Even with unknown settings, ordered row pairs follow an eight-step cycle. Show the cycle and remainder and state the final direction as well as the rows. For two trains test ordered starts on distinct tracks, update simultaneously and check both junction and physical-track collisions until the complete state repeats.

### 2011 · Accordion Patience (24, 2, 4, 5) · [paper](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Marks.pdf#page=2)

- **a–b.** Cycle the six draw counts through a shrinking deck. Preserve top and height when merging stacks. Try each policy from a fresh deal, evaluating the number of legal replies on each trial board for the last policy. Trace the first twelve draws even with counts beyond the program’s limits. Badge stacks changes distances and tie order.
- **c–d.** Deduplicate the first six cards as sets for both count ranges. For the proof, find a matching pair forced together at the first merge. Explain why later whole-pile moves preserve their adjacency when dealt again.

### 2010 · Die Tipping (24, 2, 4, 5) · [paper](https://www.olympiad.org.uk/papers/2010/bio/bio-10-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2010/bio/bio-10-marks.pdf#page=2)

- **a.** Write the cell, turn the heading, roll the faces and wrap the position. Keep state across commands. The display window uses an outside marker even though motion wraps. Cube trail isolates the face permutations before Labelled cube walk adds a changing grid.
- **b–d.** Multiply the eligible starting cell counts along the prescribed route. Enumerate both requested lengths of direction strings, checking position and top face separately. The scheme’s opening “Yes” conflicts with the wording of d. Its proof shows every run eventually repeats because the grid, position, heading and orientation form a finite deterministic state.

### 2009 · Puzzle Game (24, 3, 4, 4) · [paper](https://www.olympiad.org.uk/papers/2009/bio/bio09-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2009/bio/bio09-marks.pdf#page=2)

- **a.** Find all monochrome groups on one snapshot. Score and remove together, compact columns, refill from each original column’s repeating supply and retain each cursor across commands. Test termination on a board with no removable group. One-click fall rehearses the round.
- **b–d.** Factor the target and draw a board realising the sizes. Bound the maximum by partitions of the cell budget and check attainability. For a colouring obstruction, draw a set of mutually adjacent blocks and explain why the available colours run out.

### 2008 · Enigma Machine (25, 2, 4, 4) · [paper](https://www.olympiad.org.uk/papers/2008/bio/bio08-exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2008/bio/bio08-marks.pdf#page=2)

- **a–b.** In this four-port simulation, derive the starting offsets from the counter, follow the fixed connections in each direction and advance the counters after a reading. Check a carry during a short repeated-input trace. Rotor round trip uses a different alphabet.
- **c–d.** Give separate counts for the one- and two-component arrangements. For the written argument about fixed pairings, state why each port has one partner and explain the consequence of following the same connection back.

### 2007 · Mu Torere (24, 3, 3, 5) · [paper](https://www.olympiad.org.uk/papers/2007/bio/bio07exam.pdf#page=3) · [marks](https://www.olympiad.org.uk/papers/2007/bio/bio07marks.pdf#page=2)

- **a–b.** List the legal moves into the vacancy, then rank them by immediate victory, avoidance of a losing reply and the specified fallback. Record the board and player to detect draws. For b show all legal successors and identify the selected one. Ring exchange uses a smaller board.
- **c–d.** Split the mobility argument according to the centre occupant. For counting, keep the centre fixed and take the smallest of all rotations of both reading directions. Symmetric boards can have fewer distinct readings. Display bracelets practises this equivalence.

## Marking a timed attempt

All ten recent Q2 schemes give one second per programming test. The older schemes vary. Apply the scheme for the chosen year, including its treatment of independent outputs. Compare the required grid, order and checkpoint before looking at totals. For written parts, keep the distinction between giving a value, listing all alternatives, exhibiting one witness and explaining why a result is forced. A passed practice exercise alone supplies no official marks.
