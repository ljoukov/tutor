import type { AdaptiveExercise, PracticeQuestion } from '../types';

function problem(
	skillId: string,
	entry: Omit<PracticeQuestion, 'adaptive' | 'difficulty' | 'marks' | 'tests'>,
	tests: [input: string, output: string][],
	context = entry.id
): PracticeQuestion {
	return { ...entry, difficulty: 'Stretch', marks: 6, tests: tests.map(([input, output]) => ({ input, output })),
		adaptive: { skillId, role: 'check', context } satisfies AdaptiveExercise };
}

export const ratedPractice: PracticeQuestion[] = [
	problem('scan-input', {
		id: 'bank-shift-audit', unitId: 'strings-digits', title: 'Shift audit',
		skill: 'Track the first maximum of a balance that can fall below zero',
		prompt: 'A ledger starts with balance zero. Apply its entries in order, adding each signed change to the balance. Among the balances after at least one entry, find the highest one and the first entry after which it was reached.',
		input: '- The first line contains the number of entries `n`.\n- The second line contains `n` signed changes.',
		output: 'Print the highest balance and the one-based number of its first entry, separated by a space.',
		constraints: '- `1 ≤ n ≤ 50,000`.\n- Each change is an integer between −10⁹ and 10⁹ inclusive.',
		examples: [{ input: '5\n-4 7 -2 2 -1', output: '3 2',
			explanation: 'The balances are −4, 3, 1, 3 and 2. The first balance of 3 follows entry 2.' }],
		hints: ['Which balance is eligible for the maximum before you have processed the first entry?'],
		rubric: ['Ignores the initial balance', 'Keeps the first entry in a tie'],
		sourceRefs: []
	}, [
		['1\n-5', '-5 1'], ['3\n-2 -1 -4', '-2 1'], ['4\n0 0 0 0', '0 1'],
		['4\n2 3 4 5', '14 4'], ['5\n2 1 -2 2 0', '3 2'],
		['50000\n' + '1000000000 '.repeat(49_999) + '1000000000', '50000000000000 50000']
	]),
	problem('ordered-state', {
		id: 'bank-quiet-console', unitId: 'state-simulation', title: 'Quiet console',
		skill: 'Track the recipients that still need to clear a message',
		prompt: 'A console starts with no pending messages. A SET command records a message for a recipient, replacing any message already pending for that recipient. A CLEAR command clears the recipient’s message, if one exists. A REPORT command asks how many recipients have pending messages and what the sum of their message values is.',
		input: '- The first line contains the number of commands `n`.\n- The next `n` lines each contain `SET id value`, `CLEAR id` or `REPORT`.',
		output: 'For each REPORT, print the number of pending messages and their total value on one line. Keep the reports in input order.',
		constraints: '- `1 ≤ n ≤ 30,000`, with at least one REPORT.\n- Each ID is an integer between 1 and 10⁹ inclusive.\n- Each value is an integer between −10⁹ and 10⁹ inclusive. Zero is a valid value for a pending message.',
		examples: [{ input: '7\nSET 7 4\nSET 2 6\nREPORT\nSET 7 -2\nREPORT\nCLEAR 2\nREPORT',
			output: '2 10\n2 4\n1 -2', explanation: 'Replacing recipient 7’s value keeps two messages and changes the total from 10 to 4. Clearing recipient 2 leaves only the message valued at −2.' }],
		hints: ['How does the total change when SET replaces a message that was already pending?'],
		rubric: ['Tracks replacement and absent recipients correctly', 'Includes zero-valued messages in the count'],
		sourceRefs: []
	}, [
		['1\nREPORT', '0 0'],
		['4\nSET 2 0\nREPORT\nCLEAR 2\nREPORT', '1 0\n0 0'],
		['5\nCLEAR 7\nSET 7 -4\nCLEAR 8\nREPORT\nREPORT', '1 -4\n1 -4'],
		['5\nSET 1 5\nSET 1 5\nSET 1 -5\nCLEAR 1\nREPORT', '0 0'],
		['4\nSET 1 1000000000\nSET 2 1000000000\nSET 1000000000 1000000000\nREPORT', '3 3000000000']
	]),
	problem('enumerate', {
		id: 'bank-neighbouring-shifts', unitId: 'enumeration-search', title: 'Neighbouring shifts',
		skill: 'Compare totals in two neighbouring blocks as their start moves',
		prompt: 'A station logs one reading per hour. Choose two back-to-back shifts of exactly `k` hours each. Their difference is the absolute value of the difference between their total readings. Find the greatest difference, breaking ties by the earliest start of the first shift.',
		input: '- The first line contains the number of hours `n` and the shift length `k`.\n- The second line contains `n` signed readings in time order.',
		output: 'Print the greatest difference and the one-based start of the first shift, separated by a space.',
		constraints: '- `2 ≤ n ≤ 50,000`, `1 ≤ 2k ≤ n`, and `k` is a positive integer.\n- Every reading is an integer between −10⁹ and 10⁹ inclusive.',
		examples: [{ input: '5 2\n1 4 -2 0 3', output: '7 1',
			explanation: 'Starting at hour 1 gives totals 5 and −2. Starting at hour 2 gives totals 2 and 3. The first start gives the greater difference.' }],
		hints: ['Which readings change places when the start moves by one hour?'],
		rubric: ['Compares the correct back-to-back shifts and keeps the first tie', 'Shares work between overlapping candidate pairs'],
		sourceRefs: [{ label: 'Inspired by Codeforces 363B · Fence', url: 'https://codeforces.com/problemset/problem/363/B' }]
	}, [
		['2 1\n-1 4', '5 1'], ['4 2\n3 3 3 3', '0 1'], ['4 1\n-1 1 -1 1', '2 1'],
		['5 2\n0 0 0 2 3', '5 2'], ['4 2\n1000000000 1000000000 -1000000000 -1000000000', '4000000000 1'],
		['50000 25000\n' + '1 '.repeat(25_000) + '2 '.repeat(24_999) + '2', '25000 1']
	]),
	problem('enumerate', {
		id: 'bank-radio-window', unitId: 'enumeration-search', title: 'Radio window',
		skill: 'Find an affordable consecutive block under a shared budget',
		prompt: 'A radio station queues clips in a fixed order. It can play any consecutive block whose total duration is within the available time. Choose a block with as many clips as possible. If several blocks contain that many clips, choose the earliest starting one.',
		input: '- The first line contains the number of clips `n` and the time limit `t`.\n- The second line contains the `n` clip durations in order.',
		output: 'Print the number of clips selected and their one-based starting position. If no single clip fits, print `0 0`.',
		constraints: '- `1 ≤ n ≤ 50,000` and `0 ≤ t ≤ 10¹⁴`.\n- Every duration is an integer between 1 and 10⁹ inclusive.',
		examples: [{ input: '6 8\n4 2 2 3 3 2', output: '3 1',
			explanation: 'The first three clips take exactly 8 units of time. A later block of three also fits, but every block of four is too long.' }],
		hints: ['When a block is too long, what can happen if you extend it at the right end?'],
		rubric: ['Handles exact limits and earliest ties', 'Avoids enumerating every block'],
		sourceRefs: [{ label: 'Related problem · Codeforces 279B · Books', url: 'https://codeforces.com/problemset/problem/279/B' }]
	}, [
		['1 0\n1', '0 0'], ['1 5\n5', '1 1'], ['4 8\n9 2 2 4', '3 2'],
		['4 3\n2 2 1 2', '2 2'], ['4 1\n2 2 2 2', '0 0'],
		['5 4000000001\n1000000000 1000000000 1000000000 1000000000 1000000000', '4 1'],
		['50000 25000\n' + '1 '.repeat(49_999) + '1', '25000 1']
	]),
	problem('event-and-constraints', {
		id: 'bank-covered-length', unitId: 'greedy-ranking', title: 'Covered length',
		skill: 'Count integer positions shared by enough overlapping intervals',
		prompt: 'Each booking reserves every integer delivery slot between its first and last slot, including both ends. Bookings are counted separately even if their slots are identical. Count the slots reserved by at least `k` bookings.',
		input: '- The first line contains the number of bookings `n` and the required count `k`.\n- Each of the next `n` lines contains the first and last slot, `l r`, for one booking.',
		output: 'Print the number of slots that meet the required count.',
		constraints: '- `1 ≤ k ≤ n ≤ 30,000`.\n- `−10⁹ ≤ l ≤ r ≤ 10⁹`.',
		examples: [{ input: '3 2\n1 4\n3 6\n6 6', output: '3',
			explanation: 'Slots 3 and 4 belong to both of the first two bookings. Slot 6 belongs to the second and third bookings.' }],
		hints: ['At which positions can the number of bookings change?'],
		rubric: ['Uses inclusive endpoints, including single-slot bookings', 'Handles large gaps without visiting every slot'],
		sourceRefs: [{ label: 'Inspired by Codeforces 1000C · Covered Points Count', url: 'https://codeforces.com/problemset/problem/1000/C' }]
	}, [
		['1 1\n2 2', '1'], ['2 2\n1 2\n3 4', '0'], ['2 2\n1 3\n3 4', '1'],
		['3 3\n-5 -1\n-3 -1\n-3 -1', '3'], ['2 1\n-1000000000 1000000000\n0 0', '2000000001'],
		['20000 20000\n' + '0 1000000000\n'.repeat(20_000).trimEnd(), '1000000001']
	]),
	problem('event-and-constraints', {
		id: 'bank-channel-calibration', unitId: 'greedy-ranking', title: 'Channel calibration',
		skill: 'Maintain the possible settings through timed restrictions',
		prompt: 'An instrument starts at setting `s` at time zero. Every second the setting may stay the same or change by one in either direction. Each check requires the setting to fall inside a specified inclusive interval at the specified time. If all checks can be met, find the smallest and largest possible settings at the final check.',
		input: '- The first line contains the number of checks `n` and the starting setting `s`.\n- The next `n` lines give a check time and its limits, `t l r`, in nondecreasing time order.',
		output: 'Print the smallest and largest possible final settings, separated by a space. Print `IMPOSSIBLE` if no adjustment meets all checks.',
		constraints: '- `1 ≤ n ≤ 30,000` and `0 ≤ t ≤ 10⁹`.\n- All settings and limits in the input are integers between −10⁹ and 10⁹ inclusive, with `l ≤ r`. More than one check can occur at the same time.',
		examples: [{ input: '2 2\n3 3 8\n5 -2 4', output: '1 4',
			explanation: 'At time 3 the check leaves settings 3 through 5 possible. Two seconds later those can reach settings 1 through 7. The final check keeps 1 through 4.' }],
		hints: ['What is the range of settings reachable from a whole interval after a gap of several seconds?'],
		rubric: ['Keeps all settings still reachable at each check', 'Handles repeated times and detects impossible sequences'],
		sourceRefs: [{ label: 'Inspired by Codeforces 1304C · Air Conditioner', url: 'https://codeforces.com/problemset/problem/1304/C' }]
	}, [
		['1 0\n0 -10 10', '0 0'], ['1 0\n0 1 2', 'IMPOSSIBLE'],
		['2 0\n5 3 5\n5 1 3', '3 3'], ['2 0\n5 3 5\n5 0 2', 'IMPOSSIBLE'],
		['2 0\n2 -2 2\n3 3 4', '3 3'], ['1 0\n1000000000 -1000000000 1000000000', '-1000000000 1000000000'],
		['20000 0\n' + '10 -100 100\n'.repeat(20_000).trimEnd(), '-10 10']
	]),
	problem('count', {
		id: 'bank-signal-patterns', unitId: 'dynamic-programming', title: 'Signal patterns',
		skill: 'Count completions with fixed symbols, an exact total and a run limit',
		prompt: 'A signal is a row of lamps. Some are already fixed on or off, and the rest can be set either way. Count the completions with exactly `k` lamps on and no three consecutive lamps on. Two completions differ if any lamp has a different setting.',
		input: '- The first line contains the row length `n` and the required number `k`.\n- The second line contains `n` characters. `1` means fixed on, `0` means fixed off and `?` means adjustable.',
		output: 'Print the number of valid completions modulo 1,000,000,007.',
		constraints: '`1 ≤ n ≤ 300` and `0 ≤ k ≤ n`.',
		examples: [{ input: '4 2\n?1??', output: '3',
			explanation: 'The second lamp must be on. Turning on any one of positions 1, 3 and 4 gives exactly two lit lamps and no run of three.' }],
		hints: ['After assigning part of the row, which information at its right end affects the next lamp?'],
		rubric: ['Honours fixed lamps and counts exactly the requested total', 'Rejects runs of three and reduces the result modulo the given number'],
		sourceRefs: []
	}, [
		['1 0\n?', '1'], ['1 0\n1', '0'], ['5 3\n111??', '0'],
		['3 2\n???', '3'], ['4 3\n????', '2'], ['6 3\n1??0?1', '3'],
		['300 200\n' + '?'.repeat(300), '5151']
	], 'attendance-records'), // Roll-call cards with A = 1, P = 0 and the complementary quota.
	problem('shortest-routes', {
		id: 'bank-orchard-layers', unitId: 'grid-graphs', title: 'Orchard layers',
		skill: 'Answer queries about rounds of simultaneous tree pruning',
		prompt: 'An orchard has a tree-shaped network of paths. In each pruning round, remove every remaining junction with at most one remaining neighbour, along with its incident paths. Decide which junctions to remove using the network at the start of that round. For each query, report how many junctions would remain after the requested number of rounds. Every query refers to the original orchard.',
		input: '- The first line contains the number of junctions `n` and queries `q`.\n- The next `n−1` lines give undirected paths between junctions numbered 1 through `n`. The paths form a tree.\n- The last line contains the `q` requested numbers of rounds.',
		output: 'Print the survivor counts on one line, separated by spaces and in query order.',
		constraints: '- `1 ≤ n,q ≤ 30,000`.\n- Each requested number of rounds is between 0 and 10⁹ inclusive.',
		examples: [{ input: '5 4\n1 2\n2 3\n3 4\n3 5\n0 1 2 3', output: '5 2 0 0',
			explanation: 'The first round removes junctions 1, 4 and 5. Junctions 2 and 3 remain connected only to each other, so both are removed in round 2.' }],
		hints: ['Could you establish every junction’s removal round once and reuse those rounds for all queries?'],
		rubric: ['Removes isolated and leaf junctions simultaneously', 'Shares the work across queries and handles zero rounds'],
		sourceRefs: [{ label: 'Inspired by Codeforces 1593E · Gardener and Tree', url: 'https://codeforces.com/problemset/problem/1593/E' }]
	}, [
		['1 3\n0 1 1000000000', '1 0 0'],
		['2 3\n1 2\n2 0 1', '0 2 0'],
		['4 3\n1 2\n2 3\n3 4\n0 1 2', '4 2 0'],
		['5 3\n1 2\n1 3\n1 4\n1 5\n1 2 1', '1 0 1'],
		['7 4\n1 2\n1 3\n2 4\n2 5\n3 6\n3 7\n0 1 2 3', '7 3 1 0'],
		['10000 4\n' + Array.from({ length: 9_999 }, (_, i) => (i + 1) + ' ' + (i + 2)).join('\n') + '\n0 1 4999 5000', '10000 9998 2 0']
	]),
	problem('count', {
		id: 'bank-divisible-builds', unitId: 'dynamic-programming', title: 'Divisible builds',
		skill: 'Count order-preserving selections with position-dependent divisibility',
		prompt: 'A shelf holds a row of numbered parts. Choose a nonempty subsequence of parts, keeping their relative order. The first selected part can have any number. For every selected position `j`, the part’s number must be divisible by `j`. Count valid selections. Choosing different shelf positions makes a different selection even when their numbers match.',
		input: '- The first line contains the number of parts `n`.\n- The second line contains the `n` part numbers in shelf order.',
		output: 'Print the number of valid nonempty selections modulo 1,000,000,007.',
		constraints: '- `1 ≤ n ≤ 20,000`.\n- Each number is an integer between 1 and 100,000 inclusive.',
		examples: [{ input: '3\n2 3 6', output: '5',
			explanation: 'All three single parts qualify. Two pairs end at 6, which is even. The pair ending at 3 and the full row would place 3 second, so they fail.' }],
		hints: ['When a new part arrives, for which selection lengths can it be the last part?'],
		rubric: ['Counts selections of positions, including duplicates', 'Extends only at allowed lengths and uses each part at most once'],
		sourceRefs: [{ label: 'Adapted from Codeforces 1061C · Multiplicity, with smaller limits', url: 'https://codeforces.com/problemset/problem/1061/C' }]
	}, [
		['1\n1', '1'], ['4\n1 1 1 1', '4'], ['3\n2 2 2', '6'],
		['3\n6 6 6', '7'], ['4\n1 2 3 4', '10'],
		['20000\n' + '1 '.repeat(19_999) + '1', '20000']
	])
];
