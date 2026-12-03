import type { PracticeQuestion } from '../types';

type BankQuestion = Omit<PracticeQuestion, 'sourceRefs' | 'tests'> & {
	cases: readonly (readonly [input: string, output: string])[];
};

function question({ cases, ...exercise }: BankQuestion): PracticeQuestion {
	return { ...exercise, sourceRefs: [], tests: cases.map(([input, output]) => ({ input, output })) };
}

export const q1Bank: PracticeQuestion[] = [
	question({
		id: 'bank-bookends', unitId: 'strings-digits', title: "Bookends", skill: "Read a counted row",
		marks: 2, difficulty: 'Core', adaptive: { skillId: 'scan-input', role: 'prerequisite', context: 'parcel-manifest' },
		prompt: "A manifest records parcels in loading order. Read N (1 to 1,000) on the first line, then N space-separated parcel numbers on the second. Each number is an integer from −10,000 to 10,000. Print the first and last parcel numbers separated by a space. If there is one parcel, print its number twice.",
		hints: ["Which positions do the first and last entries occupy when N is one?"],
		rubric: ["Reads the counted row", "Prints both endpoints in loading order"],
		examples: [{ input: "5\n18 -4 11 7 21", output: "18 21", explanation: "The manifest begins with 18 and ends with 21." }],
		cases: [
			["1\n-7", "-7 -7"],
			["2\n4 -4", "4 -4"],
			["4\n-10000 0 45 10000", "-10000 10000"],
			["4\n5 1 8 5", "5 5"],
			["6\n0 9 -9 8 7 0", "0 0"],
		]
	}),
	question({
		id: 'bank-warmest-room', unitId: 'strings-digits', title: "Warmest room", skill: "Keep the first best record",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'scan-input', role: 'check', context: 'building-temperatures' },
		prompt: "Read N (1 to 5,000), followed by N lines of NAME TEMPERATURE. Names are distinct uppercase words of 1 to 12 letters. Temperatures are integers from −100 to 100. Print the name of the warmest room. If several rooms tie, use the one listed first.",
		hints: ["Does a later room with the same temperature change the answer?"],
		rubric: ["Handles negative readings", "Preserves the earliest record at a tie"],
		examples: [{ input: "4\nHALL 16\nART 22\nSTUDIO 22\nSTORE 8", output: "ART", explanation: "ART and STUDIO share the highest temperature, and ART appears first." }],
		cases: [
			["1\nICE -100", "ICE"],
			["3\nTOP -7\nMID -2\nEND -9", "MID"],
			["3\nZ 10\nA 10\nMID 10", "Z"],
			["4\nLOW 0\nSOUTH 5\nNORTH 6\nWEST 7", "WEST"],
			["2\nM 99\nN 100", "N"],
			["3\nX 0\nY -1\nZ 0", "X"],
		]
	}),
	question({
		id: 'bank-first-breach', unitId: 'strings-digits', title: "First alarm", skill: "Find the first record that meets a rule",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'scan-input', role: 'check', context: 'reservoir-alarm' },
		prompt: "Read N and L on the first line and N readings on the second. There are 1 to 50,000 readings. All readings and L are integers between −10,000 and 10,000. Print the position, counting from 1, of the first reading strictly above L. Print 0 if no reading qualifies.",
		hints: ["Does the rule say equal to the limit or above the limit?"],
		rubric: ["Uses one-based positions", "Stops at the first qualifying record", "Handles the absence of a match"],
		examples: [{ input: "5 12\n10 12 11 15 20", output: "4", explanation: "The reading at position 2 is equal to the limit. Position 4 is the first above it." }],
		cases: [
			["1 0\n0", "0"],
			["1 -10000\n-9999", "1"],
			["4 6\n7 99 0 1", "1"],
			["4 0\n-1 0 -1 0", "0"],
			["5 -1\n-10 -1 -1 -2 0", "5"],
			["3 10000\n9999 10000 10000", "0"],
		]
	}),
	question({
		id: 'bank-visitor-badges', unitId: 'strings-digits', title: "Visitor badges", skill: "Track a set and its highest size",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'scan-input', role: 'application', context: 'badge-desk' },
		prompt: "Read N (0 to 30,000) followed by N lines of + NAME or - NAME. A plus means that visitor is in the building, a minus means they are out. Repeating a recorded arrival or recording a departure for an absent visitor changes nothing. Nobody is inside initially. Names are uppercase words of up to 12 letters. Print the largest number inside after any event, then the final number inside, separated by a space. Use 0 for both if there are no events.",
		hints: ["What information distinguishes a repeated arrival from a new arrival?"],
		rubric: ["Updates membership once per event", "Distinguishes peak occupancy from final occupancy"],
		examples: [{ input: "6\n- JAY\n+ ORLA\n+ JAY\n+ ORLA\n- JAY\n+ JO", output: "2 2", explanation: "The repeated arrival leaves the count at two. After JAY departs, JO brings it back to two." }],
		cases: [
			["0", "0 0"],
			["3\n- A\n- B\n- A", "0 0"],
			["4\n+ A\n+ A\n- A\n- A", "1 0"],
			["3\n+ A\n+ B\n- A", "2 1"],
			["5\n+ A\n- A\n+ A\n+ B\n- B", "2 1"],
			["5\n+ B\n+ A\n+ C\n+ BA\n- C", "4 3"],
		]
	}),
	question({
		id: 'bank-market-day', unitId: 'strings-digits', title: "Market day", skill: "Total consecutive groups and keep the best",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'scan-input', role: 'application', context: 'market-accounts' },
		prompt: "Read N (0 to 50,000), then N lines of DAY CHANGE. Days are integers from 1 to 366 and appear in nondecreasing order. Each change is an integer between −10,000 and 10,000. Add all changes on each recorded day. Print the day and its total for the highest total, choosing the earlier recorded day if tied. Print NONE if N is zero.",
		hints: ["When is the last group complete?"],
		rubric: ["Compares complete day totals including the final day", "Does not count an unrecorded day"],
		examples: [{ input: "5\n1 3\n1 -5\n3 6\n8 8\n8 -2", output: "3 6", explanation: "Days 3 and 8 both total 6. Day 3 wins the tie." }],
		cases: [
			["0", "NONE"],
			["1\n366 -15", "366 -15"],
			["3\n4 -5\n5 -4\n5 -3", "4 -5"],
			["5\n1 1700\n1 -700\n2 200\n366 900\n366 150", "366 1050"],
			["5\n4 9\n5 -2\n5 7\n9 10\n9 -10", "4 9"],
			["3\n1 -8\n4 2\n4 3", "4 5"],
		]
	}),
	question({
		id: 'bank-wind-window', unitId: 'strings-digits', title: "Wind window", skill: "Check overlapping intervals in a long stream",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'scan-input', role: 'transfer', context: 'weather-alert' },
		prompt: "A sensor records N readings. A bulletin is due for every consecutive block of exactly W readings whose sum is strictly greater than L. Read N W L on the first line, then N space-separated integers on the second. The bounds are 1 ≤ W ≤ N ≤ 100,000, readings from −1,000 to 1,000, and −100,000,000 ≤ L ≤ 100,000,000. Count the bulletins. Overlapping blocks count separately.",
		hints: ["Which reading changes between the first and second eligible blocks?"],
		rubric: ["Counts every block of the specified length once", "Handles signed totals and equality to the limit", "Avoids rescanning each block"],
		examples: [{ input: "6 3 6\n1 3 2 -1 7 1", output: "2", explanation: "The blocks starting at readings 3 and 4 total 8 and 7. The first block totals 6." }],
		cases: [
			["1 1 0\n0", "0"],
			["5 1 -1\n0 -1 -2 1 0", "3"],
			["5 5 4\n1 1 1 1 1", "1"],
			["8 4 0\n9 -9 9 -9 -9 9 -9 9", "0"],
			["6 4 -8\n-4 -1 -2 -1 3 -10", "1"],
			["7 3 2\n7 -8 4 1 -1 3 0", "3"],
			['100000 50001 0\n' + '1 -1 '.repeat(49_999) + '1 -1', '25000'],
		]
	}),
	question({
		id: 'bank-balanced-load', unitId: 'strings-digits', title: "Balanced load", skill: "Find every valid dividing point",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'scan-input', role: 'transfer', context: 'cargo-divider' },
		prompt: "Cargo crates are lined up. Some contain ballast and have positive weights, while others contain floats and have negative weights. A divider may go between any two consecutive crates. It is balanced when the sum of the weights to its left equals the sum to its right. Read N (2 to 100,000) followed by N signed weights on the next line, each in the range −10,000 to 10,000. Print the number of balanced divider positions.",
		hints: ["Does a negative crate always move the two totals further apart?"],
		rubric: ["Checks only internal dividing points", "Retains all equalities even when running totals repeat"],
		examples: [{ input: "5\n3 -3 0 2 -2", output: "2", explanation: "Putting the divider after crate 2 or 3 leaves equal totals on both sides." }],
		cases: [
			["2\n1 1", "1"],
			["3\n1 1 1", "0"],
			["6\n0 0 0 0 0 0", "5"],
			["4\n-1 2 2 -1", "1"],
			["5\n6 -1 -2 4 1", "0"],
			["6\n-5 -5 3 1 0 6", "0"],
			['100000\n' + '0 '.repeat(99_999) + '0', '99999'],
		]
	}),
	question({
		id: 'bank-service-charge', unitId: 'integer-arithmetic', title: "Service charge", skill: "Round an exact percentage",
		marks: 2, difficulty: 'Core', adaptive: { skillId: 'integer-rules', role: 'prerequisite', context: 'cafe-payment' },
		prompt: "Read P R, where P is a bill in whole pence (0 to 1,000,000) and R is a whole-number percentage (0 to 100). Print the amount of the service charge in whole pence. Round to the nearest penny, rounding halfway values up.",
		hints: ["What fraction of a penny is left if you divide the product by 100?"],
		rubric: ["Uses exact whole-number arithmetic", "Rounds exact halves up"],
		examples: [{ input: "38 25", output: "10", explanation: "A quarter of 38 pence is 9.5 pence, which rounds up to 10." }],
		cases: [
			["0 100", "0"],
			["1000000 100", "1000000"],
			["1 49", "0"],
			["1 50", "1"],
			["101 1", "1"],
			["999999 99", "989999"],
		]
	}),
	question({
		id: 'bank-delivery-brackets', unitId: 'integer-arithmetic', title: "Delivery brackets", skill: "Apply two price brackets correctly",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'integer-rules', role: 'check', context: 'delivery-tariffs' },
		prompt: "Read N B C D. A carrier charges C pence for each of the first B parcels and D pence for each parcel beyond B. There are N parcels. N and B are integers from 0 to 1,000,000. C and D are integers from 1 to 10,000. Print the total charge in pence.",
		hints: ["Is the lower rate charged on all parcels after the order crosses the boundary?"],
		rubric: ["Splits the order at the exact boundary", "Keeps the full integer result"],
		examples: [{ input: "6 4 100 55", output: "510", explanation: "Four parcels cost 100 pence each. The other two cost 55 pence each." }],
		cases: [
			["0 7 30 15", "0"],
			["4 4 100 55", "400"],
			["5 4 100 55", "455"],
			["1 900000 100 1", "100"],
			["7 0 10 13", "91"],
			["1000000 600000 10000 7000", "8800000000"],
		]
	}),
	question({
		id: 'bank-rotating-drawer', unitId: 'integer-arithmetic', title: "Rotating drawers", skill: "Wrap a signed one-based position",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'integer-rules', role: 'check', context: 'museum-drawers' },
		prompt: "A circular rack has N drawers labelled 1 through N. The current drawer is S. Moving forward by one advances to the next label, with N followed by 1. A negative movement goes backwards. Read N S D, where 1 ≤ S ≤ N ≤ 1,000,000,000 and −10^18 ≤ D ≤ 10^18. Print the label after moving D places.",
		hints: ["What happens to a zero-based index when you move one place backwards from zero?"],
		rubric: ["Moves in both directions", "Converts a one-based position across the wrap"],
		examples: [{ input: "6 2 -4", output: "4", explanation: "Going back from 2 visits 1, 6, 5 and then 4." }],
		cases: [
			["1 1 -900000000000000000", "1"],
			["7 7 1", "1"],
			["7 1 -1", "7"],
			["10 4 -20", "4"],
			["10 4 0", "4"],
			["999999937 999999937 1000000000000000000", "3969"],
		]
	}),
	question({
		id: 'bank-club-budget', unitId: 'integer-arithmetic', title: "Club budget", skill: "Allocate indivisible shares by exact remainders",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'integer-rules', role: 'application', context: 'club-budget' },
		prompt: "Read P N and, on the next line, N positive integer weights. P is 0 to 10^12, N is 1 to 4,000, and weights are 1 to 10^9. Split P pence in proportion to the weights. First give each club the whole-penny part of its exact share. Give the remaining pennies, at most one per club, to the clubs with the largest fractional remainders. Break ties in input order. Print all N awards on one line in input order.",
		hints: ["When all exact shares have the same denominator, what can you compare directly?"],
		rubric: ["Uses exact fractional remainders", "Resolves ties in input order", "Distributes exactly P pence"],
		examples: [{ input: "7 3\n1 2 3", output: "1 2 4", explanation: "The initial awards are 1, 2, and 3. The third club has the largest remainder, so it gets the last penny." }],
		cases: [
			["0 3\n1 5 9", "0 0 0"],
			["1 3\n8 8 8", "1 0 0"],
			["2 3\n10 10 10", "1 1 0"],
			["12 3\n1 2 3", "2 4 6"],
			["3 4\n1 4 8 9", "0 1 1 1"],
			["999999999999 3\n1000000000 999999999 999999998", "333333333666 333333333333 333333333000"],
		]
	}),
	question({
		id: 'bank-exchange-vouchers', unitId: 'integer-arithmetic', title: "Exchange vouchers", skill: "Carry exact rounded values through transactions",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'integer-rules', role: 'application', context: 'voucher-desks' },
		prompt: "Read a starting voucher balance V (0 to 10^12), then a line containing N (0 to 30). Each of the next N lines contains A B F from 1 to 10,000, except F may be 0. At each desk multiply the current balance by A/B, round down, then subtract the fee F. A negative balance becomes zero. Process desks in order and print the final integer balance.",
		hints: ["What balance goes to the next desk when a fee leaves a negative number?"],
		rubric: ["Applies floor rounding at each individual desk", "Deducts the fee after the conversion", "Carries the updated balance"],
		examples: [{ input: "19\n3\n1 4 0\n5 2 1\n3 1 2", output: "25", explanation: "The desk balances are 4, 9, then 25." }],
		cases: [
			["13\n0", "13"],
			["4\n2\n1 2 4\n4 1 0", "0"],
			["2\n2\n1 3 0\n3 1 0", "0"],
			["19\n1\n9 19 9", "0"],
			["1000000000000\n3\n10000 1 0\n10000 1 0\n10000 1 1", "999999999999999999999999"],
			["9\n3\n5 3 2\n1 4 1\n4 3 1", "1"],
		]
	}),
	question({
		id: 'bank-two-departures', unitId: 'integer-arithmetic', title: "Two departures", skill: "Reconcile two recurring timetables with offsets",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'integer-rules', role: 'transfer', context: 'harbour-timetables' },
		prompt: "One ferry first leaves at minute A and then every P minutes. Another first leaves at minute B and then every Q minutes. Neither departs before its first departure. Read A P B Q H. A, B and H are integers from 0 to 10^12. P and Q are integers from 1 to 1,000. Print the earliest minute when both ferries leave, if it is at most H. Otherwise print NONE.",
		hints: ["How does a proposed shared departure relate to each ferry’s own first departure?"],
		rubric: ["Includes both initial offsets", "Respects the horizon", "Avoids replaying irrelevant elapsed minutes"],
		examples: [{ input: "7 6 3 8 40", output: "19", explanation: "The first service leaves at 7, 13, 19 and so on. The second leaves at 3, 11, 19 and so on." }],
		cases: [
			["0 2 1 2 100", "NONE"],
			["4 5 4 3 4", "4"],
			["3 4 19 8 21", "19"],
			["3 4 19 8 18", "NONE"],
			["6 1 9 1 9", "9"],
			["999999000000 997 999999000010 991 1000000000000", "999999331004"],
		]
	}),
	question({
		id: 'bank-ribbon-cuts', unitId: 'integer-arithmetic', title: "Ribbon cuts", skill: "Choose the largest feasible common measurement",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'integer-rules', role: 'transfer', context: 'stage-decorations' },
		prompt: "Three ribbons have whole-centimetre lengths A, B and C. Each ribbon must be cut into pieces of the same whole-centimetre length, with no waste. The pieces should be as long as possible. Read A B C, each from 1 to 10^12. Print the chosen piece length and the total number of pieces.",
		hints: ["What must be true for each ribbon length to leave no waste?"],
		rubric: ["Checks divisibility for every ribbon", "Uses the longest length that works", "Adds all piece counts"],
		examples: [{ input: "15 21 9", output: "3 15", explanation: "Pieces of length 3 divide all three ribbons, giving 5, 7 and 3 pieces." }],
		cases: [
			["1 1 1", "1 3"],
			["5 5 5", "5 3"],
			["12 24 36", "12 6"],
			["9 21 16", "1 46"],
			["1000000000000 500000000000 500000000000", "500000000000 4"],
			["1000000000000 999999999999 999999999998", "1 2999999999997"],
		]
	}),
	question({
		id: 'bank-split-nameplate', unitId: 'strings-digits', title: "Split the nameplate", skill: "Read a string and preserve alternating positions",
		marks: 2, difficulty: 'Core', adaptive: { skillId: 'digits-and-symbols', role: 'prerequisite', context: 'metal-nameplates' },
		prompt: "Read one string of 1 to 100 characters, each an uppercase letter or decimal digit. Print the characters in positions 1, 3, 5 and so on on the first line. Print the characters in positions 2, 4, 6 and so on on the second line. Keep their original order. If there is no even-position character, print EMPTY on the second line.",
		hints: ["Which printed line contains the first character?"],
		rubric: ["Keeps zeros as characters", "Prints both lines even for one-character input"],
		examples: [{ input: "A103C9", output: "A0C\n139", explanation: "The characters in positions 1, 3 and 5 are A, 0 and C." }],
		cases: [
			["0", "0\nEMPTY"],
			["00", "0\n0"],
			["000123", "002\n013"],
			["BANANA", "BNN\nAAA"],
			["XYZ0123", "XZ13\nY02"],
			["10101", "111\n00"],
		]
	}),
	question({
		id: 'bank-entry-seal', unitId: 'strings-digits', title: "Entry seal", skill: "Apply positional weights to a string of digits",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'digits-and-symbols', role: 'check', context: 'document-seals' },
		prompt: "A seal is a string of 1 to 100,000 decimal digits, which may start with zeros. Read the seal. Multiply its digits, in reading order from the first character, by the repeating weights 1, 2, 3, 1, 2, 3, and so on. Add the products and print the final digit of that sum.",
		hints: ["Does a leading zero still take up a position in the cycle of weights?"],
		rubric: ["Repeats the weights from the first character", "Keeps leading zeros in position", "Outputs one decimal digit"],
		examples: [{ input: "0472", output: "1", explanation: "The weighted sum is 0×1 + 4×2 + 7×3 + 2×1 = 31." }],
		cases: [
			["0", "0"],
			["9", "9"],
			["09", "8"],
			["90", "9"],
			["123123", "8"],
			["000000003456", "1"],
			["9999999", "7"],
			['9876'.repeat(25_000), '2'],
		]
	}),
	question({
		id: 'bank-rotated-serial', unitId: 'strings-digits', title: "Rotated serial", skill: "Reposition digits while preserving leading zeros",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'digits-and-symbols', role: 'check', context: 'serial-tape' },
		prompt: "Read a serial string of 1 to 20,000 decimal digits on the first line and a nonnegative integer K at most 10^18 on the second. One cut moves the first digit to the end. Print the serial after K cuts. Print the same number of characters as the input, including leading zeros.",
		hints: ["What is the effect of a number of cuts equal to the length of the serial?"],
		rubric: ["Handles huge cuts without simulating them", "Preserves all characters and zeros"],
		examples: [{ input: "00192\n3", output: "92001", explanation: "The first three digits move to the end as 001." }],
		cases: [
			["0\n1000000000", "0"],
			["0000\n7", "0000"],
			["123\n0", "123"],
			["7654\n4", "7654"],
			["0001\n1", "0010"],
			["1003\n1000000000000000000", "1003"],
		]
	}),
	question({
		id: 'bank-display-total', unitId: 'strings-digits', title: "Display total", skill: "Decode and re-encode a sum in a stated base",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'digits-and-symbols', role: 'application', context: 'calculator-displays' },
		prompt: "Read B X Y on one line. B is a base from 2 to 16. X and Y each have between 1 and 60 digits in base B and may begin with zeros. Decimal digits 0–9 represent their usual values and A–F represent values 10–15. Print their sum in base B using those characters. Omit leading zeros except when printing the result 0.",
		hints: ["What happens when the sum needs one more digit?"],
		rubric: ["Handles carries in the specified base", "Uses exact arithmetic", "Omits leading zeros from the result"],
		examples: [{ input: "16 00AF 0021", output: "D0", explanation: "AF and 21 are 175 and 33 in decimal. Their sum is 208, written D0 in base 16." }],
		cases: [
			["2 0111 1", "1000"],
			["16 FFFF 1", "10000"],
			["3 000 0", "0"],
			["10 00095 005", "100"],
			["7 666 1", "1000"],
			["12 B00B 001B", "B02A"],
			["16 FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF 1", "1000000000000000000000000000000000000000000000000000000000000"],
		]
	}),
	question({
		id: 'bank-reordered-labels', unitId: 'strings-digits', title: "Reordered labels", skill: "Compare digit multiplicities across strings",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'digits-and-symbols', role: 'application', context: 'warehouse-labels' },
		prompt: "Read N (1 to 50,000), then N lines containing labels of 1 to 20 decimal digits. Labels may begin with zeros and identical labels may appear more than once. Two different rows form a match when rearranging the digits of either label gives the other. Print the number of matching pairs of rows. Count each pair once.",
		hints: ["Would sorting the digits drop any zeros?"],
		rubric: ["Uses digit multiplicities including zeros", "Counts distinct rows even when labels repeat"],
		examples: [{ input: "5\n021\n120\n100\n010\n021", output: "4", explanation: "Rows 1, 2 and 5 make three pairs; rows 3 and 4 make one more." }],
		cases: [
			["1\n00", "0"],
			["4\n1\n01\n001\n0001", "0"],
			["3\n112\n122\n211", "1"],
			["5\n12\n21\n21\n121\n211", "4"],
			["4\n007\n07\n700\n70", "2"],
			["3\n00000000000000000001\n10000000000000000000\n1000000000000000000", "1"],
		]
	}),
	question({
		id: 'bank-corrected-stamp', unitId: 'strings-digits', title: "Corrected stamp", skill: "Decide whether exactly one swap explains a correction",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'digits-and-symbols', role: 'transfer', context: 'post-office-stamps' },
		prompt: "A stamp can be corrected by swapping exactly two characters in distinct positions, even if the two characters are equal. Read two lines of decimal digits of the same length from 1 to 100,000. Print YES if the first line can become the second with exactly one swap, or NO otherwise. The digits can start with zeros.",
		hints: ["Which positions would a single swap leave unchanged?"],
		rubric: ["Requires exactly one swap", "Handles identical strings and repeated digits", "Compares only necessary positions"],
		examples: [{ input: "3091\n9031", output: "YES", explanation: "Swapping the first and third characters changes 3091 into 9031." }],
		cases: [
			["0\n0", "NO"],
			["001\n001", "YES"],
			["011\n101", "YES"],
			["123\n123", "NO"],
			["1234\n2341", "NO"],
			["0012\n0022", "NO"],
			["123\n132", "YES"],
			["1122\n2211", "NO"],
		]
	}),
	question({
		id: 'bank-gallery-tile', unitId: 'strings-digits', title: "Gallery tile", skill: "Convert a printed serial into a grid address",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'digits-and-symbols', role: 'transfer', context: 'gallery-floor' },
		prompt: "An H by W gallery floor has rows numbered top to bottom and columns left to right, both from 1. A printer labels the tiles from 1 upwards. It labels the first row left to right, the second right to left, the third left to right, and so on. Read H W K, where 1 ≤ H,W ≤ 10^9 and 1 ≤ K ≤ H×W. Print the row and column of tile label K.",
		hints: ["Which label is first on the second row, and which side of that row contains it?"],
		rubric: ["Uses both dimensions and one-based positions", "Reverses alternate rows", "Handles labels beyond ordinary 32-bit integers"],
		examples: [{ input: "3 4 6", output: "2 3", explanation: "The second row reads 8, 7, 6, 5 from left to right." }],
		cases: [
			["1 1 1", "1 1"],
			["3 4 4", "1 4"],
			["3 4 5", "2 4"],
			["3 4 8", "2 1"],
			["4 1 4", "4 1"],
			["1000000000 1000000000 1000000000000000000", "1000000000 1"],
			["1000000000 1000000000 999999999000000001", "1000000000 1000000000"],
		]
	}),
	question({
		id: 'bank-hilltop-readings', unitId: 'strings-digits', title: "Hilltop readings", skill: "Inspect the neighbours on both sides",
		marks: 2, difficulty: 'Core', adaptive: { skillId: 'simultaneous-updates', role: 'prerequisite', context: 'hill-profile' },
		prompt: "Read N (1 to 100,000) and then N space-separated signed heights on the next line. Heights are between −100,000 and 100,000. An interior reading is a hilltop if it is strictly greater than both adjacent readings. Endpoints are never hilltops. Print the number of hilltops.",
		hints: ["Does a flat top meet the strict comparison?"],
		rubric: ["Excludes endpoints", "Rejects equal neighbours", "Examines overlapping triples"],
		examples: [{ input: "6\n1 4 3 7 7 2", output: "1", explanation: "Height 4 is a hilltop. Neither 7 qualifies because the other 7 is next to it." }],
		cases: [
			["1\n33", "0"],
			["2\n1 4", "0"],
			["5\n-5 -1 -8 -2 -9", "2"],
			["4\n1 2 3 4", "0"],
			["4\n1 3 3 1", "0"],
			["7\n0 5 0 5 0 5 0", "3"],
			["5\n100000 0 -100000 0 100000", "0"],
		]
	}),
	question({
		id: 'bank-retired-colours', unitId: 'strings-digits', title: "Retired colours", skill: "Read all removal conditions before changing the row",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'simultaneous-updates', role: 'check', context: 'colour-shipping' },
		prompt: "Read a row of 1 to 20,000 uppercase letters. A letter is retired if it currently has an identical letter immediately to its left or right. Retire every marked letter at the same time. Do this once. Print the remaining letters in their original order, or EMPTY if no letters remain.",
		hints: ["If two letters become neighbours only after the removals, do they matter in this update?"],
		rubric: ["Uses neighbours in the original row", "Removes every member of repeated runs", "Performs one update"],
		examples: [{ input: "ABBAAC", output: "AC", explanation: "Both Bs and both As in the middle are retired. The initial A and final C stay." }],
		cases: [
			["A", "A"],
			["AAAA", "EMPTY"],
			["ABBA", "AA"],
			["ABCCBA", "ABBA"],
			["AABCDDDDE", "BCE"],
			["AAABBBCCC", "EMPTY"],
			["ABABABA", "ABABABA"],
			["XXYXX", "Y"],
		]
	}),
	question({
		id: 'bank-signal-relay', unitId: 'strings-digits', title: "Signal relay", skill: "Read both old neighbours in a circular row",
		marks: 3, difficulty: 'Core', adaptive: { skillId: 'simultaneous-updates', role: 'check', context: 'circular-lamps' },
		prompt: "Read a circular row of 3 to 20,000 lamps, written as a string of zeros and ones. After one tick a lamp is on if exactly one of its two neighbours was on, and off otherwise. All lamps change at the same time. The endpoints in the string are adjacent around the circle. Print the new row.",
		hints: ["When updating the last lamp, which old values are its two neighbours?"],
		rubric: ["Uses both circular neighbours", "Computes every result from the old row"],
		examples: [{ input: "10110", output: "00110", explanation: "The third and fourth lamps each have one neighbour on. The other lamps have either two or zero neighbours on." }],
		cases: [
			["000", "000"],
			["111", "000"],
			["100", "011"],
			["0100", "1010"],
			["010101", "000000"],
			["10101", "10001"],
			["1100000001", "0110000011"],
			['10'.repeat(10_000), '0'.repeat(20_000)],
		]
	}),
	question({
		id: 'bank-ink-proof', unitId: 'strings-digits', title: "Ink proof", skill: "Repeat a median update from an unmodified snapshot",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'simultaneous-updates', role: 'application', context: 'printing-press' },
		prompt: "Read T (0 to 100) on one line, then a string of 1 to 400 decimal digits. At each tick the end digits stay unchanged. Each interior digit becomes the middle value when its own digit and its two neighbours are sorted. All digits use the previous tick’s values. Print the string after T ticks.",
		hints: ["What three values are available to an interior digit at the start of a tick?"],
		rubric: ["Preserves endpoints and leading zeros", "Updates from a complete previous row", "Repeats exactly T times"],
		examples: [{ input: "2\n81941", output: "88441", explanation: "The first tick produces 88441. The second tick leaves it unchanged." }],
		cases: [
			["0\n012345", "012345"],
			["15\n3", "3"],
			["14\n39", "39"],
			["1\n09090", "00900"],
			["4\n0009000", "0000000"],
			["3\n9292929", "9999999"],
			["100\n44578489998899", "44577889998899"],
		]
	}),
	question({
		id: 'bank-differential-scores', unitId: 'strings-digits', title: "Differential scores", skill: "Combine changes contributed by overlapping pairs",
		marks: 5, difficulty: 'Stretch', adaptive: { skillId: 'simultaneous-updates', role: 'application', context: 'score-desk' },
		prompt: "Read N (1 to 12,000) and N space-separated integer scores from −100 to 100. For every adjacent pair with unequal scores, award the lower score one point and deduct one point from the higher score. A pair with equal scores makes no change. Apply all deductions and awards based on the original scores. Print the resulting N scores on one line.",
		hints: ["Can one score be changed by two distinct comparisons?"],
		rubric: ["Uses old scores to decide all pair outcomes", "Combines changes from both neighbours", "Preserves the total score"],
		examples: [{ input: "4\n3 1 4 4", output: "2 3 3 4", explanation: "The second score is lower than both neighbours, so it receives two points." }],
		cases: [
			["1\n-100", "-100"],
			["2\n0 0", "0 0"],
			["3\n-1 0 1", "0 0 0"],
			["3\n0 2 0", "1 0 1"],
			["5\n4 1 3 1 4", "3 3 1 3 3"],
			["5\n1 2 2 2 4", "2 1 2 3 3"],
			["6\n100 -100 100 -100 100 -100", "99 -98 98 -98 98 -99"],
		]
	}),
	question({
		id: 'bank-thaw-line', unitId: 'strings-digits', title: "Thaw line", skill: "Predict the last change in overlapping waves",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'simultaneous-updates', role: 'transfer', context: 'reservoir-ice' },
		prompt: "Read a line of 1 to 100,000 characters representing a reservoir. W means water and I means ice. Each minute, every ice section adjacent to a water section becomes water. New water cannot melt another section until the following minute. The ends are not neighbours. Print how many minutes it takes for the line to become all water, or -1 if it never does.",
		hints: ["If water approaches the same ice section from both ends, which arrival matters?"],
		rubric: ["Handles both end segments and interior segments", "Treats new water as active only on the next minute", "Avoids scanning the full line once per minute"],
		examples: [{ input: "IIWIIIIWIII", output: "3", explanation: "The longest wait is for the three ice sections to the right of the final water section." }],
		cases: [
			["I", "-1"],
			["W", "0"],
			["WWWW", "0"],
			["WIIII", "4"],
			["IIIIW", "4"],
			["WIIIIIW", "3"],
			["IIWIIWIIW", "2"],
			["WIIIIIIWII", "3"],
			['W' + 'I'.repeat(99_999), '99999'],
		]
	}),
	question({
		id: 'bank-badge-packets', unitId: 'strings-digits', title: "Badge packets", skill: "Preserve round order when adjacent pairs combine",
		marks: 6, difficulty: 'Stretch', adaptive: { skillId: 'simultaneous-updates', role: 'transfer', context: 'badge-packing' },
		prompt: "Read a row of 1 to 400 uppercase badges. In each round form disjoint pairs from the left, beginning with positions 1 and 2, then 3 and 4, and so on. A pair of equal letters is replaced by the next letter in the alphabet, with ZZ becoming A. Unequal pairs and an unpaired final badge stay in place. After all pairs are processed, concatenate their results in order. Stop when a round makes no replacements. Print the remaining row.",
		hints: ["Does a new badge take part in another pairing during the round that creates it?"],
		rubric: ["Pairs disjoint positions using the old row", "Preserves unpaired and unequal badges", "Repeats until a round makes no replacement"],
		examples: [{ input: "AAAAC", output: "D", explanation: "The first round turns the pairs of As into two Bs, leaving BBC. The next round merges the Bs into C. The resulting CC becomes D." }],
		cases: [
			["A", "A"],
			["ABBA", "ABBA"],
			["ZZ", "A"],
			["AAAB", "BAB"],
			["AAAAAA", "CB"],
			["AAZZAA", "BAB"],
			["ABABAB", "ABABAB"],
			["ZZZZZ", "BZ"],
		]
	}),
];
