import type { PracticeQuestion } from '../types';

export const q2StateBank: PracticeQuestion[] = [
	{
		id: "bank-receipt-strip",
		unitId: "state-simulation",
		title: "Receipt strip",
		skill: "Undo the most recent receipt",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "ordered-state", role: "prerequisite", context: "receipt-strip" },
		prompt: `A receipt kiosk keeps a pile with the latest receipt on top.

Read an integer n (1 to 500), followed by n command lines. + x adds a receipt numbered x (1 to 999) on top. - removes the top receipt if there is one. ? prints the top number, or EMPTY if the pile is empty. Printed receipts stay on the pile. Numbers may repeat. There is at least one ? command.`,
		examples: [{ input: "5\n+ 6\n+ 9\n-\n?\n?", output: "6\n6", explanation: "The second receipt is removed. The first receipt remains in place after both lookups." }],
		tests: [
			{ input: "1\n?", output: "EMPTY" },
			{ input: "3\n-\n-\n?", output: "EMPTY" },
			{ input: "5\n+ 4\n+ 4\n-\n?\n?", output: "4\n4" },
			{ input: "6\n+ 999\n+ 1\n?\n-\n?\n-", output: "1\n999" },
			{ input: "8\n+ 9\n+ 3\n?\n-\n-\n-\n?\n?", output: "3\nEMPTY\nEMPTY" },
		],
		hints: ["Which number should remain visible after removing only the top one?"],
		rubric: ["Removes the latest receipt", "Keeps lookups read-only and handles empty removals"],
		sourceRefs: []
	},
	{
		id: "bank-museum-drawer",
		unitId: "state-simulation",
		title: "Museum drawer",
		skill: "Keep track of both ends",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "ordered-state", role: "check", context: "museum-drawer" },
		prompt: `A long drawer opens at both ends. AL x adds catalogue number x immediately inside its left end. AR x adds x immediately inside its right end. L removes the leftmost number and R removes the rightmost. Either removal leaves the drawer unchanged if empty.

Read an integer n (1 to 1,000), followed by n command lines. Each x is an integer from 1 to 999, and duplicates are allowed. Print one line per removal, giving the number removed or EMPTY. The drawer starts empty and there is at least one removal.`,
		examples: [{ input: "6\nAR 4\nAR 7\nAL 3\nL\nR\nL", output: "3\n7\n4", explanation: "The drawer is [3, 4, 7] before the first removal. The removals take 3, then 7, then 4." }],
		tests: [
			{ input: "2\nL\nR", output: "EMPTY\nEMPTY" },
			{ input: "4\nAL 2\nAL 2\nR\nL", output: "2\n2" },
			{ input: "5\nAL 8\nAR 9\nR\nAL 7\nR", output: "9\n8" },
			{ input: "5\nAR 999\nR\nR\nAR 1\nL", output: "999\nEMPTY\n1" },
			{ input: "7\nAL 1\nAL 2\nAR 3\nR\nR\nAL 4\nL", output: "3\n1\n4" },
		],
		hints: ["Write the drawer from left to right after each addition."],
		rubric: ["Adds to the specified end", "Removes from the specified end and preserves duplicates"],
		sourceRefs: []
	},
	{
		id: "bank-crate-hoist",
		unitId: "state-simulation",
		title: "Crate hoist",
		skill: "Move a whole block without reversing it",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "ordered-state", role: "check", context: "crate-hoist" },
		prompt: `Two stacks of crates are called A and B. A hoist can move several crates at once. It lifts them as one block and puts that block on top of the other stack, with the same crate at the top.

The first two input lines give A and B from bottom to top. Each contains 1 to 20 uppercase letters, or - for an empty stack. Letters can repeat. Next read n (0 to 100), then n lines, each AB k or BA k, where k is from 0 to 40. Move up to k of the top crates in the indicated direction. If fewer than k are available, lift all of them. Print the final A and B on separate lines in the same format.`,
		examples: [{ input: "ABC\nD\n2\nAB 2\nBA 1", output: "AC\nDB", explanation: "The top block BC moves intact from ABC onto D. B is then DBC. Moving one crate back puts C on A." }],
		tests: [
			{ input: "A\n-\n0", output: "A\n-" },
			{ input: "ABC\n-\n1\nAB 0", output: "ABC\n-" },
			{ input: "-\n-\n1\nBA 40", output: "-\n-" },
			{ input: "AABA\nXX\n1\nAB 40", output: "-\nXXAABA" },
			{ input: "ABC\nYZ\n4\nBA 1\nAB 2\nBA 3\nAB 1", output: "ABYC\nZ" },
			{ input: "AB\nCDE\n2\nAB 3\nBA 40", output: "CDEAB\n-" },
		],
		hints: ["What lies directly under the lifted block after it arrives?"],
		rubric: ["Respects the bottom-to-top display order", "Preserves block order and handles moving zero crates"],
		sourceRefs: []
	},
	{
		id: "bank-return-desk",
		unitId: "state-simulation",
		title: "Return desk",
		skill: "Cancel reservations without changing their order",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "ordered-state", role: "application", context: "return-desk" },
		prompt: `People wait at a return desk. WAIT x joins ticket x at the back. If x is already waiting, its place stays the same. LEAVE x removes x wherever it is waiting. If it was not waiting, nothing happens. CALL serves and removes the ticket that has waited the longest since it last joined.

Read n (1 to 10,000), then n command lines. Ticket numbers are integers from 1 to 10,000. The desk starts empty and there is at least one CALL. Print the number served at each CALL on a new line. Print EMPTY on that line if nobody is waiting.`,
		examples: [{ input: "7\nWAIT 9\nWAIT 4\nLEAVE 9\nWAIT 9\nWAIT 4\nCALL\nCALL", output: "4\n9", explanation: "9 leaves and rejoins behind 4. Repeating WAIT 4 does not move 4 to the back." }],
		tests: [
			{ input: "1\nCALL", output: "EMPTY" },
			{ input: "5\nWAIT 2\nWAIT 3\nWAIT 2\nCALL\nCALL", output: "2\n3" },
			{ input: "6\nWAIT 2\nLEAVE 9\nWAIT 9\nLEAVE 2\nCALL\nCALL", output: "9\nEMPTY" },
			{ input: "8\nWAIT 10000\nCALL\nWAIT 10000\nWAIT 1\nLEAVE 10000\nWAIT 10000\nCALL\nCALL", output: "10000\n1\n10000" },
			{ input: "7\nWAIT 1\nWAIT 2\nWAIT 3\nLEAVE 2\nCALL\nCALL\nCALL", output: "1\n3\nEMPTY" },
		],
		hints: ["If a ticket leaves and comes back, what is its arrival time now?"],
		rubric: ["Invalidates only the current reservation", "Retains the order of everyone else and ignores duplicate arrivals"],
		sourceRefs: []
	},
	{
		id: "bank-peg-loop",
		unitId: "state-simulation",
		title: "Peg loop",
		skill: "Track a marker while changing a ring",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "ordered-state", role: "application", context: "peg-loop" },
		prompt: `A marker points to one peg in a ring. You are given its starting letters in clockwise order, starting at the marked peg.

The first line contains 1 to 26 distinct lowercase letters. Next read n (0 to 100), then n commands. F k moves the marker k pegs clockwise, with negative k meaning anticlockwise (−1,000 to 1,000). I x puts letter x immediately clockwise of the marked peg without moving the marker. An inserted letter is always absent from the ring. D removes the marked peg and moves the marker to its clockwise successor, unless there is only one peg, in which case D does nothing. Print the final clockwise order starting at the marked peg.`,
		examples: [{ input: "abcd\n3\nF 2\nI x\nD", output: "xdab", explanation: "F 2 puts the marker at c. Then x is inserted between c and d. Removing c moves the marker to x." }],
		tests: [
			{ input: "a\n2\nF -1000\nD", output: "a" },
			{ input: "ab\n2\nI c\nF 1", output: "cba" },
			{ input: "abc\n1\nF -1", output: "cab" },
			{ input: "abc\n4\nF 2\nD\nI c\nF -1", output: "bac" },
			{ input: "ab\n5\nD\nD\nI a\nF 1\nD", output: "b" },
			{ input: "mnop\n2\nF 0\nF 1000", output: "mnop" },
		],
		hints: ["On deletion, which peg is marked if you are at the end of your current list?"],
		rubric: ["Maintains a valid marker through changes to the ring", "Wraps in both directions using the current ring size"],
		sourceRefs: []
	},
	{
		id: "bank-margin-editor",
		unitId: "state-simulation",
		title: "Margin editor",
		skill: "Preserve the boundary between two parts of a line",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "ordered-state", role: "transfer", context: "margin-editor" },
		prompt: `A narrow writing strip begins empty, with a caret at the beginning. I x types one lowercase letter at the caret and moves it just after that letter. L moves the caret one character left if possible. R moves it one character right if possible. D erases the character immediately to the left of the caret if there is one, leaving the caret one position to the left.

Read n (1 to 12,000), followed by n command lines. Print the finished text (or - if empty), then the number of characters left of the caret, on a new line.`,
		examples: [{ input: "4\nI a\nI c\nL\nI b", output: "abc\n2", explanation: "Typing a and c gives ac. Moving left leaves the caret between them. Typing b fills that gap." }],
		tests: [
			{ input: "2\nD\nR", output: "-\n0" },
			{ input: "6\nI a\nI b\nL\nD\nR\nI c", output: "bc\n2" },
			{ input: "5\nI a\nI a\nD\nL\nD", output: "a\n0" },
			{ input: "7\nI c\nL\nL\nI a\nR\nR\nD", output: "a\n1" },
			{ input: "8\nI b\nI d\nL\nI c\nL\nL\nI a\nR", output: "abcd\n2" },
			{ input: "12000\n" + "I a\nL\nI b\nL\n".repeat(3000).trimEnd(), output: "ba".repeat(3000) + "\n0" },
		],
		hints: [],
		rubric: ["Keeps the insertion point between characters", "Handles left and right boundaries without erasing the wrong side"],
		sourceRefs: []
	},
	{
		id: "bank-sound-takes",
		unitId: "state-simulation",
		title: "Sound takes",
		skill: "Keep the live sequence and its reversible edits consistent",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "ordered-state", role: "transfer", context: "sound-takes" },
		prompt: `A sound editor builds a recording from takes. N x appends a take numbered x and discards everything that could have been restored. U takes the final take out of the recording, keeping it available for restoration. R restores the most recently removed take to the end. U on an empty recording and R when nothing can be restored have no effect. A ? command asks for the number of the final take currently in the recording.

Read n (1 to 10,000), then n command lines. Numbers x are integers from 1 to 9,999 and can repeat. Print the answer to each ? on a separate line, using EMPTY when appropriate. There is at least one ? command.`,
		examples: [{ input: "6\nN 8\nN 5\nU\nU\nR\n?", output: "8", explanation: "Undo removes 5 then 8. One restore brings back 8, the most recently removed take." }],
		tests: [
			{ input: "3\nU\nR\n?", output: "EMPTY" },
			{ input: "7\nN 1\nN 2\nU\nN 3\nR\nU\n?", output: "1" },
			{ input: "8\nN 6\nN 6\nU\n?\nU\n?\nR\n?", output: "6\nEMPTY\n6" },
			{ input: "8\nN 4\nU\nU\nR\nR\n?\nU\n?", output: "4\nEMPTY" },
			{ input: "9\nN 9999\nN 1\nU\n?\nR\n?\nU\nU\n?", output: "9999\n1\nEMPTY" },
		],
		hints: [],
		rubric: ["Tracks both removal and restoration in the correct order", "A new take clears only the ability to restore discarded takes"],
		sourceRefs: []
	},
	{
		id: "bank-ticket-gate",
		unitId: "state-simulation",
		title: "Ticket gate",
		skill: "Check a condition before updating a counter",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "rules-and-ties", role: "prerequisite", context: "ticket-gate" },
		prompt: `A ticket gate holds a nonnegative credit. On B it adds 2 credits. On R it resets the credit to zero. On S it opens if the current credit is at least 3 and uses exactly 3 credits. An unsuccessful opening uses no credit.

Read the initial credit (0 to 100) on the first line and a string of 1 to 100 commands on the second. The string contains at least one S. Print Y for every successful S and N for every unsuccessful S, as one string. On the next line print the remaining credit.`,
		examples: [{ input: "3\nSBSBS", output: "YNY\n1", explanation: "The first opening succeeds and leaves zero. One bonus does not buy the second opening. After one more bonus, the final opening succeeds and leaves one." }],
		tests: [
			{ input: "0\nS", output: "N\n0" },
			{ input: "2\nSSBSS", output: "NNYN\n1" },
			{ input: "7\nSRBS", output: "YN\n2" },
			{ input: "10\nRRBBS", output: "Y\n1" },
			{ input: "9\nSSSS", output: "YYYN\n0" },
			{ input: "2\nBSRS", output: "YN\n0" },
		],
		hints: ["What happens when the credit is exactly three?"],
		rubric: ["Only successful openings cost credit", "Applies every command in its original order"],
		sourceRefs: []
	},
	{
		id: "bank-storehouse-heater",
		unitId: "state-simulation",
		title: "Storehouse heater",
		skill: "Keep a state between two trigger thresholds",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "rules-and-ties", role: "check", context: "storehouse-heater" },
		prompt: `A heater switches on at or below a lower temperature and switches off at or above a higher one. A reading between the thresholds leaves it as it was.

The first line gives the lower threshold, the higher threshold and the initial state (Y or N). The thresholds are distinct, lower first. The second line lists 1 to 100 space-separated temperature readings. Temperatures and thresholds are integers from −50 to 50. Print the heater state after every reading as a string of Y and N.`,
		examples: [{ input: "0 3 N\n1 0 2 3 2", output: "NYYNN", explanation: "A reading of 1 leaves it off. At 0 it switches on, and 2 keeps it on. At 3 it switches off, and 2 keeps it off." }],
		tests: [
			{ input: "-50 50 Y\n-50 0 50 1 -49", output: "YYNNN" },
			{ input: "1 2 N\n1 2 1 2", output: "YNYN" },
			{ input: "-1 4 N\n0 2 3", output: "NNN" },
			{ input: "-2 5 Y\n0 2 3", output: "YYY" },
			{ input: "0 10 Y\n10 9 -1 1 10 0", output: "NNYYNY" },
			{ input: "3 7 N\n3", output: "Y" },
		],
		hints: ["Can the same middle temperature give two different answers?"],
		rubric: ["Uses inclusive thresholds", "Keeps the previous state when neither limit is reached"],
		sourceRefs: []
	},
	{
		id: "bank-snack-counter",
		unitId: "state-simulation",
		title: "Snack counter",
		skill: "Apply all tie rules to the current stock",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "rules-and-ties", role: "check", context: "snack-counter" },
		prompt: `A snack stall displays its items in numbered slots. A customer chooses the most expensive item they can afford that is still in stock. Among items at that price they choose the one with the most units left. If still tied, they pick the lowest slot number. Each purchase removes one unit.

The first line gives n and m, the numbers of slots (1 to 10) and customers (1 to 100). The next n lines give the price (1 to 100) and stock (0 to 100) of each slot. The last line gives m budgets (0 to 100) in arrival order. Print the selected slot numbers, separated by spaces, using 0 for a customer who buys nothing.`,
		examples: [{ input: "3 3\n8 2\n8 2\n2 5\n8 8 3", output: "1 2 3", explanation: "Slot 1 starts tied with slot 2 on price and stock. After one sale from slot 1, slot 2 has more stock at the same price. The third customer can only afford slot 3." }],
		tests: [
			{ input: "1 3\n10 1\n9 10 10", output: "0 1 0" },
			{ input: "2 3\n6 1\n6 3\n6 6 6", output: "2 2 1" },
			{ input: "3 4\n9 0\n10 2\n8 3\n9 10 8 0", output: "3 2 3 0" },
			{ input: "3 4\n3 1\n3 1\n3 1\n3 3 3 3", output: "1 2 3 0" },
			{ input: "2 4\n1 100\n100 2\n100 100 100 0", output: "2 2 1 0" },
		],
		hints: ["At what point should the item count be reduced?"],
		rubric: ["Checks availability and budget first", "Applies both tie rules in order using current counts"],
		sourceRefs: []
	},
	{
		id: "bank-repair-benches",
		unitId: "state-simulation",
		title: "Repair benches",
		skill: "Schedule waits and completions in their correct order",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "rules-and-ties", role: "application", context: "repair-benches" },
		prompt: `A workshop has identical benches numbered 1 to b. Jobs are assigned in input order. Each job can start at its arrival time or when a bench becomes free, whichever is later. For the current job, find the earliest possible start on any bench. If more than one bench can start it at that time, choose the lowest bench number. The chosen bench stays occupied until the job finishes. Starting exactly when the previous job finishes is allowed.

Read b and n on the first line (1 ≤ b ≤ 12, 1 ≤ n ≤ 300). Each of the next n lines gives an arrival time (0 to 10,000) and a positive duration (1 to 100). Arrival times never decrease, and jobs arriving together follow input order. Print one line per job with its bench number and finish time, separated by a space.`,
		examples: [{ input: "2 3\n0 2\n0 2\n1 4", output: "1 2\n2 2\n1 6", explanation: "The first two jobs start immediately on benches 1 and 2. The third waits for time 2, when either bench can start it, and takes bench 1." }],
		tests: [
			{ input: "1 3\n0 3\n1 2\n3 1", output: "1 3\n1 5\n1 6" },
			{ input: "2 3\n0 2\n0 1\n9 2", output: "1 2\n2 1\n1 11" },
			{ input: "3 5\n2 7\n2 4\n2 4\n3 2\n6 1", output: "1 9\n2 6\n3 6\n2 8\n3 7" },
			{ input: "2 4\n0 1\n0 5\n1 3\n4 1", output: "1 1\n2 5\n1 4\n1 5" },
			{ input: "3 2\n10000 100\n10000 1", output: "1 10100\n2 10001" },
		],
		hints: ["If two benches were both idle before this job arrived, what is their earliest *possible start* for it?"],
		rubric: ["Uses an actual start time rather than the last finish as the priority", "Treats arrivals and finishes at the same time correctly"],
		sourceRefs: []
	},
	{
		id: "bank-handicap-heats",
		unitId: "state-simulation",
		title: "Handicap heats",
		skill: "Use the score and wins before each match",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "rules-and-ties", role: "application", context: "handicap-heats" },
		prompt: `Teams compete two at a time. The team with fewer points going into a heat wins. If tied on points, the team with more previous wins wins. If tied on both, the lower team number wins. After a heat, the winner gains 3 points and one win. The other team gains 1 point.

Read the number of teams n (2 to 30) and heats m (1 to 200). The next m lines each contain two different team numbers from 1 to n. All scores and wins start at zero. Print the winner numbers in heat order, separated by spaces. On a second line print the final scores in team number order.`,
		examples: [{ input: "2 2\n1 2\n2 1", output: "1 2\n4 4", explanation: "Team 1 wins the initial tie and goes to 3 points. Team 2 has only 1 point before the second heat, so wins the next heat." }],
		tests: [
			{ input: "3 1\n3 2", output: "2\n0 3 1" },
			{ input: "2 5\n1 2\n1 2\n2 1\n2 1\n1 2", output: "1 2 1 2 1\n11 9" },
			{ input: "4 5\n2 1\n4 3\n1 3\n2 4\n4 3", output: "1 3 1 2 4\n6 4 5 5" },
			{ input: "3 6\n3 1\n3 2\n1 2\n3 1\n3 2\n2 1", output: "1 2 1 3 2 1\n10 8 6" },
			{ input: "4 9\n1 2\n3 4\n2 3\n2 4\n1 2\n2 4\n3 2\n3 2\n2 4", output: "1 3 2 4 1 4 3 3 4\n6 10 10 10" },
			{ input: "4 4\n1 2\n4 2\n2 3\n4 2", output: "1 4 3 4\n3 4 3 6" },
		],
		hints: ["Keep the compared scores separate from the points awarded for the current heat."],
		rubric: ["Uses the recorded state before awarding points", "Updates the winner count and both scores without reordering teams"],
		sourceRefs: []
	},
	{
		id: "bank-water-ration",
		unitId: "state-simulation",
		title: "Water ration",
		skill: "Keep priorities and remaining resources consistent",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "rules-and-ties", role: "transfer", context: "water-ration" },
		prompt: `A village has several water tanks. Each delivery must come entirely from one tank. Among tanks that can fill the request, use the one that has already supplied the least water. Resolve a tie by taking the tank with the most water remaining. If still tied choose the lowest tank number. If no tank has enough, skip that delivery.

Read n and m, the number of tanks (1 to 30) and requests (1 to 1,000). The second line gives n starting volumes (0 to 10,000); the third gives m positive request sizes (1 to 10,000), in order. Print the tank numbers used, separated by spaces, with - for a skipped delivery. On the next line print the remaining tank volumes in index order.`,
		examples: [{ input: "2 2\n5 8\n2 3", output: "2 1\n2 6", explanation: "The tanks have supplied nothing at first. Tank 2 has more water, so it fills the first request. Tank 1 then has supplied less than tank 2 and fills the second request." }],
		tests: [
			{ input: "1 3\n3\n2 2 1", output: "1 - 1\n0" },
			{ input: "2 3\n0 0\n1 5 2", output: "- - -\n0 0" },
			{ input: "3 4\n7 7 7\n4 4 4 4", output: "1 2 3 -\n3 3 3" },
			{ input: "2 4\n4 10\n6 5 4 4", output: "2 - 1 2\n0 0" },
			{ input: "3 6\n1 3 7\n2 1 3 5 2 1", output: "3 2 3 - 2 1\n0 0 2" },
			{ input: "1 2\n10000\n10000 1", output: "1 -\n0" },
			{ input: "3 5\n6 8 11\n1 2 1 4 2", output: "3 2 1 3 1\n3 6 6" },
		],
		hints: [],
		rubric: ["Keeps separate totals for water supplied and water remaining", "Ignores tanks that cannot supply the whole request"],
		sourceRefs: []
	},
	{
		id: "bank-claim-log",
		unitId: "state-simulation",
		title: "Claim log",
		skill: "Apply event order and exact time boundaries",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "rules-and-ties", role: "transfer", context: "claim-log" },
		prompt: `A depot records parcels by ID. FIND x w at minute t records parcel x as available from minute t up to but excluding minute t + w. It replaces any earlier record for x. DROP x removes the entry if present. CLAIM x at minute t succeeds if the depot has x and its availability has not expired. On success the entry is removed.

Read n (1 to 5,000) and then n log lines. Each starts with a time from 0 to 10,000 and one command, with x an integer from 1 to 1,000 and w from 1 to 1,000. Times never decrease. Process lines at the same time in input order. There is at least one CLAIM. Print YES or NO on a new line for each CLAIM.`,
		examples: [{ input: "4\n2 FIND 8 3\n5 CLAIM 8\n6 FIND 8 1\n6 CLAIM 8", output: "NO\nYES", explanation: "A parcel found at minute 2 with a window of 3 has expired at minute 5. The new record created next minute can be claimed immediately." }],
		tests: [
			{ input: "1\n0 CLAIM 1", output: "NO" },
			{ input: "6\n0 FIND 2 9\n0 DROP 2\n0 CLAIM 2\n0 FIND 2 1\n0 CLAIM 2\n0 CLAIM 2", output: "NO\nYES\nNO" },
			{ input: "5\n2 FIND 1 100\n3 FIND 1 1\n4 CLAIM 1\n5 DROP 1\n5 CLAIM 1", output: "NO\nNO" },
			{ input: "5\n1 CLAIM 2\n1 FIND 2 2\n2 FIND 1 1\n2 CLAIM 2\n3 CLAIM 1", output: "NO\nYES\nNO" },
			{ input: "5\n10000 FIND 1000 1000\n10000 CLAIM 1000\n10000 CLAIM 1000\n10000 DROP 2\n10000 CLAIM 2", output: "YES\nNO\nNO" },
		],
		hints: [],
		rubric: ["Applies availability with the correct strict deadline", "Respects same-time input order, removal and replacement"],
		sourceRefs: []
	},
	{
		id: "bank-glazed-edges",
		unitId: "state-simulation",
		title: "Glazed edges",
		skill: "Distinguish exposed edges from shared ones",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "grid-rules", role: "prerequisite", context: "glazed-edges" },
		prompt: `A baker coats the sides of square pastries. Only the exposed sides are coated: a side shared with another pastry cannot be reached. A side next to empty space or outside the tray is exposed.

Read the tray height and width (each 1 to 40). The following lines give its rows with # for a pastry and . for an empty square. Print the number of exposed sides.`,
		examples: [{ input: "2 2\n##\n.#", output: "8", explanation: "Three pastries contribute twelve sides before adjacency. Two shared edges remove four sides." }],
		tests: [
			{ input: "1 1\n.", output: "0" },
			{ input: "1 1\n#", output: "4" },
			{ input: "1 4\n##.#", output: "10" },
			{ input: "3 3\n###\n#.#\n###", output: "16" },
			{ input: "2 2\n#.\n.#", output: "8" },
			{ input: "3 4\n....\n####\n....", output: "10" },
		],
		hints: ["Does a corner that touches another pastry hide a complete side?"],
		rubric: ["Counts exposed edges on the tray boundary", "Omits both sides of every shared edge"],
		sourceRefs: []
	},
	{
		id: "bank-aisle-lamps",
		unitId: "state-simulation",
		title: "Aisle lamps",
		skill: "Trace straight lines without counting overlap twice",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "grid-rules", role: "check", context: "aisle-lamps" },
		prompt: `An indoor map uses L for a lamp, # for a wall and . for an empty floor square. Each lamp sends light north, south, east and west. Light continues past other lamps and stops at a wall or at the edge. Count the empty floor squares reached by one or more lamps.

Read the height and width (each 1 to 40), followed by the map rows. Print the count.`,
		examples: [{ input: "3 4\nL.#.\n....\n..L.", output: "6", explanation: "The top-left lamp lights three floor squares. The bottom lamp lights four, including the bottom-left square already lit by the first lamp. That makes six distinct squares." }],
		tests: [
			{ input: "1 1\nL", output: "0" },
			{ input: "1 5\nL.L#.", output: "1" },
			{ input: "3 1\nL\n#\n.", output: "0" },
			{ input: "3 3\n.L.\nL..\n...", output: "6" },
			{ input: "3 4\nL##.\n#..#\n.#.L", output: "1" },
			{ input: "2 3\n...\n...", output: "0" },
		],
		hints: ["Can one empty square be reached twice?"],
		rubric: ["Traces each beam only up to its nearest wall", "Counts empty illuminated cells once"],
		sourceRefs: []
	},
	{
		id: "bank-mirror-tiles",
		unitId: "state-simulation",
		title: "Mirror tiles",
		skill: "Distinguish direction from location",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "grid-rules", role: "check", context: "mirror-tiles" },
		prompt: `A beam visits square cells. A dot lets it travel straight. A wall # stops it immediately. A mirror / turns N to E, E to N, S to W and W to S. A mirror \\ turns N to W, W to N, S to E and E to S. After visiting a cell, move one square in the resulting direction.

Read a height and width (each 1 to 30), then the board rows, and then the starting row, column and direction (N, E, S or W). Row and column numbers are one-based. The beam visits the starting square before it moves. Print STOP r c at a wall, EXIT r c d if it leaves from cell r c in direction d, or LOOP if it never stops or leaves.`,
		examples: [{ input: "2 2\n./\n..\n1 1 E", output: "EXIT 1 2 N", explanation: "The beam travels east through the first dot and turns north when it visits the slash." }],
		tests: [
			{ input: "1 1\n#\n1 1 W", output: "STOP 1 1" },
			{ input: "1 1\n\\\n1 1 S", output: "EXIT 1 1 E" },
			{ input: "2 3\n.\\.\n.#.\n1 1 E", output: "STOP 2 2" },
			{ input: "2 2\n/\\\n\\/\n1 1 N", output: "LOOP" },
			{ input: "2 2\n/\\\n\\/\n1 1 S", output: "EXIT 1 1 W" },
			{ input: "3 3\n.\\.\n/./\n...\n1 1 E", output: "EXIT 3 2 S" },
			{ input: "3 3\n/\\\\\n\\.\\\n\\/\\\n2 2 N", output: "EXIT 3 3 E" },
		],
		hints: ["A beam can revisit the same square travelling another way. Would that repeat what happens next?"],
		rubric: ["Applies mirrors before moving and checks the new coordinates", "Detects repetition using the direction as part of a visit"],
		sourceRefs: []
	},
	{
		id: "bank-clay-hoppers",
		unitId: "state-simulation",
		title: "Clay hoppers",
		skill: "Simulate movement against the board left by earlier arrivals",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "grid-rules", role: "application", context: "clay-hoppers" },
		prompt: `A tray contains fixed shelves, shown as #, and empty cells, shown as dots. A new clay bead enters the top row at its chosen column. If the entry cell is already occupied, discard the bead. Otherwise it tries to move to the cell below, then the cell below-left, then below-right, taking the first empty in-bounds choice. If none is available, it settles where it is. A settled bead (o) blocks later beads just like a shelf.

Read the height and width (each 1 to 20), then the tray rows. The last line gives 1 to 300 starting column numbers, space-separated and one-based. Process the beads in that order. Print the final tray followed by the number of discarded beads on a new line.`,
		examples: [{ input: "2 3\n...\n.#.\n2 2 2", output: ".o.\no#o\n0", explanation: "The first bead enters in the middle. The shelf below it blocks the direct move, so it takes the lower left. The second bead takes the lower right. The third settles above the shelf." }],
		tests: [
			{ input: "1 1\n.\n1 1 1", output: "o\n2" },
			{ input: "1 1\n#\n1 1", output: "#\n2" },
			{ input: "3 3\n...\n.##\n...\n3 2 1 3", output: "..o\n.##\noo.\n1" },
			{ input: "2 3\n...\n...\n2 2 2 2 2", output: ".o.\nooo\n1" },
			{ input: "3 1\n.\n.\n.\n1 1 1 1", output: "o\no\no\n1" },
			{ input: "3 4\n....\n.##.\n#..#\n3 1 2 1 2 2", output: "oo..\no##.\n#oo#\n1" },
			{ input: "2 3\n...\n.#.\n2", output: "...\no#.\n0" },
		],
		hints: ["In a tie between two diagonal moves, which one must occur first?"],
		rubric: ["Uses the stated movement order and boundaries", "A settled bead affects all subsequent arrivals"],
		sourceRefs: []
	},
	{
		id: "bank-pond-drainage",
		unitId: "state-simulation",
		title: "Pond drainage",
		skill: "Separate interior regions from those open to the edge",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "grid-rules", role: "application", context: "pond-drainage" },
		prompt: `A liner map has dots for bare ground and hashes for covered ground. Rain can move between bare squares sharing an edge. A bare square has a drain if it can reach the outer edge of the map this way. Each connected group of bare squares without a drain forms its own pond.

Read the height and width (each 1 to 50), then the map rows. Print the number of ponds and the size in squares of the largest pond, separated by a space. The largest size is 0 when there are no ponds.`,
		examples: [{ input: "3 6\n######\n#..#.#\n######", output: "2 2", explanation: "The two adjacent dots make one pond. The solitary dot to their right is a different pond." }],
		tests: [
			{ input: "1 1\n.", output: "0 0" },
			{ input: "3 3\n###\n#.#\n###", output: "1 1" },
			{ input: "4 4\n.###\n#.##\n##.#\n####", output: "2 1" },
			{ input: "5 5\n###.#\n#...#\n#...#\n##.##\n#####", output: "0 0" },
			{ input: "4 5\n#####\n#.#.#\n###.#\n#####", output: "2 2" },
			{ input: "3 3\n...\n...\n...", output: "0 0" },
		],
		hints: ["Could a bare square well away from the boundary still drain?"],
		rubric: ["Finds all connected regions, with diagonal contact excluded", "Excludes any region that touches the map boundary"],
		sourceRefs: []
	},
	{
		id: "bank-sorting-tray-tilts",
		unitId: "state-simulation",
		title: "Sorting tray",
		skill: "Preserve the order of objects within each blocked segment",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "grid-rules", role: "transfer", context: "sorting-tray-tilts" },
		prompt: `A sorting tray contains walls (#), labelled pieces (uppercase letters), and empty squares (dots). A tilt sends every piece as far as possible in one direction. Pieces cannot pass each other, pass through a wall, or leave the tray. Letters may repeat.

Read the height and width (each 1 to 35), then the tray rows. The final line contains 1 to 100 tilts: U towards the top, D towards the bottom, L towards the left and R towards the right. Apply them one at a time in order and print the tray after the last tilt.`,
		examples: [{ input: "2 6\n.C.#A.\n.#B.D.\nR", output: "..C#.A\n.#..BD", explanation: "In the first row C slides right against the wall while A slides to the right edge in the other compartment. The second row has a different wall position, so its pieces move within its own compartments." }],
		tests: [
			{ input: "1 1\n.\nUDLR", output: "." },
			{ input: "1 6\n.C.#C.\nL", output: "C..#C." },
			{ input: "6 1\nA\n.\n#\n.\nB\n.\nD", output: ".\nA\n#\n.\n.\nB" },
			{ input: "4 3\nC..\n.#.\nB.A\n...\nRUD", output: "...\n.#.\n..C\n.BA" },
			{ input: "3 6\n#A..#.\n..B..A\n..C#..\nDRL", output: "#...#.\nB.....\nAC.#A." },
			{ input: "3 3\n...\n###\n...\nUDLR", output: "...\n###\n..." },
		],
		hints: [],
		rubric: ["Moves within wall-bounded segments", "Preserves order and applies tilts in the specified sequence"],
		sourceRefs: []
	},
	{
		id: "bank-roof-views",
		unitId: "state-simulation",
		title: "Roof views",
		skill: "Combine partial views without counting a roof twice",
		difficulty: "Stretch",
		marks: 18,
		adaptive: { skillId: "grid-rules", role: "transfer", context: "roof-views" },
		prompt: `A surveyor can look into each row from either end, and into each column from either end. In any of these views a roof is visible if no earlier roof in that view is at least as high. A roof visible from several directions is still one roof.

Read the height and width of the neighbourhood (each 1 to 40). Each following row gives space-separated roof heights (0 to 100) from left to right. Print the count of distinct visible roofs.`,
		examples: [{ input: "3 3\n5 4 5\n4 1 4\n5 4 5", output: "8", explanation: "All boundary roofs are visible from an edge. The centre roof is shorter than the roof next to it on every side." }],
		tests: [
			{ input: "1 1\n0", output: "1" },
			{ input: "1 6\n1 2 1 2 1 2", output: "6" },
			{ input: "3 3\n5 5 5\n5 5 5\n5 5 5", output: "8" },
			{ input: "3 3\n1 1 1\n1 2 1\n1 1 1", output: "9" },
			{ input: "4 4\n9 1 2 9\n2 1 0 2\n1 3 1 1\n9 1 2 9", output: "13" },
			{ input: "3 5\n9 2 9 1 9\n3 2 1 3 4\n9 2 9 1 9", output: "13" },
		],
		hints: [],
		rubric: ["Treats equal heights as blockers", "Combines visibility across all four directions"],
		sourceRefs: []
	},
];
