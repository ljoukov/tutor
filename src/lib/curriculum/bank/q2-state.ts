import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

const hexSideChanges = `\`\`\`text
Side  Row change  Column change
   0          -1              0
   1          -1             +1
   2           0             +1
   3          +1              0
   4          +1             -1
   5           0             -1
\`\`\``;

export const q2StateBank: PracticeQuestion[] = [
	{
		id: "bank-receipt-strip",
		unitId: "state-simulation",
		title: "Receipt strip",
		skill: "Undo the most recent receipt",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "ordered-state", role: "prerequisite", context: "receipt-strip", repairFor: ["counter-queue"] },
		prompt: `A receipt kiosk starts with an empty pile. Process the commands in order.

- \`+ x\` puts receipt \`x\` on top of the pile.
- \`-\` removes the top receipt if the pile is non-empty.
- \`?\` looks at the top receipt and leaves the pile unchanged.`,
		input: "The first line contains the number of commands `n`. Each of the next `n` lines contains one command in the format above.",
		output: "For each `?`, print the number on the top receipt on its own line. Print `EMPTY` if the pile is empty.",
		constraints: `- \`1 ≤ n ≤ 500\`
- \`1 ≤ x ≤ 999\`. Receipt numbers may repeat.
- There is at least one \`?\` command.`,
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
		prompt: `A museum drawer is initially empty and opens at both ends. Process the commands in order.

- \`AL x\` adds catalogue number \`x\` to the left end.
- \`AR x\` adds \`x\` to the right end.
- \`L\` removes the number at the left end.
- \`R\` removes the number at the right end.

A removal from an empty drawer leaves it empty.`,
		input: "The first line contains the number of commands `n`. Each of the next `n` lines contains one command in the format above.",
		output: "For each `L` or `R`, print the number removed on its own line, or `EMPTY` if the drawer was empty.",
		constraints: `- \`1 ≤ n ≤ 1,000\`
- \`1 ≤ x ≤ 999\`. Catalogue numbers may repeat.
- There is at least one removal.`,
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
		prompt: "A hoist moves crates between stacks `A` and `B`. In one move it lifts the top `k` crates as a single block and places that block on top of the destination stack. The block keeps its order. If the source contains fewer than `k` crates, move everything available. A move with `k = 0` leaves both stacks unchanged.",
		input: `1. The initial stack \`A\` as a string from bottom to top, or \`-\` if it is empty.
2. The initial stack \`B\` in the same format.
3. The number of moves \`n\`.
4. The next \`n\` lines each contain \`AB k\` to move from \`A\` to \`B\`, or \`BA k\` for the reverse.`,
		output: "Print the final stacks `A` and `B` on two lines, in that order. For each stack, print its letters from bottom to top, or `-` if it is empty.",
		constraints: `- Each non-empty initial stack contains 1 to 20 uppercase letters. Letters may repeat.
- \`0 ≤ n ≤ 100\`
- \`0 ≤ k ≤ 40\``,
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
		id: "bank-signal-tree",
		unitId: "state-simulation",
		title: "Build the signal tree",
		skill: "Recover the cables from a leaf code",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "ordered-state", role: "prerequisite", context: "signal-tree", repairFor: ["tree-rotors"] },
		prompt: `A signal network has stations numbered 1 through \`n\`. Cables join pairs of stations in a tree, so any two stations have exactly one route between them. The network is given as a list of station numbers called its leaf code. Reconstruct the cables.

At first all stations are available and every entry in the code is unread. While the code has unread entries:

1. Choose the smallest available station number that does not appear anywhere in the unread code.
2. Connect that station to the one named by the first unread entry.
3. Set the chosen station aside, then mark the first unread entry as read.

When no unread entries remain, connect the two stations still available. Report every cable you added.`,
		input: "The first line contains the number of stations `n`. If `n > 2`, the second line contains the `n − 2` station numbers in the leaf code, separated by spaces. If `n = 2`, there is no second line.",
		output: "Print `n − 1` lines, one per cable. Put the smaller station number first on each line. Order the lines by their first number, then by their second number when the first numbers match.",
		constraints: "- `2 ≤ n ≤ 200`\n- Each number in the code is from 1 to `n`. Numbers may repeat.",
		examples: [
			{ input: "6\n3 1 3 5", output: "1 3\n1 4\n2 3\n3 5\n5 6", explanation: "Choose station 2 and connect it to 3. Next choose 4 and connect it to 1. Station 1 is now absent from the unread code, so connect it to 3. Then connect 3 to 5. Finally connect the two available stations, 5 and 6, and sort the cables for output." },
			{ input: "5\n4 4 4", output: "1 4\n2 4\n3 4\n4 5" },
		],
		tests: [
			{ input: "2", output: "1 2" },
			{ input: "3\n1", output: "1 2\n1 3" },
			{ input: "5\n1 2 3", output: "1 2\n1 4\n2 3\n3 5" },
			{ input: "7\n6 6 2 1 6", output: "1 2\n1 6\n2 5\n3 6\n4 6\n6 7" },
			{ input: "8\n3 7 7 7 5 5", output: "1 3\n2 7\n3 7\n4 7\n5 6\n5 7\n5 8" },
			{ input: "12\n12 11 10 9 8 7 6 5 4 3", output: "1 12\n2 11\n3 4\n3 12\n4 5\n5 6\n6 7\n7 8\n8 9\n9 10\n10 11" },
			{ input: "200\n" + Array(198).fill(200).join(" "), output: Array.from({ length: 199 }, (_, i) => `${i + 1} 200`).join("\n") },
		],
		hints: ["After reading one occurrence of a station number, check whether another occurrence still lies ahead.", "You can record the cables as you go and put them in output order at the end."],
		rubric: ["Chooses the smallest available station absent from the unread code", "Handles repeated labels and joins the final two stations", "Prints each cable once in numeric order"],
		sourceRefs: [{ ...paperReference(2020, 'Q2(a)'), label: 'Inspired by BIO 2020 Q2(a) · Alpha Complex' }]
	},
	{
		id: "bank-return-desk",
		unitId: "state-simulation",
		title: "Return desk",
		skill: "Cancel reservations without changing their order",
		difficulty: "Stretch",
		marks: 12,
		adaptive: { skillId: "ordered-state", role: "application", context: "return-desk" },
		prompt: `A return desk starts with nobody in the queue. Process the commands in order.

- \`WAIT x\` adds ticket \`x\` to the back if it is absent. A ticket already waiting keeps its place.
- \`LEAVE x\` removes ticket \`x\` wherever it is in the queue. If it is absent, the queue stays as it is.
- \`CALL\` serves and removes the ticket at the front, if there is one.`,
		input: "The first line contains the number of commands `n`. Each of the next `n` lines contains one command in the format above.",
		output: "For each `CALL`, print the ticket number served on a new line. Print `EMPTY` if nobody was waiting.",
		constraints: `- \`1 ≤ n ≤ 10,000\`
- \`1 ≤ x ≤ 10,000\`
- There is at least one \`CALL\`.`,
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
		prompt: `A marker points to one peg in a circular row of labelled pegs. The peg immediately clockwise of the last is the first. Process the commands in order.

- \`F k\` moves the marker \`k\` steps clockwise. A negative \`k\` means anticlockwise and zero leaves it in place.
- \`I x\` inserts peg \`x\` immediately clockwise of the marker, leaving the marker on its current peg.
- \`D\` removes the marked peg and moves the marker to its clockwise neighbour. If there is only one peg, leave it marked.`,
		input: `1. The initial peg labels in clockwise order, beginning at the marked peg.
2. The number of commands \`n\`.
3. The next \`n\` lines each contain \`F k\`, \`I x\` or \`D\`.`,
		output: "Print the final peg labels as one string in clockwise order, beginning at the marked peg.",
		constraints: `- The initial ring contains 1 to 26 distinct lowercase English letters.
- \`0 ≤ n ≤ 100\`
- \`−1,000 ≤ k ≤ 1,000\`
- Every inserted label \`x\` is a lowercase English letter absent from the ring at that point.`,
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
		prompt: `A line of text begins empty with the caret at position zero. The caret sits between characters, or at either end of the line.

- \`I x\` inserts letter \`x\` at the caret, then leaves the caret immediately after the new letter.
- \`L\` crosses one character to the left if possible.
- \`R\` crosses one character to the right if possible.
- \`D\` erases the character immediately to the left of the caret if there is one, moving the caret one position left.`,
		input: "The first line contains the number of commands `n`. Each of the next `n` lines contains one command in the format above.",
		output: "On the first line, print the final text, or `-` if it is empty. On the second line, print the number of characters to the left of the caret.",
		constraints: `- \`1 ≤ n ≤ 12,000\`
- Each \`x\` is one lowercase English letter.`,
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
		prompt: `A sound editor starts with an empty recording and no removed takes. Process the commands in order.

- \`N x\` adds take \`x\` to the end of the recording and discards all takes waiting to be restored.
- \`U\` takes the final take out of the recording and keeps it available for restoration. On an empty recording, nothing happens.
- \`R\` puts the most recently removed take still available back at the end. If none are available, nothing happens.
- \`?\` looks at the final take in the recording and leaves it in place.`,
		input: "The first line contains the number of commands `n`. Each of the next `n` lines contains one command in the format above.",
		output: "For each `?`, print the number of the final take on a new line, or `EMPTY` if the recording is empty.",
		constraints: `- \`1 ≤ n ≤ 10,000\`
- \`1 ≤ x ≤ 9,999\`. Takes with the same number may appear more than once.
- There is at least one \`?\` command.`,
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
		prompt: `A ticket gate has a credit balance. Process its commands from left to right.

- \`B\` adds 2 credits.
- \`R\` resets the balance to zero.
- \`S\` tries to open the gate. If the balance is at least 3, open it and deduct 3 credits. Otherwise keep the gate closed and leave the balance unchanged.`,
		input: "The first line contains the initial credit balance. The second line contains the command string, using `B`, `R` and `S` with no spaces.",
		output: "On the first line, print `Y` for each successful `S` and `N` for each unsuccessful `S`, in order and with no spaces. On the second line, print the final credit balance.",
		constraints: `- The initial credit is from 0 to 100.
- The command string has 1 to 100 characters and includes at least one \`S\`.`,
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
		prompt: "A storehouse heater checks each new temperature reading in order. At or below its lower threshold, it is switched on. At or above its higher threshold, it is switched off. A reading strictly between the thresholds leaves the current state unchanged.",
		input: `The first line contains the lower threshold, the higher threshold, and the initial state, separated by spaces. The state is \`Y\` for on or \`N\` for off.

The second line contains the temperature readings in order, separated by spaces.`,
		output: "Print one character per reading, without spaces, giving the state just after that reading. Use `Y` for on and `N` for off.",
		constraints: `- All temperatures and thresholds are integers from −50 to 50.
- The lower threshold is strictly less than the higher one.
- There are 1 to 100 readings.`,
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
		prompt: `Customers buy snacks from slots numbered from \`1\` to \`n\`. Process the customers in their arrival order. A customer considers only slots with at least one unit left whose price is at most their budget.

1. Choose the highest price among those slots.
2. Among slots at that price, choose the one with the most units left.
3. If they still tie, choose the lowest slot number.

A purchase removes one unit from the chosen slot. With no eligible slot, the customer leaves without buying.`,
		input: `1. Two integers \`n\` and \`m\` give the numbers of slots and customers.
2. The next \`n\` lines each give two integers, price and starting stock. The first of these lines describes slot \`1\`.
3. The last line gives \`m\` space-separated budgets in arrival order.`,
		output: "Print `m` space-separated integers on one line, one per customer in arrival order. Give the chosen slot number, or `0` if the customer bought nothing.",
		constraints: `- \`1 ≤ n ≤ 10\`, \`1 ≤ m ≤ 100\`
- Prices are from 1 to 100. Stock counts and budgets are from 0 to 100.`,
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
		prompt: `A workshop has \`b\` benches, all free at time zero. Assign jobs in input order. A job assigned to a particular bench starts at the later of its arrival time and that bench’s next free time.

Choose the bench where the job can start earliest. If several permit the same start time, choose the lowest bench number, even if another bench has been free longer. The job finishes after its stated duration. Another job may start on that bench at exactly the finish time.`,
		input: `The first line contains \`b\` and \`n\`, the numbers of benches and jobs. Bench numbers run from \`1\` to \`b\`.

Each of the next \`n\` lines contains the job’s arrival time and duration. Arrival times are non-decreasing. Jobs that arrive together follow input order.`,
		output: "For each job, in its input order, print the bench number and finish time separated by a space, on a new line.",
		constraints: `- \`1 ≤ b ≤ 12\`, \`1 ≤ n ≤ 300\`
- Arrival times are integers from 0 to 10,000. Durations are integers from 1 to 100.`,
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
		prompt: `Teams start with zero points and zero wins. Process the heats in order. For each heat, compare the two teams’ records before changing either one.

1. The team with fewer points wins.
2. If they have equal points, the team with more previous wins wins.
3. If both records are tied, the lower team number wins.

The winner gains 3 points and one win. The other team gains 1 point.`,
		input: "The first line contains `n` and `m`, the numbers of teams and heats. Each of the next `m` lines contains two distinct team numbers from `1` to `n`.",
		output: "On the first line, print the `m` space-separated winner numbers in heat order. On the second line, print the `n` space-separated final point totals in team-number order.",
		constraints: "`2 ≤ n ≤ 30` and `1 ≤ m ≤ 200`.",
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
		prompt: `A village fills each delivery entirely from one tank. Initially no tank has supplied any water. For each request, consider only tanks holding at least the requested volume.

1. Choose the tank that has supplied the least water so far.
2. If several have supplied the same amount, choose the one with the most water left.
3. If they still tie, choose the lowest tank number.

Deduct the requested volume from that tank and add it to the amount that tank has supplied. Skip the request if no tank can fill it.`,
		input: `1. Two integers \`n\` and \`m\` give the numbers of tanks and requests.
2. \`n\` space-separated starting volumes in tank-number order, from \`1\` to \`n\`.
3. \`m\` space-separated request sizes, in the order to process them.`,
		output: "On the first line, print the selected tank number for every request, separated by spaces. Use `-` for a skipped request. On the second line, print the space-separated remaining volumes in tank-number order.",
		constraints: `- \`1 ≤ n ≤ 30\`, \`1 ≤ m ≤ 1,000\`
- Starting volumes are from 0 to 10,000. Requested volumes are from 1 to 10,000.`,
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
		prompt: `A depot initially holds no parcels. Each log entry records a command at minute \`t\`.

- \`FIND x w\` records parcel \`x\` as available from minute \`t\` through minute \`t + w - 1\`. This replaces any previous record for \`x\`.
- \`DROP x\` removes the record for \`x\` if present.
- \`CLAIM x\` succeeds only if \`x\` is available at minute \`t\`. A successful claim removes the record.

Process the entries in the given order, including entries with equal times.`,
		input: "The first line contains the number of entries `n`. Each of the next `n` lines has one of the forms `t FIND x w`, `t DROP x` or `t CLAIM x`. The times are non-decreasing.",
		output: "For each `CLAIM`, print `YES` if it succeeds or `NO` otherwise, on a new line.",
		constraints: `- \`1 ≤ n ≤ 5,000\`. At least one entry is a \`CLAIM\`.
- \`0 ≤ t ≤ 10,000\`, \`1 ≤ x ≤ 1,000\`, \`1 ≤ w ≤ 1,000\``,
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
		prompt: "A baker coats the exposed sides of pastries arranged in a rectangular tray. Each pastry occupies one square and has four sides. A side is exposed if the square across it is empty or outside the tray. Two pastries that touch only at a corner leave all their sides exposed to one another.",
		input: "The first line contains the tray height `h` and width `w`. Each of the next `h` lines contains `w` characters. `#` marks a pastry and `.` an empty square.",
		output: "Print the total number of exposed sides.",
		constraints: "`1 ≤ h, w ≤ 40`.",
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
		id: "bank-shared-hex-edges",
		unitId: "state-simulation",
		title: "Shared hex edges",
		skill: "Name a hexagon edge from the tile on either side",
		difficulty: "Core",
		marks: 4,
		adaptive: { skillId: "grid-rules", role: "prerequisite", context: "shared-hexagon-edges", repairFor: ["bank-hex-gate-latches"] },
		prompt: `A board of hexagonal tiles has \`H\` rows and \`W\` columns. Rows increase downwards and columns to the right, starting with tile \`(0, 0)\` at the top left. Each tile has sides 0 through 5. This table gives the change in row and column when you cross each side.

${hexSideChanges}

An edge between two tiles has two names. For example, side 2 of a tile is side 5 of its neighbour to the right. The other pairs of opposite sides are 0 with 3, and 1 with 4. If crossing a side would leave the board, that edge belongs only to the original tile.

For each named edge, find its other name or report that it is on the border.`,
		input: "- The first line contains `H W`, the board height and width.\n- The second line contains `n`, the number of edges to look up.\n- Each of the next `n` lines contains `r c s`, the row, column and side of one edge. An edge can appear more than once, including under both names.",
		output: "Print one line per lookup in input order. If the edge is shared, print the neighbouring tile’s row, column and side, separated by spaces. Otherwise print `BORDER`.",
		constraints: "- `1 ≤ H, W ≤ 12`\n- `1 ≤ n ≤ 1,000`\n- `0 ≤ r < H`, `0 ≤ c < W`, and `0 ≤ s ≤ 5`",
		examples: [
			{ input: "2 3\n4\n0 0 2\n0 1 5\n1 0 1\n0 2 1", output: "0 1 5\n0 0 2\n0 1 4\nBORDER", explanation: "The first two lookups name the same edge from opposite sides. From tile (1, 0), crossing side 1 leads to tile (0, 1) at side 4. From (0, 2), the same side leads outside the board, so the final edge is on the border." },
			{ input: "1 1\n2\n0 0 0\n0 0 3", output: "BORDER\nBORDER" },
		],
		tests: [
			{ input: "1 1\n1\n0 0 4", output: "BORDER" },
			{ input: "1 3\n4\n0 0 0\n0 0 2\n0 2 2\n0 2 5", output: "BORDER\n0 1 5\nBORDER\n0 1 2" },
			{ input: "3 1\n5\n0 0 3\n1 0 0\n1 0 1\n2 0 4\n2 0 0", output: "1 0 0\n0 0 3\nBORDER\nBORDER\n1 0 3" },
			{ input: "2 2\n5\n0 1 4\n1 0 1\n0 0 4\n1 1 1\n1 1 5", output: "1 0 1\n0 1 4\nBORDER\nBORDER\n1 0 2" },
			{ input: "3 3\n6\n1 1 0\n1 1 1\n1 1 2\n1 1 3\n1 1 4\n1 1 5", output: "0 1 3\n0 2 4\n1 2 5\n2 1 0\n2 0 1\n1 0 2" },
			{ input: "12 12\n7\n11 11 0\n11 11 1\n0 11 4\n1 10 1\n11 0 3\n11 0 2\n11 11 0", output: "10 11 3\nBORDER\n1 10 1\n0 11 4\nBORDER\n11 1 5\n10 11 3" },
		],
		hints: ["Apply the row and column changes for the specified side, then check whether both new coordinates are on the board.", "The side number of the other name is the side that would take you back to the original tile."],
		rubric: ["Handles all six neighbour directions and opposite side pairs", "Reports border edges and answers repeated lookups in order"],
		sourceRefs: [{ ...paperReference(2022, 'Q2(a)'), label: 'Inspired by BIO 2022 Q2(a) · Game of Drones' }]
	},
	{
		id: "bank-hex-gate-latches",
		unitId: "state-simulation",
		title: "Hex gate latches",
		skill: "Update and read a gate by either of its names",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "grid-rules", role: "prerequisite", context: "hex-gate-latches", repairFor: ["hex-edge-rounds"] },
		prompt: `A garden contains \`H\` rows and \`W\` columns of hexagonal plots. Rows increase downwards and columns to the right, starting with plot \`(0, 0)\` at the top left. Each plot has six sides. This table gives the change in row and column when you cross a side.

${hexSideChanges}

There is one gate on each physical edge, including at the garden border. Two plots meeting at an edge have the same gate on opposite sides: 0 and 3, 1 and 4, or 2 and 5. For example, side 2 of \`(0, 0)\` and side 5 of \`(0, 1)\` are the same gate if both plots exist. A border gate can only be named from its one plot.

Every gate starts closed. Process the commands in order.

- \`T r c s\` toggles the gate on side \`s\` of plot \`(r, c)\`. An open gate closes and a closed gate opens.
- \`? r c s\` checks whether the gate on that side is open, without changing it.`,
		input: "- The first line contains `H W`, the garden height and width.\n- The second line contains `n`, the number of commands.\n- Each of the next `n` lines contains one command in the format above.",
		output: "Print `OPEN` or `CLOSED` on its own line for each `?` command. On the final line, print the total number of gates that are open. Count each physical gate once, including open border gates.",
		constraints: "- `1 ≤ H, W ≤ 12`\n- `0 ≤ n ≤ 1,000`\n- `0 ≤ r < H`, `0 ≤ c < W`, and `0 ≤ s ≤ 5`",
		examples: [
			{ input: "2 2\n9\n? 1 0 1\nT 0 1 4\n? 1 0 1\nT 1 0 1\n? 0 1 4\nT 0 0 1\n? 0 0 1\nT 0 0 2\n? 0 1 5", output: "CLOSED\nOPEN\nCLOSED\nOPEN\nOPEN\n2", explanation: "Side 4 of (0, 1) and side 1 of (1, 0) name the same gate. It opens after the first toggle and closes after the second. The border gate at (0, 0, 1) and the shared gate at (0, 0, 2), also named (0, 1, 5), remain open." },
			{ input: "1 1\n4\nT 0 0 0\nT 0 0 3\n? 0 0 0\n? 0 0 2", output: "OPEN\nCLOSED\n2" },
		],
		tests: [
			{ input: "1 1\n0", output: "0" },
			{ input: "1 1\n7\nT 0 0 0\n? 0 0 3\n? 0 0 0\nT 0 0 3\nT 0 0 0\n? 0 0 0\n? 0 0 3", output: "CLOSED\nOPEN\nCLOSED\nOPEN\n1" },
			{ input: "1 3\n8\nT 0 2 5\n? 0 1 2\nT 0 1 4\n? 0 0 1\n? 0 1 4\nT 0 1 2\n? 0 2 5\n? 0 0 2", output: "OPEN\nCLOSED\nOPEN\nCLOSED\nCLOSED\n1" },
			{ input: "3 1\n7\nT 0 0 3\n? 1 0 0\nT 2 0 0\n? 1 0 3\nT 1 0 0\n? 0 0 3\n? 1 0 1", output: "OPEN\nOPEN\nCLOSED\nCLOSED\n1" },
			{ input: "3 3\n15\nT 1 1 0\nT 1 1 1\nT 1 1 2\n? 0 1 3\n? 0 2 4\n? 1 2 5\n? 0 0 3\nT 0 1 3\nT 0 2 4\n? 1 1 0\n? 1 1 1\n? 1 1 2\nT 1 1 2\nT 1 1 2\n? 1 2 5", output: "OPEN\nOPEN\nOPEN\nCLOSED\nCLOSED\nCLOSED\nOPEN\nOPEN\n1" },
			{ input: "2 2\n5\nT 0 1 4\nT 1 0 1\nT 0 0 4\nT 1 1 1\nT 1 1 0", output: "3" },
			{ input: "12 12\n8\nT 11 11 0\n? 10 11 3\nT 11 11 1\n? 11 10 2\n? 11 11 1\nT 0 11 4\n? 1 10 1\nT 10 11 3", output: "OPEN\nCLOSED\nOPEN\nOPEN\n2" },
			{ input: "12 12\n1000\n" + "T 6 6 1\nT 5 7 4\n".repeat(499) + "T 6 6 1\n? 5 7 4", output: "OPEN\n1" },
		],
		hints: ["If a gate has two names, choose one as its permanent name. For a border gate there is only one choice.", "When a gate toggles, add it to the collection of open gates or remove it, as appropriate."],
		rubric: ["Reads and updates the same gate through both names", "Tracks repeated toggles in command order", "Counts each open interior or border gate once"],
		sourceRefs: [{ ...paperReference(2022, 'Q2(a)'), label: 'Inspired by BIO 2022 Q2(a) · Game of Drones' }]
	},
	{
		id: "bank-aisle-lamps",
		unitId: "state-simulation",
		title: "Aisle lamps",
		skill: "Trace straight lines without counting overlap twice",
		difficulty: "Core",
		marks: 6,
		adaptive: { skillId: "grid-rules", role: "check", context: "aisle-lamps" },
		prompt: "Each lamp on a floor map sends light along its row and column, in both directions. A ray passes through empty squares and other lamps. It ends at the first wall in its direction, or at the edge of the map. Count the empty floor squares reached by at least one ray.",
		input: "The first line contains the map height `h` and width `w`. Each of the next `h` lines contains `w` characters. `L` marks a lamp, `#` a wall, and `.` an empty floor square.",
		output: "Print the number of distinct empty floor squares reached by light.",
		constraints: "`1 ≤ h, w ≤ 40`.",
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
		prompt: `A beam moves one cell at a time on a rectangular board. It first visits the given starting cell, travelling in the given direction. At each visited cell, apply its rule before moving to the next cell.

- \`.\` keeps the direction unchanged.
- \`#\` stops the beam immediately.
- \`/\` swaps north with east and south with west.
- \`\\\` swaps north with west and south with east.`,
		input: `1. Two integers \`h\` and \`w\` give the board’s height and width.
2. The next \`h\` lines each contain \`w\` tile characters, using the four symbols above.
3. The final line gives the starting row, column and direction, separated by spaces. Rows count down from the top and columns count from the left, starting at 1. Directions are \`N\`, \`E\`, \`S\` or \`W\`.`,
		output: `Print exactly one line.

- \`STOP r c\` if cell \`(r, c)\` is the wall that stops the beam.
- \`EXIT r c d\` if the beam leaves the board. Give the last cell inside the board and the direction \`d\` in which the beam leaves it.
- \`LOOP\` if the beam continues forever.`,
		constraints: "`1 ≤ h, w ≤ 30`. The starting cell is inside the board.",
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
		prompt: `Drop clay beads into a rectangular tray, one at a time. Each bead enters the top row at the specified column. If the entry cell is occupied, discard that bead.

After entry, try the following moves in order and take the first available one.

1. One row down, in the same column.
2. One row down and one column left.
3. One row down and one column right.

A move is available if its destination is empty and inside the tray. Repeat until no move is available, then leave that bead where it is. Shelves and settled beads both block movement.`,
		input: `The first line contains the height \`h\` and width \`w\`. Each of the next \`h\` lines contains \`w\` characters, using \`#\` for a fixed shelf and \`.\` for an empty cell.

The final line gives the space-separated entry columns in drop order. Column 1 is at the left edge.`,
		output: "Print the `h` final tray rows using `o` for a settled bead and preserving `#` and `.`. On the next line, print the number of discarded beads.",
		constraints: "`1 ≤ h, w ≤ 20`. There are 1 to 300 beads, and all entry columns are from `1` to `w`.",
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
		prompt: "Rain flows between bare squares that share a side. A connected group of bare squares forms a pond if none of its squares touches the outer edge of the map. Contact at a corner alone does not connect two squares.",
		input: "The first line contains the map height `h` and width `w`. Each of the next `h` lines contains `w` characters. `.` marks a bare square and `#` marks a covered square.",
		output: "Print two space-separated integers on one line. Give the number of ponds, then the number of squares in the largest pond. If there are no ponds, print `0 0`.",
		constraints: "`1 ≤ h, w ≤ 50`.",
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
		prompt: "A tray contains labelled pieces and fixed walls. On each tilt, all pieces slide as far as possible in the tilt direction. A piece stays inside the tray and cannot pass another piece or a wall. Pieces within the same wall-bounded section keep their relative order. Apply each tilt to the arrangement left by the preceding one.",
		input: `1. Two integers \`h\` and \`w\` give the tray’s height and width.
2. The next \`h\` lines each contain \`w\` characters. \`#\` is a wall, \`.\` is empty, and each uppercase letter is a piece. Labels may repeat.
3. The final line is a string of tilts with no spaces. \`U\` is towards the top, \`D\` the bottom, \`L\` the left, and \`R\` the right.`,
		output: "Print the `h` rows of the final tray, using the same characters as in the input.",
		constraints: "`1 ≤ h, w ≤ 35`. There are 1 to 100 tilts.",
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
		prompt: "A surveyor looks along each row from the left and right, and along each column from the top and bottom. From a given edge, a roof is visible if it is strictly taller than every roof before it in that view. The first roof in a view is always visible. Count each roof once if it is visible in any view.",
		input: "The first line contains the neighbourhood height `h` and width `w`. Each of the next `h` lines contains `w` space-separated integer heights, ordered from left to right.",
		output: "Print the number of distinct roofs that are visible from at least one edge.",
		constraints: "`1 ≤ h, w ≤ 40`. Heights range from 0 to 100.",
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
