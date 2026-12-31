export const trackOneSteppingStones = {
	'strip-scanner': [
		['last-two-digits', 'Follow a row of adjacent digit sums forwards.'],
		['till-readings', 'Reconstruct neighbouring values from one known value.']
	],
	'till-readings': [
		['gaps-between-readings', 'Work out how the balance changes between two readings.']
	],
	'bank-bookends': [
		['two-baskets', 'Read several space-separated values from one line.']
	],
	'vote-cards': [
		['two-baskets', 'Read and add the numbers on a single line before handling several rows of votes.']
	],
	'bank-first-breach': [
		['bank-bookends', 'Read a counted row and locate values by their position in the row.']
	],
	'score-after-each-round': [
		['bank-bookends', 'Read a whole row of space-separated data in order.']
	],
	'bank-shift-audit': [
		['score-after-each-round', 'Track the balance after each signed change.'],
		['bank-warmest-room', 'Use input order to settle a tie between equal values.']
	],
	'longest-run': [
		['stone-removals', 'Recognise when two consecutive letters match.']
	],
	'look-and-say': [
		['longest-run', 'Track equal-letter runs and handle the last run.']
	],
	'stream-fragment': [
		['read-the-label', 'Identify one-based positions in a string of digits, including any zeros.'],
		['gaps-between-readings', 'Check overlapping groups so an item can belong to more than one match.']
	],
	'bank-visitor-badges': [
		['bank-claim-log', 'Add or remove a record by its ID and handle a removal when that ID is absent.'],
		['deepest-brackets', 'Track how many groups are open now and the most that were open at once.']
	],
	'bank-market-day': [
		['longest-run', 'Recognise group changes and include the group at the end.'],
		['bank-warmest-room', 'Compare signed values and keep the earliest record when the best values tie.']
	],
	'bank-wind-window': [
		['score-after-each-round', 'Track the total after every position in a row of signed values.'],
		['gaps-between-readings', 'Check overlapping blocks and include the last eligible starting position.']
	],
	'bank-balanced-load': [
		['score-after-each-round', 'Track how the total of the part already read changes at each position.']
	],
	'shortened-labels': [
		['read-the-label', 'Pick out a single character by position before combining the first and last letters.']
	],
	'mirror-prefix': [
		['read-the-label', 'Find a digit by position, counting leading zeroes as part of the label.']
	],
	'fewest-coins': [
		['cf-633a-ebony-and-ivory', 'Reach an exact total with as many copies of two values as needed.'],
		['stepping-stones-small', 'Work backwards from a landing to the smaller positions that can reach it in one jump.']
	],
	'counter-wheels': [
		['next-ticket', 'Increase a whole number by one, including when the result needs an extra digit.']
	],
	'bank-split-nameplate': [
		['read-the-label', 'Count character positions from one at the left.']
	],
	'bank-entry-seal': [
		['bank-split-nameplate', 'Follow a repeating pattern of positions, starting with a cycle of two.']
	],
	'bank-roman-label': [
		['bank-entry-seal', 'Work out what each digit contributes from its position, including when the digit is zero.']
	],
	'bank-rotated-serial': [
		['bank-rotating-drawer', 'Find the new starting position after a move that can wrap around many times.']
	],
	'bank-corrected-stamp': [
		['two-stamps', 'Choose two different positions even when the values at those positions match.']
	],
	'sequence-digit': [
		['stream-fragment', 'Count digit positions across the joins between consecutive numbers in a short stream.'],
		['bank-rank-label-rolls', 'Find which block contains a requested position and how far into the block it falls.']
	],
	'letter-recurrence': [
		['bank-rotating-drawer', 'Wrap a value correctly even when an update moves backwards.'],
		['stone-removals', 'Read consecutive letters and save the preceding value as you scan.']
	],
	'next-mirror': [
		['mirror-prefix', 'Build a mirror number from its left half, handling an odd middle digit just once.'],
		['counter-wheels', 'Carry through several nines and handle a new leading digit.']
	],
	'base-multiplier-catalogue': [
		['bank-display-total', 'Read and write place values in a given base, including letters for digits above nine.'],
		['bank-reordered-labels', 'Compare whole digit counts, preserving repeated digits and zeros.']
	],
	'roman-run-counts': [
		['bank-roman-label', 'Write one number as a standard Roman numeral before repeating a rewrite.'],
		['look-and-say', 'Rewrite each completed run and repeat the rewrite on the new string.']
	],
	'mirror-split-count': [
		['bank-balanced-load', 'Check every internal split and use a condition that compares its two sides.'],
		['mirror-prefix', 'Read a block of digits in reverse order and keep the middle digit separate.']
	],
	'mirror-change': [
		['next-mirror', 'Recognise and construct decimal numbers that read the same both ways.'],
		['fewest-coins', 'Find the fewest coins for an exact total when you can use each value as often as needed.']
	],
	'bank-display-total': [
		['counter-wheels', 'Work through consecutive carries and an extra leading place.'],
		['bank-entry-seal', 'Turn each written digit into its numeric value while keeping its position.']
	],
	'bank-reordered-labels': [
		['read-the-label', 'Keep leading zeroes as real digits in the input.'],
		['two-stamps', 'Count a pair of positions only once.']
	],
	'tagged-chip-score': [
		['two-stamps', 'Distinguish choices by position even when the selected values repeat.'],
		['repair-roster', 'Count groups of three distinct items once each, whichever order you pick them in.']
	],
	'square-flooring': [
		['packing-trays', 'Count how many whole units cover one length, including a partly used final unit.']
	],
	'bank-delivery-brackets': [
		['reel-invoice', 'Apply a separate unit price to each group and combine the charges.']
	],
	'bank-service-charge': [
		['packing-trays', 'Separate the whole groups from the remainder before applying a rounding rule.']
	],
	'bank-exchange-vouchers': [
		['bank-service-charge', 'Keep a fractional amount exact until the point where the rule says to round.'],
		['score-after-each-round', 'Carry the balance after one change into the next.']
	],
	'repayment-rounding': [
		['bank-service-charge', 'Work out a rounded percentage in whole pence.'],
		['bank-exchange-vouchers', 'Carry the exact result of each transaction into the next one.']
	],
	'fibonacci-sum': [
		['lc-70-climbing-stairs', 'Build a sequence where each new count is the sum of the previous two.']
	],
	'fraction-walk': [
		['paired-dials', 'Use both old values to work out a new pair before changing either value.']
	],
	'bank-rotating-drawer': [
		['numbered-dial', 'Try smaller turns across the join between the first and last positions in both directions.']
	],
	'bank-ribbon-cuts': [
		['packing-trays', 'Recognise when a whole number of equal groups uses everything with no remainder.']
	],
	'bank-prime-window-count': [
		['bank-ribbon-cuts', 'Use exact division to check whether one whole number divides another.']
	],
	'prime-gap-pairs': [
		['bank-prime-window-count', 'Recognise primes across an interval, including the endpoints.'],
		['two-stamps', 'Count unordered pairs that meet a numerical rule.']
	],
	'distinct-factor-summary': [
		['bank-prime-window-count', 'Distinguish a prime from a number with a smaller divisor.'],
		['bank-ribbon-cuts', 'Check which candidate lengths divide a number exactly.']
	],
	'tile-address': [
		['bank-gallery-tile', 'Locate a tile in a grid when the numbering convention matters.'],
		['bank-display-total', 'Read and write a place-value representation in a base other than ten.']
	],
	'tile-frontier': [
		['tile-address', 'Convert a tile’s coordinates into the sequence of letters for its nested squares.']
	],
	'prefix-parades': [
		['mirror-split-count', 'Test a split and reverse each group independently before checking its smaller pieces.']
	],
	'first-stream-match': [
		['stream-fragment', 'Recognise a match that starts in one integer and continues through the next.'],
		['sequence-digit', 'Connect a position in the full stream to a digit inside one integer.']
	],
	'fibonacci-budgets': [
		['fibonacci-sum', 'Represent a total with nonconsecutive terms of the Fibonacci sequence.'],
		['separated-picks', 'Choose a fixed number of nonadjacent positions while excluding one forbidden index.']
	],
	'apex-switches': [
		['adjacent-colours', 'Trace the colour rule for overlapping pairs all the way down to one lamp.']
	],
	'bank-gallery-tile': [
		['packing-trays', 'Find how many equal-sized groups are needed to hold a given number of items.']
	],
	'bank-club-budget': [
		['bank-service-charge', 'Keep track of the fraction of a penny left over after integer division.'],
		['bank-warmest-room', 'Use input order to settle a tie between equal values.']
	],
	'bank-two-departures': [
		['bank-courtyard-bells', 'Compare two periodic schedules and recognise a shared event.']
	],
	'repeating-pairs': [
		['paired-dials', 'Follow a sequence built from two previous values and spot when a whole pair repeats.']
	],
	'dial-reunion': [
		['bank-rotating-drawer', 'Compute a wrapped position after a signed move.'],
		['bank-ribbon-cuts', 'Connect exact division and the greatest common factor.']
	],
	'gaps-between-readings': [
		['stone-removals', 'Compare each pair of neighbours, including pairs that share a middle item.']
	],
	'last-two-digits': [
		['gaps-between-readings', 'Build one row of results in order, using every overlapping pair once.']
	],
	'bank-hilltop-readings': [
		['gaps-between-readings', 'Find the two consecutive pairs that share an interior reading.']
	],
	'bank-retired-colours': [
		['stone-removals', 'Spot equal neighbours, including several matching pairs in a longer run.']
	],
	'bank-signal-relay': [
		['bank-retired-colours', 'Use the original neighbours for every decision in a single update.'],
		['queue-in-ticks', 'Decide all changes from the same starting row before moving to a circular row.']
	],
	'adjacent-colours': [
		['last-two-digits', 'Build each new row from overlapping pairs in the previous row.']
	],
	'position-sieve': [
		['bank-retired-colours', 'Use the original row to decide every removal for one round.'],
		['cut-and-deal', 'Keep track of positions and order as a list shrinks between rounds.']
	],
	'bank-ink-proof': [
		['bank-hilltop-readings', 'Read an interior value with both of its neighbours.'],
		['last-two-digits', 'Complete a new row before using it for another round.']
	],
	'bank-differential-scores': [
		['gaps-between-readings', 'Check each consecutive pair once even when pairs overlap.'],
		['bank-signal-relay', 'Base every update on the same original row.']
	],
	'bank-thaw-line': [
		['bank-ink-proof', 'Update a line for several ticks, using unchanged neighbours throughout each tick.'],
		['one-ink-tick', 'Trace a single step of spreading when newly changed cells must wait until the next step.']
	],
	'bank-badge-packets': [
		['last-two-digits', 'Process rounds on a shrinking row and save each result for the next round.']
	],
	'pattern-in-trail': [
		['ribbon-block', 'Count ways to choose positions while keeping earlier choices fixed.'],
		['tagged-chip-score', 'Count distinct index choices even when their selected values repeat.']
	],
	'symmetric-fragments': [
		['mirror-split-count', 'Split a string at valid cuts and count decompositions of smaller strings.'],
		['bank-balanced-load', 'Check every internal cut and compare the two sides before considering further cuts.']
	],
	'separated-picks': [
		['ribbon-block', 'Count ways to choose exactly the required number of positions for one symbol.'],
		['closed-landing', 'Carry counts through a row that contains a forbidden position.']
	]
} as const;
