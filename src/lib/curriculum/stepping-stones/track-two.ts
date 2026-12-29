export const trackTwoSteppingStones = {
	// Ordered state
	'cut-and-deal': [
		['bank-rotated-serial', 'Move items from the front to the back while keeping their order.']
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
		['cut-and-deal', 'Build an output order by drawing repeatedly from a shrinking ring.']
	],
	'tree-rotors': [
		['bank-signal-tree', 'Reconstruct the tree from its leaf code before tracing any moves.'],
		['rail-switch-log', 'Keep an independent departure pointer for each location.']
	],
	'ring-draft': [
		['cut-and-deal', 'Remove one item per turn and continue at the next item in the shrinking circle.']
	],
	'ipsc-last-in-queue': [
		['counter-queue', 'Track what changes at one end of a queue while the others keep their order.']
	],
	'bank-return-desk': [
		['counter-queue', 'Add people at the back and serve them from the front in arrival order.']
	],
	'bank-peg-loop': [
		['numbered-dial', 'Wrap a pointer around a ring in either direction.'],
		['cut-and-deal', 'Keep the next position correct when removing an item from a ring.']
	],
	'bank-margin-editor': [
		['bank-receipt-strip', 'Add to and remove from the end of a sequence, including when it is empty.']
	],

	// Turns and tie-breaks
	'board-claims': [
		['bank-glazed-edges', 'Distinguish edges shared by two cells from exposed sides.']
	],
	'ring-exchange': [
		['maximum-slides', 'Check the available second moves on a board already changed by the first move.'],
		['numbered-dial', 'Work with ring neighbours across the join between the last and first positions.']
	],
	'labelled-cube-walk': [
		['quarter-turn-log', 'Track the current heading through a sequence of relative turns.'],
		['numbered-dial', 'Handle a move from one end back to the other.']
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
		['quarter-turn-log', 'Keep the heading after a turn so the next command is relative to it.'],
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
		['shortest-checkout', 'Assign the next arrival to the best available queue with a fixed rule for ties.']
	],
	'bank-water-ration': [
		['bank-snack-counter', 'Apply ordered priorities to eligible stock and update only the chosen source.']
	],

	// Grid updates and geometry
	'bank-glazed-edges': [
		['open-neighbours', 'Check all four edge neighbours and handle cells at the boundary.']
	],
	'bank-shared-hex-edges': [
		['open-neighbours', 'Use a tile’s coordinates to decide whether a side has a neighbour.']
	],
	'bank-hex-gate-latches': [
		['bank-shared-hex-edges', 'Recognise both names for the same hex edge and tell shared edges from borders.']
	],
	'one-ink-tick': [
		['open-neighbours', 'Check which cells share an edge with a given tile.']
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
		['quarter-turn-log', 'Track direction separately from position.']
	],
	'bank-clay-hoppers': [
		['drop-a-column', 'Follow falling pieces one column at a time and keep the pieces that have settled.']
	],
	'bank-pond-drainage': [
		['lc-733-flood-fill', 'Trace the full connected area behind one starting square.']
	],
	'bank-sorting-tray-tilts': [
		['drop-a-column', 'Slide a line of pieces into the available space without changing their order.']
	],
	'bead-rings': [
		['bank-rotated-serial', 'Change where a sequence starts while keeping its circular order.']
	],
	'joined-tiles': [
		['bank-glazed-edges', 'Distinguish a genuine shared side from a corner touch.']
	],
	'shape-assembly': [
		['joined-tiles', 'Check joins for overlap and full-edge contact, then recognise translated duplicates.'],
		['bead-rings', 'Treat different readings of the same object as one design.']
	],

	// Parsing and nested input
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
		['partner-bracket', 'Match a closing bracket to the innermost open group.']
	],
	'repeated-sales': [
		['partner-bracket', 'Keep the boundaries of nested blocks clear even when several are open.'],
		['gallery-labels', 'Keep a separate running total for each currently open group.']
	],
	'bank-lazy-flat-blocks': [
		['bank-rank-label-rolls', 'Find a position inside a sequence of blocks, some of which can be empty.'],
		['sequence-digit', 'Find a position in a long message by accounting for the blocks that precede it.']
	],
	'gallery-labels': [
		['partner-bracket', 'Identify the innermost open group as the input changes.']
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
		['gallery-labels', 'Identify which entries belong to each level of a nested hierarchy.']
	],

	// Cycles and events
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
		['bank-rotated-serial', 'Compute many repeated rotations by finding when the original order returns.']
	],
	'seal-press-timings': [
		['bell-events', 'Handle an instant that belongs to both repeating schedules.']
	],
	'sweeper-endpoint': [
		['two-step-dial', 'Recognise when both a position and the next instruction have repeated.'],
		['bank-aisle-lamps', 'Check for walls and boundaries when taking grid steps.']
	],
	'maintenance-beacons': [
		['bank-claim-log', 'Revise expiry times and check availability at the exact boundary.']
	],
	'tidal-ferry-boarding': [
		['counter-queue', 'Serve groups from the front in their original order.'],
		['two-step-dial', 'Distinguish returning to a position from returning to the same phase of the schedule.']
	],
	'reservoir-lamps': [
		['bank-signal-relay', 'Compute a circular row’s new lamps using only the old row.'],
		['follow-the-notes', 'Detect a return to a previously visited state.']
	]
} as const;
