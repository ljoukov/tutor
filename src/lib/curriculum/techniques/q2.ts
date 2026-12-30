import type { Technique } from './types';

export const q2: Technique[] = [
	{
		id: 'q2-queue-ends', skill: 'ordered-state', title: 'Choose which end to read or change',
		recognise: 'An instruction takes the oldest item, undoes the latest change or moves an item while the others keep their order.',
		method: 'Draw the row with its front on the left. A queue takes from the front and adds at the back. A stack adds and takes at the same end. Trace a move as one removal followed by one insertion, keeping the other items in order. Check whether a read removes anything and what happens on an empty row.',
		example: 'A printer takes the first job, stamps it and sends it to the back. From P Q R, one stamp gives Q R P. Stamping again gives R P Q. Taking the second job from the back would stamp P twice.',
		check: 'An urgent job X now joins the front. Which job receives the next stamp, and what order remains afterwards?',
		answer: 'X goes first. Taking it leaves R P Q in place, so returning it at the back gives R P Q X.',
		practice: ['bank-receipt-strip', 'counter-queue', 'bank-museum-drawer', 'bank-sound-takes', 'bank-return-desk', 'bank-margin-editor', 'ipsc-last-in-queue'],
		papers: [[2026, 'ab'], [2009, 'a']]
	},
	{
		id: 'q2-item-state', skill: 'ordered-state', title: 'Keep a separate record for each object',
		recognise: 'An event names one object. A later event can return to that object after several others have changed.',
		method: 'Identify what belongs to each object and what is shared. Give each object its own entry, using the stated starting value for an unseen object. Read that entry before replacing it. If a total is needed, remove the old contribution and add the new one. A stored zero can differ from a missing entry.',
		example: 'Each gate alternates between a short and a long beep, starting short. Visits A, B, A produce short, short, long. The visit to B uses B’s first beep and leaves A ready for its second.',
		check: 'Both gates have now been visited. A is reset to its starting setting. What will B, then A, sound like?',
		answer: 'Long, then short. B still remembers its one visit. Resetting a shared setting would have lost that information.',
		foundations: ['bank-ticket-gate', 'bank-storehouse-heater'],
		practice: ['bank-claim-log', 'rail-switch-log', 'bank-quiet-console', 'board-claims'],
		papers: [[2022, 'ab'], [2020, 'a'], [2012, 'ab']]
	},
	{
		id: 'q2-shuffle', skill: 'ordered-state', title: 'Track positions through a shuffle',
		recognise: 'Every round interleaves two halves, cuts a row or separates first and second appearances.',
		method: 'Label the positions before moving anything. Trace one whole round with distinct labels to check the direction. Repeat directly for small limits. When separating copies, scan once and append to each output in encounter order.',
		example: 'Take the right half first. ABCD becomes CADB. A left cut of one then gives ADBC. A cut of five gives the same row.',
		check: 'If the final row is ABCCBA, what are its two appearance lists?',
		answer: 'ABC and CBA. The second copies appear in reverse order here, so sorting either list would lose information.',
		foundations: ['bank-rotated-serial'],
		practice: ['shuffle-and-split'],
		papers: [[2026, 'a']]
	},
	{
		id: 'q2-paired-rows', skill: 'ordered-state', title: 'Read aligned rows before updating them',
		recognise: 'Two rows move together, then each changes in its own way between requests.',
		method: 'Find the requested item in the named row. Use its position to read across and move both rows equally. Save the result before the separate edits. For a middle insertion, count the items that should end up above it.',
		example: 'With stations PQR and fares 728, bringing fare 8 to the front gives RPQ and 872. The matching station is R.',
		check: 'A row will have six items after insertion, with one more above the item than below. Which zero-based slot should it take?',
		answer: 'Slot 3. Three items precede it and two follow it. Count against the final length.',
		foundations: ['bank-rotated-serial'],
		practice: ['deck-translator', 'rotating-alphabet'],
		papers: [[2026, 'ab'], [2018, 'a']]
	},
	{
		id: 'q2-first-use', skill: 'enumerate', title: 'Assign labels in order of first use',
		recognise: 'You can label a row once and want the largest possible sequence of readings.',
		method: 'Check that labels cannot change which slots get read. Trace the slot numbers. At the first visit to a free slot, give it the largest unused label that allows a complete assignment. Repeated visits reuse its label.',
		example: 'Read slots 3, 3, 1 using labels A, B, C exactly once across the row. Slot 3 takes C, then slot 1 takes B. The readings are CCB.',
		check: 'Which row produces those readings, and why can a later choice never improve a smaller first letter?',
		answer: 'BAC. Slot 2 gets the unused A. Alphabetical order is decided at the first differing letter, before any later choice matters.',
		practice: ['museum-placards', 'deck-translator'],
		papers: [[2026, 'c']]
	},
	{
		id: 'q2-shrinking-ring', skill: 'ordered-state', title: 'Keep your place after a removal',
		recognise: 'Only the remaining items count and a jump can cover several laps.',
		method: 'Keep a list of original labels. If the current item counts as one, remove index (start + jump − 1) mod size. Its successor slides into that index. Wrap it in the shorter list unless the list is empty.',
		example: 'From A in ABCDE, a count of 10 removes E. Resume at A in ABCD. A count of 2 then removes B.',
		check: 'Where does the next count of 1 finish, and what changes if an initial choice was compulsory?',
		answer: 'C is next. A compulsory choice must be removed first, with counting resumed at its successor. It consumes no ordinary jump unless the rules say so.',
		foundations: ['numbered-dial'],
		practice: ['cut-and-deal', 'bank-peg-loop', 'ring-draft', 'rotating-alphabet'],
		papers: [[2025, 'abc'], [2018, 'ab'], [2011, 'abc']]
	},
	{
		id: 'q2-regions', skill: 'grid-rules', title: 'Separate connectivity from colour',
		recognise: 'A region can contain both players, and its status depends on every cell in it.',
		method: 'Flood from each unseen occupied cell through every allowed occupied neighbour. Mark cells when queued. Collect counts by colour and any position needed for ties. Rebuild regions after a deletion because a bridge can disappear. A move that only removes and recolours cells within a mixed region leaves every existing single-colour region intact.',
		example: 'In the row RBR, all three cells form one mixed region. Removing B leaves two separate red regions, even though their colours match.',
		check: 'How many regions and how many red cells are in RR.BR if a dot is a gap?',
		answer: 'Two regions and three red cells. Only the left region is entirely red. Counting red cells would give the wrong score.',
		foundations: ['open-neighbours', 'lc-733-flood-fill'],
		practice: ['safe-regions', 'river-claims', 'safe-transfer'],
		papers: [[2025, 'ad']]
	},
	{
		id: 'q2-ranked-moves', skill: 'rules-and-ties', title: 'Apply priorities in the stated order',
		recognise: 'A rule picks a group, then a member, with several tie-breaks or different preferences for each player.',
		method: 'Discard ineligible groups first. For a minimum key, keep quantities to minimise and negate quantities to maximise. Select the group before comparing moves inside it. Rebuild the key from the current player’s perspective.',
		example: 'Prefer lower cost, then higher yield, then lower ID. Options (3, 5, 8) and (3, 7, 9) tie on cost. Higher yield selects ID 9.',
		check: 'Would (2, 1, 12) beat both? Which key would you minimise?',
		answer: 'Yes. Minimise (cost, −yield, ID). Cost 2 wins immediately, regardless of the other two fields.',
		foundations: ['cf-144a-arrival-of-the-general', 'shortest-checkout'],
		practice: ['bank-handicap-heats', 'bank-snack-counter', 'bank-water-ration', 'bank-repair-benches', 'river-claims', 'hex-edge-rounds'],
		papers: [[2025, 'ad'], [2022, 'ab'], [2017, 'a'], [2013, 'a'], [2011, 'a'], [2007, 'ab']]
	},
	{
		id: 'q2-trial-move', skill: 'rules-and-ties', title: 'Test a move and restore the board',
		recognise: 'A preferred move must create a new feature, change control or leave particular replies available.',
		method: 'Record the original score. Apply each candidate to a fresh copy or save and undo every changed entry. Recompute the affected groups and compare before and after. Rank qualifying moves, use the fallback if needed, then commit one move.',
		example: 'Two towns already have power. Plan A leaves two powered, plan B leaves three. Testing only whether any town has power accepts both plans.',
		check: 'Can an unchanged total hide a newly powered town?',
		answer: 'Yes. One town could lose power as another gains it. Compare the sets of towns unless the rules guarantee that old successes persist.',
		practice: ['safe-transfer', 'badge-stacks', 'ring-exchange'],
		papers: [[2025, 'd'], [2022, 'ab'], [2015, 'c'], [2014, 'b'], [2011, 'a'], [2007, 'ab']]
	},
	{
		id: 'q2-count-witnesses', skill: 'enumerate', title: 'Count each qualifying start once',
		recognise: 'The question counts starting choices for which at least one continuation works.',
		method: 'Enumerate the allowed starts. For each one, search for a successful continuation, abandoning a branch as soon as it violates a requirement. Stop at the first success for that start. For an unordered pair, include equal choices if allowed.',
		example: 'For starts A, B and C, the numbers of successful routes are 2, 0 and 3. Two starts admit a route, although there are five routes.',
		check: 'How many unordered pairs with repetition are possible from A, B and C before filtering?',
		answer: 'Six. AA, AB, AC, BB, BC and CC cover every pair once. BA would duplicate AB.',
		practice: ['safe-transfer', 'shelf-pairs', 'three-stamps'],
		papers: [[2026, 'd'], [2023, 'd'], [2015, 'c']]
	},
	{
		id: 'q2-parameter-search', skill: 'enumerate', title: 'Search rule settings with a fresh simulation',
		recognise: 'You need a parameter that produces a layout, a count of successful settings, or the earliest and latest first event.',
		method: 'List the allowed inputs, keeping player order. For a minimum, test settings in increasing order. Reset every counter and board between runs. Stop a run early when a permanent score already rules out its target. For a first event, check after each individual move, even halfway through a round. Exclude runs that provably never trigger.',
		example: 'If each of two players chooses a step from 1 to 3, there are nine ordered tests. A first collision during round 4 leaves three completed rounds before it.',
		check: 'Two different settings reach the same target board. How many successes do you record?',
		answer: 'Two when counting settings. Record one only if the question counts distinct final layouts. Keep one successful input if an example is also requested.',
		practice: ['ring-draft', 'fence-relay', 'hex-edge-rounds'],
		papers: [[2025, 'c'], [2022, 'c'], [2021, 'c'], [2020, 'd'], [2017, 'c'], [2016, 'c'], [2012, 'd'], [2011, 'c'], [2008, 'c']]
	},

	// Nested descriptions
	{
		id: 'q2-resume-group', skill: 'nested-input', title: 'Resume the right group after a closing bracket',
		recognise: 'A new group interrupts the current one. Later input must pick up exactly where the outer group left off.',
		method: 'Keep the unfinished groups in a stack. At an opening, save the details needed to resume work. At a closing, check the most recent opening, finish that group and restore its parent. Decide from the rules whether the child contributes anything to the parent. A depth count alone cannot recover a saved value or bracket type.',
		example: 'A tour guide announces the current room whenever a visitor leaves a side room. After entering Hall, Gallery and Loft, the first exit announces Gallery. The next exit announces Hall. Saving only the most recent room would lose Hall.',
		check: 'From Hall, the visitor enters Court, enters Garden, then exits twice. Which two names does the guide announce?',
		answer: 'Court, then Hall. The stack held Hall, Court, Garden. The two exits remove Garden and Court. Gallery and Loft left the stack on the earlier exits.',
		foundations: ['deepest-brackets', 'bank-receipt-strip'],
		practice: ['partner-bracket', 'quoted-delimiters', 'gallery-labels', 'stage-cue-values'],
		papers: [[2024, 'ac']]
	},
	{
		id: 'q2-grouping', skill: 'nested-input', title: 'Reduce a group before rejoining its parent',
		recognise: 'A bracketed description acts as one operand, and changing the grouping can change the result.',
		method: 'Give each open group its own running expression. Combine complete operands from the left when the rules call for it. On a closing bracket, pass one result to the parent. For huge repeats a length or subtotal may suffice. For a lookup such as R[L[R[i]]], pass the position through the right child, then the left, then the right again. The order of lookups can differ from the order of grouping.',
		example: 'Suppose joining x and y means x − y. The ungrouped tokens 9 4 2 reduce to (9 − 4) − 2 = 3. Grouping the last two gives 9 − (4 − 2) = 7.',
		check: 'What does a group containing only 4 return?',
		answer: 'It returns 4. No join is available. An invented initial operand such as zero would change the result.',
		foundations: ['reel-invoice', 'partner-bracket', 'ipsc-left-to-right-calculator', 'bank-list-composition'],
		practice: ['lc-394-decode-string', 'repeated-sales', 'bank-list-expression', 'service-loads', 'nested-lookup', 'swatch-checksum'],
		papers: [[2024, 'ac']]
	},
	{
		id: 'q2-index-runs', skill: 'nested-input', title: 'Look up a value in a long run',
		recognise: 'Each value occupies a consecutive block, and one lookup can supply the index for the next.',
		method: 'Find the final index of each block using a formula or a running sum of lengths. Find the first end at least as large as the one-based request, using binary search for a long list of blocks. Subtract the preceding end for the position inside a block. For multiplicities, trace an interval of positions backwards through each operation.',
		example: 'If value k occurs 2k times, block ends are k(k + 1), giving 2, 6, 12. Positions 6 and 7 give values 2 and 3.',
		check: 'Which positions return a value in the range 2 through 3?',
		answer: 'Positions 3 through 12 inclusive. Start one past the end of block 1 and stop at the end of block 3. That is ten positions.',
		practice: ['bank-lazy-flat-blocks', 'bank-list-composition', 'bank-list-expression', 'nested-lookup'],
		papers: [[2024, 'abc']]
	},
	{
		id: 'q2-output-prefix', skill: 'nested-input', title: 'Count different outputs of a grammar',
		recognise: 'Several expressions can describe the same sequence, and only a finite prefix matters.',
		method: 'Generate trees by leaf count. At each split combine every left tree with every right tree. Include smaller permitted sizes. Keep the full child rules because a parent may request later entries. For a nondecreasing result, binary search the requested prefix for the first value at least as large as the target. Reject it if the target is absent. Compare all entries of the surviving prefixes to count distinct results.',
		example: 'Rules A and B both start 4, 7, 9 but their next values are 12 and 13. For length three they give one result. For length four they give two.',
		check: 'If a parent reads the fourth child value first, can A and B be merged early for a length-three task?',
		answer: 'No. Their difference at position four would appear immediately in the parent. Deduplicate by the requested prefix only after building the complete expression.',
		practice: ['bank-list-expression', 'prefix-families'],
		papers: [[2024, 'c']]
	},

	// Shapes and boundaries
	{
		id: 'q2-scan-line', skill: 'grid-rules', title: 'Scan a grid in one direction at a time',
		recognise: 'A rule follows a straight line until the board ends, a piece blocks the way or a condition fails.',
		method: 'Write each direction as a change in row and column. Start each scan afresh. Check that the next square is on the board before reading it, then decide whether to visit it or stop. If several scans can count the same square, mark the square and count the marks once at the end.',
		example: 'A detector stops at the second red tile it sees. From the left of .R..R. it stops at column 5. From the right it meets column 5 first and stops at column 2. Each scan starts with zero red tiles seen.',
		check: 'The detector marks every square it crosses, including its stopping square. How many squares receive a mark in at least one scan?',
		answer: 'Six. The left scan marks columns 1 through 5 and the right scan marks 6 through 2. Columns 2 through 5 occur in both scans.',
		foundations: ['courier-returns', 'open-neighbours'],
		practice: ['workshop-exits', 'bank-aisle-lamps', 'bank-roof-views', 'maximum-slides', 'bank-sorting-tray-tilts'],
		papers: [[2013, 'abc']]
	},
	{
		id: 'q2-join-shapes', skill: 'enumerate', title: 'Find every edge-to-edge placement',
		recognise: 'Two patterns may slide on an unlimited grid but must touch along a side.',
		method: 'Fix the first pattern. For each occupied cell, choose one of its side neighbours as a target for one cell of the second pattern. Subtract that cell’s coordinates to get the shift. Move the whole pattern by it and reject any overlap.',
		example: 'To put a cell at (3, 1) just east of (1, 4), its target is (2, 4). The shift is (−1, 3). Its partner at (2, 1) would land on (1, 4).',
		check: 'Should you accept that placement? Can a legal placement escape this search?',
		answer: 'Reject it because the partner overlaps. Every legal join has at least one touching pair, so one trial must generate its shift.',
		foundations: ['bank-glazed-edges'],
		practice: ['joined-tiles', 'three-stamps', 'shape-assembly'],
		papers: [[2023, 'abcd']]
	},
	{
		id: 'q2-join-order', skill: 'enumerate', title: 'Allow the third piece to be a bridge',
		recognise: 'Several pieces must form a connected whole, but their input order has no physical meaning.',
		method: 'Start with one fixed piece. Try every remaining piece as the next attachment to the occupied cells. Continue with the unused pieces. At each step check overlaps against the entire assembly. Every connected result can grow from the first piece in some order.',
		example: 'A final row has the pieces in order A C B. If you insist that B touch A before adding C, this arrangement disappears.',
		check: 'When can two partial assemblies share the rest of the search?',
		answer: 'When the occupied cells match up to allowed shifts, the same pieces remain, and future rules ignore which piece supplied each cell.',
		practice: ['joined-tiles', 'three-stamps'],
		papers: [[2023, 'c']]
	},
	{
		id: 'q2-equivalence', skill: 'enumerate', title: 'Keep one key per finished object',
		recognise: 'Different placements, starting points or readings can describe the same result.',
		method: 'For an unordered selection, sort its labels. For translation, subtract the minimum row and column separately and sort the occupied cells. Only try rotations or reflections when allowed. For a ring, compare all permitted readings, keeping the centre fixed. To find common results, intersect sets of keys.',
		example: 'The cells (4, 8), (5, 7), (5, 8) reduce to (0, 1), (1, 0), (1, 1). The corner (0, 0) need not be occupied.',
		check: 'Can you divide the number of ring strings by the ring length to remove rotations?',
		answer: 'Not in general. AAAA has one reading, ABAB has two and ABCD has four. Use the smallest legal reading as the key for each ring.',
		practice: ['bead-rings', 'joined-tiles', 'display-bracelets', 'painted-scraps', 'shape-assembly'],
		papers: [[2023, 'abc'], [2011, 'c'], [2007, 'd']]
	},
	{
		id: 'q2-holes', skill: 'grid-rules', title: 'Find holes by starting outside',
		recognise: 'You need enclosed empty cells or the length of only the outside perimeter.',
		method: 'Pad the occupied bounds with empty cells on all sides. Flood through empty cells from the frame using the stated neighbours. Unreached empty cells are enclosed. Count an occupied side towards the outer perimeter only when its neighbour was reached.',
		example: 'A 3 × 3 square ring of eight filled cells has 12 exterior sides and four more sides against the hole.',
		check: 'If you remove a corner, is the centre now outside when movement crosses shared edges?',
		answer: 'No. The corner touches the centre diagonally. Removing a side cell instead would open a path through a shared edge.',
		foundations: ['lc-733-flood-fill'],
		practice: ['shape-cavities', 'bank-pond-drainage', 'triangular-tile-boundary'],
		papers: [[2023, 'd'], [2021, 'ad']]
	},
	{
		id: 'q2-edge-names', skill: 'grid-rules', title: 'Store one owner per physical edge',
		recognise: 'A side can be named by either neighbouring tile or by its endpoints in either order.',
		method: 'Map both names to one key. Use sorted endpoints, or pair a tile and side with the neighbouring tile and opposite side. On a hexagon the opposite side is three places away. Check both row parities on a staggered board. Keep border sides distinct.',
		example: 'With hexagon sides 1 to 6, side 2 of P may be side 5 of Q. If P paints it blue and Q repaints it red, both tiles now see red.',
		check: 'Should you use only the smaller name when a player prefers a high tile number?',
		answer: 'No. Use a single storage key, but compare every legal name for the tie-break. The larger name can win even for the same physical edge.',
		practice: ['bank-shared-hex-edges', 'bank-hex-gate-latches', 'hex-edge-rounds'],
		papers: [[2022, 'abc'], [2017, 'ad']]
	},
	{
		id: 'q2-edge-score', skill: 'rules-and-ties', title: 'Score both neighbours before passing the turn',
		recognise: 'One edge can complete several cells or change control on either side.',
		method: 'Inspect all incident cells before and after a claim. Keep gains separate from losses to the other player. For a completion game, award every newly finished cell to the current player. Decide who moves next only once. When two players act in a fixed order, evaluate the second choice on the board left by the first.',
		example: 'Two cells each lack only their common divider. Adding it finishes both. Under an extra-turn rule the player scores twice and takes one more turn.',
		check: 'A red claim changes a tied cell to red and a blue cell to tied. How many gains and opposing losses are there?',
		answer: 'One gain and one opposing loss. The second cell became neutral. It did not become red.',
		foundations: ['lc-1275-tic-tac-toe'],
		practice: ['board-claims', 'fence-relay', 'hex-edge-rounds'],
		papers: [[2022, 'ab'], [2017, 'abd']]
	},
	{
		id: 'q2-dot-search', skill: 'rules-and-ties', title: 'Use the jump once, then scan for a legal edge',
		recognise: 'Each player keeps a position between turns. Their ordinary jump and the fallback after a blocked position have different sizes.',
		method: 'Keep a separate position for each player. Apply the jump once, wrapping in the numbered list. Check every direction in the player’s order, rejecting edges that leave the grid or already exist. If none works, advance by one and try again. Save the dot where a legal edge starts. A bonus turn starts with a fresh jump from that dot.',
		example: 'Number three rows of four dots from 1 to 12. A jump of 5 from 10 lands on 3. If 3 and 4 are blocked and the only free edge at 5 goes to 9, draw 5–9 and remember 5.',
		check: 'Where does this player look first on a bonus turn?',
		answer: 'At 10. Add 5 to the saved dot 5. Starting from the other endpoint 9 would incorrectly send the player to 2.',
		practice: ['fence-relay', 'ring-draft'],
		papers: [[2017, 'ac']]
	},
	{
		id: 'q2-capture-chain', skill: 'rules-and-ties', title: 'Show a whole chain of scoring moves',
		recognise: 'A player who completes a cell moves again. The usual move policy has been lifted and you want the highest possible final score.',
		method: 'Bound the score by adding all unclaimed cells to the player’s current score. Look for a cell with one missing edge. Draw it and update every adjacent cell. A chain in which every move scores can keep the opponent out until the end. If it claims every available cell, it proves the bound is attainable.',
		example: 'Three boxes lie in a row. All edges are drawn except the two dividers and the far right edge. Draw the left divider to close the first box. The second now needs just the right divider. Draw that, then the far right edge. The same player wins all three.',
		check: 'Why would drawing the right divider first break this argument?',
		answer: 'The middle box would still lack its left divider and the last box would still lack its right edge. Neither closes, so the opponent gets a turn.',
		practice: ['fence-relay'],
		papers: [[2017, 'b']]
	},
	{
		id: 'q2-final-move', skill: 'grid-rules', title: 'Locate the last move from the number of cells it completes',
		recognise: 'The board finishes completely filled. A rule limits how many cells can finish in one move.',
		method: 'Every cell touching the last move was missing exactly that part. The move must complete all of them. Count how many cells touch each kind of position, including the boundary cases. Use the scoring limit to rule out positions and say where the last move must lie.',
		example: 'Mark the vertices of a rectangular grid one by one. A tile finishes when its four corners are marked. Interior vertices touch four tiles, side vertices away from corners touch two, and corners touch one. If no move finishes several tiles, the last vertex must be a corner.',
		check: 'Now allow several tiles to finish together. On a board of at least two rows and two columns, could a corner be the last vertex if the last move finished exactly two tiles?',
		answer: 'No. A corner touches only one tile. An interior vertex would finish four, so the last vertex must be on a side away from the corners.',
		practice: ['fence-relay', 'board-claims'],
		papers: [[2017, 'd']]
	},
	{
		id: 'q2-perimeter', skill: 'grid-rules', title: 'Walk a boundary one directed edge at a time',
		recognise: 'A player stands on an edge, and a corner can belong to several boundary segments.',
		method: 'Orient exposed sides with filled cells on the right. At the end of each side, look back along it and scan clockwise to the first outgoing boundary edge. This follows the same empty region at a shared corner. Finish a lap on the original directed edge.',
		example: 'On a unit square, the top edge points east. At its right end look west, then sweep clockwise. The outgoing right edge points south.',
		check: 'How many steps take you across the straight top of three adjacent unit squares?',
		answer: 'Three. Each unit edge consumes a step, including when the direction stays the same. A change of heading alone is a poor step counter.',
		foundations: ['bank-glazed-edges'],
		practice: ['triangular-tile-boundary', 'triangle-patrol'],
		papers: [[2021, 'abcd']]
	},
	{
		id: 'q2-growing-boundary', skill: 'grid-rules', title: 'Separate a proposed move from a delayed placement',
		recognise: 'A marker moves before the board changes. The chosen starting place still matters at the end.',
		method: 'Save the starting edge and its empty neighbour. When a future score triggers an early stop, take at least one step before testing and keep the board unchanged while moving. Fill the saved starting neighbour, cancel shared sides and check every marker against the reset rule. Inspect every scoring pattern containing the new cell.',
		example: 'A triangle placed against two exposed sides hides both and contributes one new side. The total exposed count falls by one. A marker on either hidden side needs attention.',
		check: 'For a larger triangle scored by its three outer cells, how can you check a newly added corner locally?',
		answer: 'Try each adjacent triangle as the centre. Inspect its other two edge neighbours as the remaining corners. The centre’s own label is irrelevant to a corners-only rule.',
		practice: ['triangle-patrol', 'triangular-tile-boundary'],
		papers: [[2021, 'abcd']]
	},

	// Local history and long walks
	{
		id: 'q2-tree-code', skill: 'ordered-state', title: 'Reconstruct a tree from leaf removals',
		recognise: 'A code records the neighbour of the smallest leaf each time a leaf is removed.',
		method: 'Count each label in the unread code. Choose the smallest remaining label with count zero. Join it to the next code label, remove the leaf and decrease that label’s count. Connect the final two vertices. Check the code by repeatedly removing the smallest leaf and recording its neighbour. If only the first few edges matter, compare those undirected pairs together when their order is unrestricted.',
		example: 'With labels 1 to 5 and code 3, 3, 1, the first leaf is 2. It joins 3. Label 3 still appears once, so the next leaf is 4.',
		check: 'Which final two edges complete that tree?',
		answer: 'Join 3 to 1 once the second 3 is consumed. Then join the two remaining labels, 1 and 5. Five vertices need four edges.',
		practice: ['bank-signal-tree', 'tree-rotors'],
		papers: [[2020, 'abd']]
	},
	{
		id: 'q2-parity', skill: 'ordered-state', title: 'Tell whether the current visit is odd or even',
		recognise: 'Each visit ends in one departure, and only odd or even counts affect the next choice.',
		method: 'Store one bit per directed exit. On the first visit there have been zero departures, so zero exits have odd counts. Every departure flips exactly one bit. The number of odd exits changes by one either way, switching its parity. On arrival the current visit has no departure yet, so its number has the opposite parity to the count of odd exits.',
		example: 'Exit counts 3, 2, 1 sum to six departures, so this is visit seven. Even if only the odd or even lights are visible, two odd exits tell us that the current visit is odd.',
		check: 'What changes if the next departure uses the exit with count 3?',
		answer: 'It becomes 4. The number of odd exits drops from two to one, so the following visit has even parity. Either direction of a single flip changes parity.',
		foundations: ['rail-switch-log'],
		practice: ['parity-switches', 'tree-rotors'],
		papers: [[2020, 'ac']]
	},
	{
		id: 'q2-switches', skill: 'ordered-state', title: 'Remember the incoming track and each switch',
		recognise: 'The exit depends on the way a traveller arrived and on earlier visits to that junction.',
		method: 'Store (previous, current) and the switch settings separately. Tabulate exits and updates by entry port. An arrival on a branch may set a pointer while an arrival on the stem may read it and then flip it. Advance to (current, next). For simultaneous travellers check conflicts before committing either move.',
		example: 'A gate initially points left and flips after a front arrival. Its first front visitor takes the left path. A visitor at a different gate cannot consume its next turn.',
		check: 'If two trains propose P to Q and Q to P, is comparing only destinations enough?',
		answer: 'No. They use the same physical track. Compare unordered endpoints for track conflicts and separately check simultaneous visits to the same junction.',
		foundations: ['shuttle-stations', 'bank-storehouse-heater'],
		practice: ['rail-switch-log', 'tree-rotors'],
		papers: [[2012, 'abd']]
	},
	{
		id: 'q2-expiry', skill: 'rules-and-ties', title: 'Give each trail mark a last blocked move',
		recognise: 'A walker tries directions in order, and the oldest obstacle disappears at a specified point in a move.',
		method: 'Read one command, turn once and try the fallback directions without advancing the clock. Keep the successful heading. If the lifetime T includes the move j that left a mark, erase it after move j + T − 1. Stop when every direction fails. If marks can be renewed, use the latest expiry for each location and ignore any earlier expiry it replaced.',
		example: 'A mark left on move 3 with lifetime 4 has age one after that move. It blocks attempts 4 through 6. A walker trying to enter on move 6 still has to turn away. On move 7 that cell is available.',
		check: 'If two directions fail and the third works, how many commands and moves were used?',
		answer: 'One of each. The first two attempts consume no extra time. Record the successful direction for the next relative turn.',
		foundations: ['quarter-turn-log', 'bank-claim-log', 'bank-clay-hoppers'],
		practice: ['chalk-walk', 'drifting-trail', 'maintenance-beacons'],
		papers: [[2019, 'abcd']]
	},
	{
		id: 'q2-drift', skill: 'repeat-state', title: 'Recognise a route that repeats elsewhere',
		recognise: 'A walker on an unbounded uniform grid carries only a finite trail and a repeating instruction tape.',
		method: 'Subtract the walker’s position from every active mark. Keep the marks in age order, with heading and next instruction. If this relative state repeats, future steps repeat with the same displacement. Check that no fixed obstacle or destination breaks translation symmetry.',
		example: 'At two matching stages a walker is at (1, 2) and (4, 1). One period adds (3, −1). Two more periods from the second stage reach (10, −1).',
		check: 'Would matching only the set of relative marks prove that this pattern repeats?',
		answer: 'No. If a different mark expires first, a later move may change. Include the ages or the ordered history needed to recover them.',
		practice: ['drifting-trail', 'repeating-route'],
		papers: [[2019, 'd']]
	},
	{
		id: 'q2-trail-limit', skill: 'repeat-state', title: 'Test a proposed maximum trail lifetime',
		recognise: 'Changing when obstacles disappear can send the walker down a different route. A trap at one lifetime need not rule out longer lifetimes.',
		method: 'For each candidate, look for a trap or a repeated state including the heading, next command and trail in age order relative to the walker. A repeat certifies that lifetime works. A maximum also needs an upper bound. If a permanent trail traps the walker, every lifetime that leaves all those marks in place until the trap must fail too.',
		example: 'Start facing north on an empty grid. Repeat the turns left, right, left. Move one square each time, turning right until clear or trapped. Mark the square just left and include that move in the lifetime. With lifetime 17 the walker stops after 22 moves. With lifetime 19 the states after 42 and 66 moves match. With permanent marks the walker stops after 19 moves.',
		check: 'Which lifetime is greatest for this tape, and why would stopping the search at the first trap fail?',
		answer: 'Lifetime 19 works by the repeat. For every lifetime of 20 or more, all marks are still present when the walker tries move 20, so the same trap occurs. The failure at 17 alone could have hidden a longer working lifetime.',
		practice: ['drifting-trail'],
		papers: [[2019, 'd']]
	},
	{
		id: 'q2-full-cycle', skill: 'repeat-state', title: 'Prove a repeat or rule out a future event',
		recognise: 'A deterministic process may run forever, or a requested step is far beyond the simulation limit.',
		method: 'At the same phase of each turn, record everything that determines the next turn. A repeated state forces the same future. In a finite state space a non-terminating run must repeat. For a distant step, skip only full periods after the first occurrence. If the task asks for a running total, add the gain from one period for every period skipped.',
		example: 'If the state after 4 moves returns after 10, its period is 6. Step 23 matches step 5, since 23 − 4 leaves remainder 1 on division by 6.',
		check: 'Can the first collision occur later if a complete state has already repeated without a collision?',
		answer: 'No. The future repeats the already checked transitions. Include both travellers, directions and all changing switches in that state.',
		foundations: ['shuttle-stations', 'follow-the-notes'],
		practice: ['two-step-dial', 'sweeper-endpoint', 'reservoir-lamps', 'tidal-ferry-boarding', 'ring-exchange'],
		papers: [[2022, 'c'], [2019, 'd'], [2015, 'b'], [2012, 'd'], [2010, 'd'], [2007, 'a']]
	},
	{
		id: 'q2-route-groups', skill: 'repeat-state', title: 'Predict a route with unknown switches',
		recognise: 'Different switch settings can send a train to different stations in the same row.',
		method: 'Group stations by row. For each pair (previous row, next row), check every possible arrival and switch choice. If all lead to the same following row, the pair determines the next pair. Write down the cycle, reduce the step count by its period and report both rows in travel order.',
		example: 'A shuttle runs between zones A and C via B, turning round at both ends. Switches choose the platform within each zone. The directed trips are A→B, B→C, C→B, B→A, then A→B again.',
		check: 'Starting on A→B, which trip follows 23 station visits? Would knowing just that the shuttle is approaching B suffice?',
		answer: 'The remainder is 3 after five complete cycles, so it is on B→A. On a trip towards B the shuttle could be arriving from either side, with different exits. The incoming direction matters.',
		practice: ['rail-switch-log', 'repeating-route'],
		papers: [[2012, 'c']]
	},
	{
		id: 'q2-stride', skill: 'repeat-state', title: 'Combine two motions on the same dial',
		recognise: 'An index advances while the row it reads also turns.',
		method: 'Number the slots from zero. Combine the signed shifts per step before reducing modulo the size. A stride s on n slots visits n divided by gcd(n, s) distinct slots. The first return comes when the total shift is a multiple of n.',
		example: 'On 12 slots the reader moves forward one and the row moves back two. The observed slot advances by three, visiting 0, 3, 6, 9, then 0.',
		check: 'Could rearranging 12 distinct labels let this reader see all 12?',
		answer: 'No. The four visited slots are determined by movement alone. Changing their contents cannot add a fifth slot.',
		practice: ['numbered-dial', 'rotating-alphabet', 'paired-dials'],
		papers: [[2018, 'ac'], [2008, 'ab']]
	},
	{
		id: 'q2-joint-period', skill: 'repeat-state', title: 'Combine independent permutation cycles',
		recognise: 'A fixed rearrangement is applied repeatedly and several items must return together.',
		method: 'Follow each position until its cycle closes. A tracked item returns on multiples of its cycle length. Take the least common multiple of the required lengths. If cycles start at different times, first check for a coincidence within one joint period after both begin. To maximise a period over all permutations, try partitions of the available positions into cycle lengths.',
		example: 'A cycle of four positions and a disjoint cycle of six return together after 12 rounds. Multiplying the lengths would count two joint periods.',
		check: 'If all tracked items lie in the four-cycle, must you wait for the six-cycle?',
		answer: 'No. The tracked positions return after four steps. Include the other cycle only when its return affects the requested result.',
		practice: ['follow-the-notes', 'paired-dials', 'shuffle-and-split', 'seal-press-timings'],
		papers: [[2018, 'd'], [2026, 'a']]
	},

	// Further board rules and written arguments
	{
		id: 'q2-cascade', skill: 'grid-rules', title: 'Keep processing cells that cross a threshold',
		recognise: 'An update can trigger more updates, including at a cell already processed.',
		method: 'Queue eligible cells. Recheck each when removed, distribute a full batch and queue newly eligible neighbours. Revisit the source if it still qualifies. Finish the cascade before the next addition. For an infinite grid, store changed cells by coordinate, including those outside the printed window.',
		example: 'A site with 9 units sends one unit in each of four directions twice, leaving 1. A neighbour that began with 2 now has 4 and can send a unit back.',
		check: 'An initially empty site just outside a rectangular window has one neighbour inside. Before any outside site sends a batch, how could this one reach the threshold of four?',
		answer: 'Only its inside neighbour can supply it, one unit per batch. That neighbour must send four batches. Try repeated additions at the boundary and trace the first return. Count units on both sides of the boundary when checking the total.',
		foundations: ['counter-queue', 'open-neighbours'],
		practice: ['relief-cascade'],
		papers: [[2016, 'abc']]
	},
	{
		id: 'q2-cascade-bound', skill: 'grid-rules', title: 'Prove how many units a cascade needs',
		recognise: 'A site must send several batches. Counting everything it sends can overestimate the required supply because some units may return.',
		method: 'Pause just after the required batch. A neighbour that never sent a batch still holds every unit it received. For a neighbour that did send, count the unit just received and one surviving unit for each of its other edges. Check that different neighbours claim different edges. Then find a way to attain the bound.',
		example: 'On an infinite tree each site has three neighbours and sends one unit to each when it has three. Just after the hub sends its third batch, each neighbour either kept three units or just got one and previously used its two other edges.',
		check: 'Why can you count a surviving unit for each of those other edges, even if units moved back and forth?',
		answer: 'Look at the last crossing of each edge. Its receiver cannot have sent a batch since then, as that would have sent a unit back across the edge. The neighbours share no edges, so three groups of three units are needed. Adding nine units at the hub one at a time attains the bound.',
		practice: ['relief-cascade'],
		papers: [[2016, 'b']]
	},
	{
		id: 'q2-undo-cascade', skill: 'grid-rules', title: 'Find two starts with the same final grid',
		recognise: 'You know where the last unit was added, but a cascade may have sent a unit back to that site.',
		method: 'Trigger a return to the addition site. If the stable final grid contains a unit there, remove one from that site to form a second possible start. Replay both starts with the same addition and compare every cell, including any beyond the printed area.',
		example: 'At three tokens a hub sends one to each of P, Q and R. At two tokens P sends one back to the hub and one to S. The other boxes only store tokens. Start with two at the hub and one at P. Adding at the hub triggers both sends, leaving one each at the hub, Q, R and S.',
		check: 'Which other stable start gives that same result after adding at the hub, with no transfers?',
		answer: 'Put one each at Q, R and S. Leave P and the hub empty. The addition puts one at the hub, giving exactly the same five counts as the cascade.',
		practice: ['relief-cascade'],
		papers: [[2016, 'd']]
	},
	{
		id: 'q2-proposals', skill: 'grid-rules', title: 'Reject a placement without rewinding its generator',
		recognise: 'A rule generates candidate positions. A failed attempt changes the next proposal.',
		method: 'Consume every required generator value before testing a proposal. Check the entire footprint for bounds, overlaps and forbidden neighbours. Commit only a legal placement. For layout counts, try each distinct footprint and undo it afterwards. To find cells that must stay empty after one relocation, lift each piece in turn and mark the union of occupied cells across all legal new layouts.',
		example: 'A two-cell bar starts on the right edge and points right. The proposal fails, but its position and direction values have both been used.',
		check: 'Should a one-cell piece pointing up and the same piece pointing right count twice?',
		answer: 'They occupy the same cells. Count one footprint for distinct layouts, while preserving the direction if a simulation asks for the recorded proposal.',
		practice: ['seeded-fleet'],
		papers: [[2015, 'abcd']]
	},
	{
		id: 'q2-ports', skill: 'grid-rules', title: 'Trace circuits through matching ports',
		recognise: 'A line crosses between tiles only if the two sides match. One tile can carry separate lines.',
		method: 'Build a graph per colour, joining matching ports across shared sides. With two ports per tile, a component is a circuit exactly when every vertex has degree two. To cover the board with circuits of one colour, fill in row order. Match the presence or absence of that colour above and to the left. Reject any port of that colour facing off the board.',
		example: 'A path of five tiles has two ends of degree one. Bringing their cells next to each other closes the path only if the free ports face each other.',
		check: 'Why must a closed circuit through side neighbours of a square grid have even length?',
		answer: 'Colour the grid like a chessboard. Each step changes colour, so returning to the starting cell requires an even number of steps. Both sums of circuit lengths and differences between those sums stay even.',
		practice: ['pipe-circuits', 'bank-mirror-tiles'],
		papers: [[2014, 'abcd']]
	},
	{
		id: 'q2-slides', skill: 'rules-and-ties', title: 'Generate a full turn from maximal slides',
		recognise: 'A piece slides until blocked, then another piece may move on the changed board.',
		method: 'Slide to the last free cell and discard zero-length moves. Count a slide ending the game once. Otherwise vacate the origin, occupy the destination and try every legal second slide. For a fixed strategy, check that the designated piece can still move before accepting a nonterminal first slide.',
		example: 'In a row P.N.., sliding N to the right leaves P...N. P can then reach the fourth cell because N has vacated the third.',
		check: 'When looking backwards, can you always slide to the farthest possible origin?',
		answer: 'No. A forward slide can start partway along a free line. For each possible player, undo the second slide first. Try every legal origin for both slides, replay forwards and keep each distinct starting board that works.',
		foundations: ['workshop-exits'],
		practice: ['maximum-slides'],
		papers: [[2013, 'abc']]
	},
	{
		id: 'q2-piles', skill: 'ordered-state', title: 'Keep a pile intact through each merge',
		recognise: 'A whole stack moves, legal moves depend on top items, and several policies start from the same deal.',
		method: 'Keep the top and size for each pile when those alone affect later decisions. Merge in the stated order and close the gap before testing new distances. Copy the original deal for each policy. For proofs, identify neighbours that no later move can separate.',
		example: 'Move a pile with top J and size 3 onto one with top K and size 2. The new pile has top J and size 5. The two stacks now occupy one place.',
		check: 'If two single cards were merged first, can moving entire piles later separate them?',
		answer: 'No. A whole-pile merge only joins blocks at their ends. If the first merge required matching cards, those two cards stay adjacent and matching even when the finished stack is dealt out again in order.',
		foundations: ['bank-receipt-strip'],
		practice: ['bank-crate-hoist', 'badge-stacks'],
		papers: [[2011, 'ad']]
	},
	{
		id: 'q2-cube', skill: 'rules-and-ties', title: 'Track the cube separately from its heading',
		recognise: 'Turning changes where a piece will travel. Rolling changes which faces point up and sideways.',
		method: 'Name all six faces by their current directions. Read and update the cell, choose the new heading, then permute the four moving faces together. Check the movement boundary separately from the printed window. For a prescribed route through distinct cells, multiply the counts of starting values that permit each turn.',
		example: 'On an eastward roll, west becomes top, top becomes east, east becomes bottom and bottom becomes west. North and south stay fixed.',
		check: 'If an eastward roll wraps from the last column to the first, do the faces still change?',
		answer: 'Yes. Wrapping changes the destination coordinate only. Four successive eastward rolls restore the starting orientation even if one wraps.',
		foundations: ['quarter-turn-log', 'cube-trail'],
		practice: ['labelled-cube-walk'],
		papers: [[2010, 'abd']]
	},
	{
		id: 'q2-roll-sequences', skill: 'enumerate', title: 'Count roll sequences that return to a square',
		recognise: 'A short walk allows free choice of direction. Returning to the start and restoring the top face are separate conditions.',
		method: 'Branch over all four directions at each roll, ignoring any earlier steering rule that has been lifted. Carry position and orientation down each branch. At the required length, test the position and the top face separately. Count every successful direction string, even when several finish in the same state.',
		example: 'On an open plane, east then west restores both the starting square and the original faces. North then south does the same. These are two different walks.',
		check: 'How many two-roll walks on that plane return to the starting square with a different top face?',
		answer: 'None. Each of the four first rolls forces its exact inverse to get back. In two rolls the position test alone would have accepted four walks.',
		practice: ['cube-trail', 'labelled-cube-walk'],
		papers: [[2010, 'c']]
	},
	{
		id: 'q2-refill', skill: 'grid-rules', title: 'Remove groups together, then refill',
		recognise: 'A round scores groups on the old board. The fall and refill may make new groups.',
		method: 'Find all eligible components on one snapshot. If there are none, apply the stopping rule before scoring. Otherwise score their original sizes and remove their union. Compact each column in order. Refill from the specified end, saving the cumulative score and a separate supply position per column across commands.',
		example: 'A column reads A..B from top to bottom. After gravity it reads ..AB. If C drops first and D next, it becomes DCAB.',
		check: 'A new group appears as pieces fall. Can it contribute to the score already calculated?',
		answer: 'No. It belongs to the next snapshot. Scoring it immediately can make the answer depend on which column you processed first.',
		foundations: ['drop-a-column', 'one-ink-tick', 'queue-in-ticks', 'lc-733-flood-fill'],
		practice: ['one-click-fall'],
		papers: [[2009, 'a']]
	},
	{
		id: 'q2-score-bound', skill: 'enumerate', title: 'Pair a score bound with a construction',
		recognise: 'You must produce a layout with a given score or find the greatest score possible.',
		method: 'First ignore geometry and list possible group sizes within the cell budget. Factor a target product or bound what remains available. Then draw a legal layout or give a legal move sequence that meets the bound. Recount connected groups to check for accidental merges.',
		example: 'Six cells split into groups of size at least two. The products for 6, 4 + 2, 3 + 3 and 2 + 2 + 2 are 6, 8, 9 and 8. Two differently coloured rows of three attain 9.',
		check: 'Why would two rows of three in the same colour spoil the construction?',
		answer: 'The rows touch along edges, so they form one group of six. A numerical split alone does not prove it can be realised.',
		practice: ['one-click-fall'],
		papers: [[2009, 'bc']]
	},
	{
		id: 'q2-reversibility', skill: 'ordered-state', title: 'Test whether an earlier state is determined',
		recognise: 'Given a result and a known action, can you always reconstruct the starting state?',
		method: 'Keep every given input fixed. For a one-to-one operation build its inverse and undo a sequence in reverse order. For a claim of uniqueness, look for two legal starts producing exactly the same observation. Check both forwards, including any hidden state the question supplies.',
		example: 'A dial adds one but stops at 4. Starts 3 and 4 both end at 4. With wraparound on a five-position dial, only 3 would end at 4.',
		check: 'If every port in a fixed wiring is paired with exactly one other port, where does a return trip from the partner finish?',
		answer: 'At the original port. The same connection can be followed both ways, provided the wiring stays fixed between the two trips.',
		practice: ['numbered-dial', 'rotor-roundtrip', 'relief-cascade'],
		papers: [[2026, 'b'], [2016, 'd'], [2013, 'c'], [2008, 'abd']]
	},
	{
		id: 'q2-legal-replies', skill: 'rules-and-ties', title: 'Distinguish a legal move from a safe move',
		recognise: 'A player wants an immediate win, then a move which avoids an immediate losing reply.',
		method: 'List all legal moves before applying the strategy. For each move, test whether any reply leaves the original player unable to move. Apply the stated fallback when every choice is unsafe. To prove mobility on a ring, split by the vacancy’s location. Check what the centre piece can reach and where two different colours must meet on a full ring.',
		example: 'Move A leaves two replies, one of which wins for the opponent. Move B leaves three replies and none wins immediately. B is the safer choice.',
		check: 'If move C leaves no legal reply and the player without a move loses, where should C rank?',
		answer: 'First. C wins now. Checking only for dangerous replies would group it with moves that merely survive one more turn.',
		practice: ['ring-exchange'],
		papers: [[2007, 'abc']]
	},
	{
		id: 'q2-local-proof', skill: 'grid-rules', title: 'Turn a local rule into a proof',
		recognise: 'A written part asks whether every layout works or whether some result is impossible.',
		method: 'Identify what a single step forces. For an impossibility proof, show that the constraint holds at every step. To refute an “always” claim, give a legal example and show why every possible choice fails there.',
		example: 'Three regions touching each other in pairs cannot use only two colours if neighbours must differ. Whichever colour the first takes, both others would need the remaining colour.',
		check: 'Does a chain of three touching regions give the same obstruction?',
		answer: 'No. The ends can share a colour if they do not touch. Show all required contacts in the diagram, including the contact between the ends.',
		practice: ['pipe-circuits', 'one-click-fall'],
		papers: [[2014, 'd'], [2009, 'd']]
	}
];
