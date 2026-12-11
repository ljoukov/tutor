export const trackOneSteppingStones = {
	'bank-bookends': [
		['two-baskets', 'Read several space-separated values from one line.']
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
		['sequence-digit', 'Find one-based positions in a stream formed by joining consecutive integers.'],
		['gaps-between-readings', 'Check overlapping groups so an item can belong to more than one match.']
	],
	'bank-visitor-badges': [
		['rail-switch-log', 'Track an independent state for each named or numbered item.'],
		['longest-run', 'Keep a current value and a separate best value.']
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
	'sequence-digit': [
		['read-the-label', 'Find the requested digit of one number using its written position.']
	],
	'letter-recurrence': [
		['bank-rotating-drawer', 'Wrap a value correctly even when an update moves backwards.'],
		['stone-removals', 'Read consecutive letters and save the preceding value as you scan.']
	],
	'next-mirror': [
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
		['bank-balanced-load', 'Check every internal split and use a condition that compares its two sides.']
	],
	'mirror-change': [
		['next-mirror', 'Recognise and construct decimal numbers that read the same both ways.'],
		['tagged-chip-score', 'Identify distinct collections of values that reach an exact sum.']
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
		['two-stamps', 'Distinguish choices by position even when the selected values repeat.']
	],
	'repayment-rounding': [
		['bank-service-charge', 'Work out a rounded percentage in whole pence.'],
		['bank-exchange-vouchers', 'Carry the exact result of each transaction into the next one.']
	],
	'fibonacci-sum': [
		['repeating-pairs', 'Generate each term from the preceding two terms.']
	],
	'fraction-walk': [
		['rail-switch-log', 'Keep two or more independent values and update only the one named by each instruction.']
	],
	'bank-prime-window-count': [
		['bank-ribbon-cuts', 'Use exact division to check whether one whole number divides another.']
	],
	'prime-gap-pairs': [
		['bank-prime-window-count', 'Recognise primes across an interval, including the endpoints.'],
		['two-stamps', 'Count unordered pairs that meet a numerical rule.']
	],
	'distinct-factor-summary': [
		['bank-prime-window-count', 'Distinguish a prime from a number with a smaller divisor.']
	],
	'tile-address': [
		['bank-gallery-tile', 'Locate a tile in a grid when the numbering convention matters.'],
		['bank-display-total', 'Read and write a place-value representation in a base other than ten.']
	],
	'bank-club-budget': [
		['bank-service-charge', 'Keep track of the fraction of a penny left over after integer division.'],
		['bank-warmest-room', 'Use input order to settle a tie between equal values.']
	],
	'bank-two-departures': [
		['bank-courtyard-bells', 'Compare two periodic schedules and recognise a shared event.'],
		['dial-reunion', 'Find the next meeting of two recurring positions.']
	],
	'repeating-pairs': [
		['two-step-dial', 'Look for a repeated state that includes both values affecting the next step.'],
		['bank-rotating-drawer', 'Use remainders to keep a number within a fixed cycle.']
	],
	'dial-reunion': [
		['bank-rotating-drawer', 'Compute a wrapped position after a signed move.'],
		['bank-ribbon-cuts', 'Connect exact division and the greatest common factor.']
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
		['longest-run', 'Measure consecutive blocks and recognise blocks that touch an end.'],
		['bank-ink-proof', 'Keep changes made during one tick from affecting other changes in that tick.']
	],
	'bank-badge-packets': [
		['last-two-digits', 'Process rounds on a shrinking row and save each result for the next round.']
	],
	'pattern-in-trail': [
		['separated-picks', 'Count selections by position at a required length.'],
		['tagged-chip-score', 'Count distinct index choices even when their selected values repeat.']
	],
	'symmetric-fragments': [
		['mirror-split-count', 'Split a string at valid cuts and count decompositions of smaller strings.']
	],
	'separated-picks': [
		['two-stamps', 'Choose distinct positions without counting a rearrangement as a new choice.'],
		['closed-landing', 'Carry counts through a row that contains a forbidden position.']
	]
} as const;
