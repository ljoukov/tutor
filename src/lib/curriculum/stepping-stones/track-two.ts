export const trackTwoSteppingStones = {
	'jetty-repairs': [
		['bank-pond-drainage', 'Separate enclosed pools from water connected to the edge before handling repairs.'],
		['safe-regions', 'Find a connected area and check what touches its boundary.']
	],
	'corner-flags': [
		['open-neighbours', 'Check which cells share a side with a marked cell.']
	],
	// Ordered state
	'parity-switches': [
		['rail-switch-log', 'Track each switch independently so that visiting one leaves the others unchanged.'],
		['bank-handicap-heats', 'Read the current counters for a pair of teams before updating just those teams.']
	],
	'counter-queue': [
		['bank-receipt-strip', 'Process additions and removals on one pile, including a removal when it is empty.']
	],
	'bank-crate-hoist': [
		['bank-receipt-strip', 'Keep track of the top of a stack as items arrive and leave one at a time.']
	],
	'bank-sound-takes': [
		['bank-receipt-strip', 'Add, remove and inspect the most recent item before allowing an undo to be reversed.']
	],
	'bank-ticket-gate': [
		['score-after-each-round', 'Track a balance through a sequence of increases and decreases.']
	],
	'bank-claim-log': [
		['bank-ticket-gate', 'Check whether a command can succeed and leave the balance unchanged if it fails.']
	],
	'bank-storehouse-heater': [
		['bank-first-breach', 'Decide which readings cross one threshold, paying attention to equality.']
	],
	'rail-switch-log': [
		['bank-storehouse-heater', 'Follow one two-state device through events that can change its setting or leave it alone.']
	],
	'cut-and-deal': [
		['bank-rotated-serial', 'Move items from the front to the back while keeping their order.'],
		['bank-rotating-drawer', 'Find where a large move ends before changing the size of the circle.']
	],
	'bank-museum-drawer': [
		['counter-queue', 'Add and remove items in order, including a removal when there is nothing left.']
	],
	'bank-quiet-console': [
		['bank-claim-log', 'Track a separate state for each parcel and handle an update to an existing entry.']
	],
	'deck-translator': [
		['bank-rotated-serial', 'Rotate one row and check what wraps from the front to the back.']
	],
	'badge-stacks': [
		['cut-and-deal', 'Draw from a shrinking circle without losing the next starting point.'],
		['bank-crate-hoist', 'Move a full stack without reversing the items in it.']
	],
	'rotating-alphabet': [
		['cut-and-deal', 'Build an output order by drawing repeatedly from a shrinking ring.'],
		['bank-rotating-drawer', 'Count round a fixed circle and check where a large move ends.']
	],
	'tree-rotors': [
		['bank-signal-tree', 'Reconstruct the tree from its leaf code before tracing any moves.'],
		['parity-switches', 'Trace a walk where each station remembers its own past departures to choose the next exit.']
	],
	'ring-draft': [
		['rotating-alphabet', 'Count around a shrinking ring and resume at the next item, using one fixed step size.'],
		['bank-rotating-drawer', 'Find the destination of a very large move around a fixed circle.']
	],
	'ipsc-last-in-queue': [
		['bank-return-desk', 'Remove a ticket from the middle of a queue while preserving the order of the rest.']
	],
	'bank-return-desk': [
		['counter-queue', 'Add people at the back and serve them from the front in arrival order.']
	],
	'bank-peg-loop': [
		['numbered-dial', 'Wrap a pointer around a ring in either direction.'],
		['cut-and-deal', 'Keep the next position correct when removing an item from a ring.']
	],
	'bank-margin-editor': [
		['bank-receipt-strip', 'Add to and remove from the end of a sequence, including when it is empty.'],
		['bank-crate-hoist', 'Move items between the ends of two stacks and keep track of which item moves next.']
	],

	// Turns and tie-breaks
	'cube-trail': [
		['quarter-turn-log', 'Record the new direction after each quarter turn when only one signpost moves.']
	],
	'queue-in-ticks': [
		['stone-removals', 'Compare neighbouring colours along a single row before making changes.']
	],
	'lc-1275-tic-tac-toe': [
		['bank-split-nameplate', 'Separate odd and even positions in a list to tell which moves belong to each player.']
	],
	'shortest-checkout': [
		['bank-warmest-room', 'Keep the first candidate in a specified order when the best values tie.']
	],
	'bank-handicap-heats': [
		['shortest-checkout', 'Break a tie using a fixed order, then update the winner before the next decision.'],
		['bank-warmest-room', 'Compare records with one score and keep the earliest when scores tie.']
	],
	'cf-144a-arrival-of-the-general': [
		['bank-warmest-room', 'Find the first occurrence of a maximum when several entries share it.']
	],
	'board-claims': [
		['bank-glazed-edges', 'Distinguish edges shared by two cells from exposed sides.'],
		['bank-hex-gate-latches', 'Change a shared edge from one side and read the change from the other.']
	],
	'ring-exchange': [
		['maximum-slides', 'Check the available second moves on a board already changed by the first move.'],
		['tray-neighbours', 'List all legal slides into one empty space, keeping track of the new vacancy.']
	],
	'labelled-cube-walk': [
		['quarter-turn-log', 'Track the current heading through a sequence of relative turns.'],
		['cube-trail', 'Follow which face ends up on top when the direction of each roll is given.']
	],
	'maximum-slides': [
		['workshop-exits', 'Trace the open squares in a slide direction up to a wall or the board edge.']
	],
	'seeded-fleet': [
		['bank-gallery-tile', 'Convert a single tile number to a row and column.'],
		['bank-aisle-lamps', 'Trace straight runs on a grid and check where they stop.']
	],
	'fence-relay': [
		['board-claims', 'Track one physical edge even when two neighbouring cells refer to it.'],
		['lc-1275-tic-tac-toe', 'Update the board and check for a completed shape after each move.']
	],
	'chalk-walk': [
		['repeating-route', 'Carry the walker’s position and heading from one pass through an instruction tape to the next.'],
		['bank-claim-log', 'Track the exact time when a record stops being active.']
	],
	'river-claims': [
		['safe-transfer', 'Check how moving one piece changes the connected regions.'],
		['bank-handicap-heats', 'Apply multiple tie-breaks to the current state before updating it.']
	],
	'bank-snack-counter': [
		['bank-handicap-heats', 'Choose a winner by comparing several values in order before updating anything.']
	],
	'bank-repair-benches': [
		['shortest-checkout', 'Assign the next arrival to the best available queue with a fixed rule for ties.'],
		['bank-claim-log', 'Check what is available when an event lands exactly at an expiry time.']
	],
	'bank-water-ration': [
		['bank-snack-counter', 'Apply ordered priorities to eligible stock and update only the chosen source.']
	],

	// Grid updates and geometry
	'triangle-patrol': [
		['triangular-tile-boundary', 'Identify which triangle sides face the outside and which face enclosed cells.'],
		['numbered-dial', 'Find the position after a move that can go round a ring several times.']
	],
	'three-stamps': [
		['joined-tiles', 'Join two pieces without overlap and recognise identical prints after sliding them.']
	],
	'open-neighbours': [
		['courier-returns', 'Work out which coordinate changes for each of the four directions.']
	],
	'bank-aisle-lamps': [
		['workshop-exits', 'Follow four straight lines from one starting square until a wall or edge stops each line.']
	],
	'bank-roof-views': [
		['bank-warmest-room', 'Recognise when a new reading strictly exceeds the highest one so far.'],
		['bank-aisle-lamps', 'Count a square only once even when several lines of sight reach it.']
	],
	'bank-glazed-edges': [
		['open-neighbours', 'Check all four edge neighbours and handle cells at the boundary.']
	],
	'bank-shared-hex-edges': [
		['open-neighbours', 'Use a tile’s coordinates to decide whether a side has a neighbour.']
	],
	'bank-hex-gate-latches': [
		['bank-shared-hex-edges', 'Recognise both names for the same hex edge and tell shared edges from borders.'],
		['bank-glazed-edges', 'Distinguish exposed edges from sides shared with neighbours on a square grid.']
	],
	'one-ink-tick': [
		['open-neighbours', 'Check which cells share an edge with a given tile.'],
		['bank-retired-colours', 'Decide all changes from the original neighbours before making any of them.']
	],
	'lc-733-flood-fill': [
		['open-neighbours', 'Find neighbours across shared edges without stepping outside the grid.']
	],
	'safe-regions': [
		['lc-733-flood-fill', 'Visit all cells in one connected region without processing a cell twice.']
	],
	'one-click-fall': [
		['lc-733-flood-fill', 'Find a connected group of equal letters.'],
		['drop-a-column', 'Let surviving tiles fall while preserving their order.']
	],
	'relief-cascade': [
		['open-neighbours', 'Identify the destinations of orthogonal moves and which ones leave the board.']
	],
	'triangular-tile-boundary': [
		['shape-cavities', 'Distinguish an enclosed region from empty cells that can reach the outside.'],
		['bank-glazed-edges', 'Count exposed sides without treating corner contact as a shared edge.']
	],
	'shape-cavities': [
		['lc-733-flood-fill', 'Find the full connected area reached from a cell.']
	],
	'safe-transfer': [
		['safe-regions', 'Decide whether an entire connected region contains just one colour.']
	],
	'hex-edge-rounds': [
		['bank-hex-gate-latches', 'Read and change one shared edge using either of its names.'],
		['board-claims', 'Score cells by the marks on their edges, including ties and overwritten edges.']
	],
	'bank-mirror-tiles': [
		['bank-aisle-lamps', 'Trace a ray until it reaches a wall or leaves the board.'],
		['two-step-dial', 'See why revisiting a position with a different next move need not mean a loop.']
	],
	'bank-clay-hoppers': [
		['drop-a-column', 'Follow falling pieces in one column and keep the pieces that have settled.'],
		['open-neighbours', 'Check that a neighbouring square exists and is empty before using it.']
	],
	'bank-pond-drainage': [
		['lc-733-flood-fill', 'Trace the full connected area reached from one starting square.'],
		['shape-cavities', 'Find the regions that never touch the boundary before comparing their sizes.']
	],
	'bank-sorting-tray-tilts': [
		['drop-a-column', 'Slide a line of pieces into the available space without changing their order.'],
		['workshop-exits', 'Find how far a piece can travel in each direction before it hits a wall.']
	],
	'bead-rings': [
		['bank-rotated-serial', 'Change where a sequence starts while keeping its circular order.']
	],
	'joined-tiles': [
		['bank-glazed-edges', 'Distinguish a genuine shared side from a corner touch.'],
		['bead-rings', 'Count each design once when changing the starting point gives a different record of the same pattern.']
	],
	'shape-assembly': [
		['joined-tiles', 'Check joins for overlap and full-edge contact, then recognise translated duplicates.'],
		['painted-scraps', 'Recognise the same grid shape after a turn, a flip or both.']
	],

	// Parsing and nested input
	'prefix-families': [
		['bank-list-expression', 'Evaluate one bracketed recipe at a requested position, keeping left and right lookups in order.']
	],
	'deepest-brackets': [
		['score-after-each-round', 'Track a total that rises and falls as you scan from left to right.']
	],
	'ipsc-left-to-right-calculator': [
		['score-after-each-round', 'Apply each change to the previous result in input order.']
	],
	'partner-bracket': [
		['deepest-brackets', 'Track which levels are open as you read a bracketed expression.']
	],
	'lc-394-decode-string': [
		['partner-bracket', 'Find where a nested group closes before continuing with the surrounding text.']
	],
	'bank-list-composition': [
		['read-the-label', 'Practise using a position to look up one item in a sequence.']
	],
	'bank-list-expression': [
		['bank-list-composition', 'Evaluate a two-list expression before combining several list operations.'],
		['partner-bracket', 'Find where an inner expression ends before returning to the outer one.']
	],
	'nested-lookup': [
		['bank-lazy-flat-blocks', 'Locate a letter in a huge repeated block without writing the whole message.'],
		['lc-394-decode-string', 'Separate nested repetitions from the text immediately around them.']
	],
	'quoted-delimiters': [
		['partner-bracket', 'Match a closing bracket to the innermost open group.'],
		['bank-receipt-strip', 'Inspect and remove the most recent item, including when a removal is attempted on an empty pile.']
	],
	'repeated-sales': [
		['lc-394-decode-string', 'Trace how a repeat inside another repeat contributes to the expanded result.'],
		['gallery-labels', 'Keep a separate running total for each currently open group.']
	],
	'bank-lazy-flat-blocks': [
		['bank-rank-label-rolls', 'Find a position inside a sequence of blocks, some of which can be empty.'],
		['sequence-digit', 'Find a position in a long message by accounting for the blocks that precede it.']
	],
	'gallery-labels': [
		['partner-bracket', 'Identify the innermost open group as the input changes.'],
		['bank-receipt-strip', 'Find the top item after a sequence of additions and removals.']
	],
	'swatch-checksum': [
		['repeated-sales', 'Combine the contribution of a nested block across many repeated copies.'],
		['bank-lazy-flat-blocks', 'Track where one repeated block ends and the next begins without expanding the text.']
	],
	'stage-cue-values': [
		['gallery-labels', 'Process nested scopes in the order they open and close.'],
		['bank-sound-takes', 'Keep enough information about earlier edits to restore a previous state.']
	],
	'service-loads': [
		['gallery-labels', 'Identify which entries belong to each level of a nested hierarchy.'],
		['repeated-sales', 'Include the total of a completed inner group in its parent’s total.']
	],

	// Cycles and events
	'drifting-trail': [
		['chalk-walk', 'Trace a turn and its retries on a marked grid. Check when this exercise removes a mark.'],
		['two-step-dial', 'Check the phase of a repeating instruction as well as the current position.']
	],
	'shuttle-stations': [
		['bank-list-composition', 'Use the value at one position as the position for the next lookup.'],
		['read-the-label', 'Look up one digit at a given position, counting from one.']
	],
	'follow-the-notes': [
		['shuttle-stations', 'Follow a sequence of signs for a fixed number of moves and record the places visited.']
	],
	'paired-dials': [
		['follow-the-notes', 'Trace a walk with one possible move at each step until a visit repeats.'],
		['two-step-dial', 'Identify a repeat by checking two values together.']
	],
	'two-step-dial': [
		['numbered-dial', 'Wrap a turn around a dial before adding a second kind of turn.']
	],
	'repeating-route': [
		['quarter-turn-log', 'Work out the heading after one tape of turns.'],
		['courier-returns', 'Work out the net displacement from a sequence of grid moves.']
	],
	'rotor-roundtrip': [
		['deck-translator', 'Translate one letter at a time using an ordering that changes between letters.'],
		['numbered-dial', 'Wrap positive and negative offsets to valid positions.']
	],
	'pipe-circuits': [
		['bank-shared-hex-edges', 'Read matching sides from the two cells that touch one edge.'],
		['lc-733-flood-fill', 'Visit a whole connected component once.']
	],
	'shuffle-and-split': [
		['follow-the-notes', 'Follow a fixed mapping from position to position until a visit repeats.'],
		['repeating-pairs', 'Use a cycle to find the result after a huge number of steps.']
	],
	'seal-press-timings': [
		['bell-events', 'Handle an instant that belongs to both repeating schedules.'],
		['bank-two-departures', 'Find the first shared event when the two schedules start at different times.']
	],
	'sweeper-endpoint': [
		['two-step-dial', 'Recognise when both a position and the next instruction have repeated.'],
		['follow-the-notes', 'Follow a fixed rule from one location to the next until a location repeats.']
	],
	'maintenance-beacons': [
		['bank-claim-log', 'Revise expiry times and check availability at the exact boundary.'],
		['bank-inspection-desk', 'Track many pending events and find the earliest deadline among them.']
	],
	'tidal-ferry-boarding': [
		['counter-queue', 'Serve groups from the front in their original order.'],
		['sweeper-endpoint', 'Predict a distant position when both the location and the next instruction can repeat.']
	],
	'reservoir-lamps': [
		['bank-signal-relay', 'Compute a circular row’s new lamps using only the old row.'],
		['repeating-pairs', 'Use a repeating sequence to find a value far beyond the first cycle.']
	]
} as const;
