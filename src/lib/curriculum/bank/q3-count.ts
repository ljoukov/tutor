import type { PracticeQuestion } from '../types.js';

export const q3CountBank: PracticeQuestion[] = [
	{
		id: "workshop-rail",
		unitId: "dynamic-programming",
		title: "Workshop rail",
		prompt: "A workshop fills a rail of length `N` with sections of length `1` or `3`. There are unlimited sections of both lengths. The sections must fill the rail exactly.\n\nCount the possible fillings. Their lists of lengths are read left to right, so `1 3` and `3 1` are different. An empty rail has one filling.",
		input: "One line containing the rail length `N`.",
		output: "Print the number of fillings modulo `1,000,000,007`.",
		constraints: "$0 \\le N \\le 2{,}000$.",
		marks: 3,
		skill: "Count arrangements from the last section",
		difficulty: "Core",
		adaptive: { skillId: "count", role: "prerequisite", context: "workshop-sections" },
		hints: ["What can the last section be?", "How many fillings remain possible after you remove that section?"],
		rubric: ["Count the empty filling once.", "Count different orders separately.", "Reduce large counts modulo the given number."],
		sourceRefs: [],
		examples: [
			{ input: "4", output: "3", explanation: "The three fillings, from left to right, are `1 1 1 1`, `1 3` and `3 1`." }
		],
		tests: [
			{ input: "0", output: "1" },
			{ input: "2", output: "1" },
			{ input: "3", output: "2" },
			{ input: "6", output: "6" },
			{ input: "12", output: "60" },
			{ input: "50", output: "122106097" },
			{ input: "2000", output: "890052222" }
		]
	},
	{
		id: "roll-call-cards",
		unitId: "dynamic-programming",
		title: "Roll-call cards",
		prompt: "A row of attendance cards uses `P` for present, `A` for absent and `?` for undecided. Replace each `?` with either `P` or `A`. Leave existing `P` and `A` cards unchanged.\n\nA completed row is valid if it contains exactly `K` cards marked `P` and has no run of three or more `A` cards. Count the valid rows. Two rows are distinct if they differ in any position.",
		input: "- The first line contains the row length `N` and the required number of presences `K`, separated by a space.\n- The second line contains `N` characters from `P`, `A` and `?`, with no spaces.",
		output: "Print the number of valid rows modulo `1,000,000,007`.",
		constraints: "$1 \\le N \\le 300$ and $0 \\le K \\le N$.",
		marks: 4,
		skill: "Remember an exact count and a short suffix",
		difficulty: "Core",
		adaptive: { skillId: "count", role: "check", context: "attendance-records" },
		hints: ["What controls whether you can add another A?", "How many presences have already been used?"],
		rubric: ["Respect fixed cards.", "Distinguish one absence from a run of two.", "Count exactly K presences."],
		sourceRefs: [],
		examples: [
			{ input: "4 1\n?A??", output: "1", explanation: "AAPA is the only valid row. Putting P first or last leaves three consecutive A cards." }
		],
		tests: [
			{ input: "1 0\n?", output: "1" },
			{ input: "3 0\n???", output: "0" },
			{ input: "6 2\nPAA?AP", output: "0" },
			{ input: "7 3\n???????", output: "19" },
			{ input: "8 4\nA?P?A?P?", output: "5" },
			{ input: "120 71\n????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????", output: "927473495" },
			{ input: "300 150\n????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????????", output: "655373859" }
		]
	},
	{
		id: "one-blue-plaque",
		unitId: "dynamic-programming",
		title: "One blue plaque",
		prompt: "A garden is a rectangular grid. Its cells are marked as follows.\n\n- `#` is blocked.\n- `B` is open and has a blue plaque.\n- `.` is open and has no plaque.\n\nStart in the top-left cell and finish in the bottom-right cell. Both are open. Each step moves one cell right or one cell down into an open cell. A route visits its starting cell and every cell it enters. Count the routes that visit exactly one cell marked `B`.",
		input: "- The first line contains the height `H` and width `W`, separated by a space.\n- Each of the next `H` lines is a row of `W` characters, with no spaces. Rows run from top to bottom.",
		output: "Print the number of qualifying routes modulo `1,000,000,007`.",
		constraints: "$1 \\le H, W \\le 40$.",
		marks: 4,
		skill: "Track whether a route has visited a marker",
		difficulty: "Core",
		adaptive: { skillId: "count", role: "check", context: "garden-plaques" },
		hints: ["Can routes with and without a blue visit be counted together?", "What happens to each count when you enter a B cell?"],
		rubric: ["Count the start and finish as visited.", "Carry counts through open cells only.", "Reject routes with zero or two plaques."],
		sourceRefs: [],
		examples: [
			{ input: "3 3\n.B.\nB..\n..B", output: "0", explanation: "The finish has a plaque. Every route must first cross one of the other two plaques, so no route qualifies." }
		],
		tests: [
			{ input: "1 1\nB", output: "1" },
			{ input: "1 1\n.", output: "0" },
			{ input: "2 3\nB..\n..B", output: "0" },
			{ input: "3 3\n.B.\n.##\n..B", output: "1" },
			{ input: "3 3\n.#.\nB.B\n...", output: "2" },
			{ input: "6 7\n..B....\nB.#....\n..B....\n..#....\nB......\n.......", output: "94" },
			{ input: "40 40\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n..................B.....................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................\n........................................", output: "978197310" }
		]
	},
	{
		id: "branch-sensors",
		unitId: "dynamic-programming",
		title: "Branch sensors",
		prompt: "A building has `N` rooms numbered from `1` to `N` and `N − 1` two-way corridors. Every room can reach every other room. A corridor is covered when at least one of its two rooms has a sensor.\n\nA room’s status determines whether it can have a sensor.\n\n- `R` requires a sensor.\n- `X` forbids a sensor.\n- `U` allows a sensor but does not require it.\n\nCount the sets of sensor rooms that respect every status and cover every corridor.",
		input: "- The first line contains the number of rooms `N`.\n- The second line contains the `N` status letters in room-number order, with no spaces.\n- Each of the next `N − 1` lines contains the two room numbers at the ends of one corridor, separated by a space.",
		output: "Print the number of valid sets modulo `1,000,000,007`.",
		constraints: "$1 \\le N \\le 5{,}000$.",
		marks: 6,
		skill: "Combine counts from the branches of a tree",
		difficulty: "Stretch",
		adaptive: { skillId: "count", role: "application", context: "building-sensors" },
		hints: [
			"Two rooms can both be U. Which value tells you whose neighbours to look up?",
			"If you enter room 2 from room 1, which neighbour of room 2 would take you straight back?",
			"Consider a leaf marked U. Which choices does it have when its neighbour has a sensor, and which when it doesn’t?",
			"In the sample, what must you decide about room 2 before you can choose independently for rooms 1 and 3?"
		],
		rubric: ["Enforce fixed room statuses.", "Handle isolated rooms and impossible branches.", "Combine independent branch choices multiplicatively."],
		sourceRefs: [],
		examples: [
			{ input: "3\nUUU\n1 2\n2 3", output: "5", explanation: "A sensor in room 2 covers both corridors. Each end room can then independently have a sensor or go without, giving four choices. Without a sensor in room 2, both end rooms must have one, giving the fifth choice." }
		],
		tests: [
			{ input: "1\nU", output: "2" },
			{ input: "2\nXU\n1 2", output: "1" },
			{ input: "2\nXX\n1 2", output: "0" },
			{ input: "5\nXURUX\n2 5\n4 2\n3 4\n1 4", output: "1" },
			{ input: "7\nUUUUUUU\n1 2\n1 3\n1 4\n1 5\n1 6\n1 7", output: "65" },
			{ input: "9\nURUUUXXUU\n1 5\n5 9\n5 4\n3 7\n1 3\n2 8\n6 4\n3 8", output: "10" },
			{ input: ['1500', 'U'.repeat(1500), ...Array.from({ length: 1499 }, (_, i) => (i + 1) + ' ' + (i + 2))].join('\n'), output: "934134824" }
		]
	},
	{
		id: "shipping-dividers",
		unitId: "dynamic-programming",
		title: "Shipping dividers",
		prompt: "Parcels arrive in a fixed order. Insert `K − 1` dividers in gaps between parcels to make exactly `K` nonempty groups. Every group contains consecutive parcels and must have a total weight from `L` to `R` inclusive.\n\nCount the valid choices of divider positions.",
		input: "- The first line contains `N K L R`, separated by spaces. `N` is the number of parcels.\n- The second line contains the `N` parcel weights, in order and separated by spaces.",
		output: "Print the number of valid placements modulo `1,000,000,007`.",
		constraints: "- $1 \\le N \\le 800$ and $1 \\le K \\le \\min(N,30)$.\n- $1 \\le L \\le R \\le 100$.\n- Each parcel has an integer weight from `1` to `100`.",
		marks: 6,
		skill: "Count ways to split a prefix into a fixed number of groups",
		difficulty: "Stretch",
		adaptive: { skillId: "count", role: "application", context: "shipping-groups" },
		hints: ["Which part of a placement stays unchanged when you choose the final group?", "Can two runs with the same prefix length and number of groups share a count?"],
		rubric: ["Use exactly K nonempty groups.", "Check both weight bounds inclusively.", "Count divider placements without listing them."],
		sourceRefs: [],
		examples: [
			{ input: "4 2 2 4\n1 2 1 2", output: "2", explanation: "A divider can follow parcel 2 or parcel 3. The first parcel alone is too light." }
		],
		tests: [
			{ input: "1 1 5 5\n5", output: "1" },
			{ input: "1 1 1 4\n5", output: "0" },
			{ input: "3 3 1 1\n1 1 1", output: "1" },
			{ input: "5 2 3 7\n3 1 3 1 3", output: "2" },
			{ input: "6 3 2 4\n1 2 1 2 1 2", output: "4" },
			{ input: "120 25 3 9\n1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1", output: "266005635" },
			{ input: "600 30 1 100\n1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1", output: "80396451" }
		]
	},
	{
		id: "museum-recording",
		unitId: "dynamic-programming",
		title: "Museum recording",
		prompt: "A museum records audio clips, each identified by a distinct uppercase code. The transcript of a playback is the codes of the clips played, joined together without separators. A clip can be played more than once.\n\nCount the ordered lists of clips that could produce the given transcript.",
		input: "- The first line contains the transcript.\n- The second line contains the number of available clip codes `C`.\n- Each of the next `C` lines contains one distinct clip code.",
		output: "Print the number of possible clip lists modulo `1,000,000,007`.",
		constraints: "- $1 \\le C \\le 100$.\n- The transcript has 1 to 2,000 uppercase English letters. Each clip code has 1 to 20 uppercase English letters.",
		marks: 8,
		skill: "Reuse counts for recurring positions",
		difficulty: "Stretch",
		adaptive: { skillId: "count", role: "transfer", context: "museum-audio-codes" },
		hints: ["If two choices leave the same unread transcript, what do their remaining choices have in common?", "What should happen when the transcript ends exactly at a clip boundary?"],
		rubric: ["Use only complete listed codes.", "Allow the same clip to occur more than once.", "Return zero when no clip list fits the whole transcript."],
		sourceRefs: [],
		examples: [
			{ input: "ABAB\n3\nA\nB\nAB", output: "4", explanation: "Each AB can be heard as one clip or as A then B, so there are four explanations." }
		],
		tests: [
			{ input: "A\n1\nB", output: "0" },
			{ input: "AAAA\n3\nA\nAA\nAAA", output: "7" },
			{ input: "CAAB\n4\nC\nA\nAA\nAB", output: "1" },
			{ input: "ABABAB\n4\nABC\nBA\nABA\nB", output: "1" },
			{ input: "ABAC\n3\nA\nAB\nAC", output: "1" },
			{ input: "ABCAABCA\n7\nA\nB\nC\nAB\nBC\nCA\nABC", output: "36" },
			{ input: "A".repeat(600)+"\n2\nA\nAA", output: "977440563" }
		]
	},
	{
		id: "rehearsal-requests",
		unitId: "dynamic-programming",
		title: "Rehearsal requests",
		prompt: "A theatre has one stage and `N` rehearsal requests. A request gives a start time, an end time and a score. Accepted requests must fit without overlapping. A rehearsal that ends at a time `t` and a different one that starts at `t` can both be accepted.\n\nThe score of a schedule is the sum of the accepted request scores. Find the highest score and count the sets of requests achieving it. Requests on different input lines are distinct, even if their times and scores match. Each set counts once.",
		input: "- The first line contains the number of requests `N`.\n- Each of the next `N` lines contains `S E V`, separated by spaces. `S` is the start time, `E` is the end time and `V` is the score.",
		output: "Print two integers separated by a space: the exact highest score, then the number of sets attaining it modulo `1,000,000,007`.",
		constraints: "$1 \\le N \\le 10{,}000$, $0 \\le S < E \\le 10^9$ and $1 \\le V \\le 10^6$.",
		marks: 8,
		skill: "Keep the best score and its multiplicity",
		difficulty: "Stretch",
		adaptive: { skillId: "count", role: "transfer", context: "theatre-intervals" },
		hints: ["For a request you accept, which other requests could have finished before it starts?", "When two disjoint choices yield the same score, how do you count both families?"],
		rubric: ["Allow one rehearsal to start exactly when another ends.", "Count distinct request indices even when their lines match.", "Add counts only when their scores tie."],
		sourceRefs: [],
		examples: [
			{ input: "3\n0 3 6\n0 1 2\n1 3 4", output: "6 2", explanation: "Either accept the first request alone or accept the last two together. Both score six." }
		],
		tests: [
			{ input: "1\n4 7 1", output: "1 1" },
			{ input: "4\n0 3 4\n0 3 4\n3 9 6\n3 9 6", output: "10 4" },
			{ input: "5\n0 5 7\n1 2 3\n2 4 3\n4 6 3\n5 6 2", output: "9 2" },
			{ input: "5\n5 9 11\n0 3 6\n3 5 5\n0 9 22\n0 9 21", output: "22 2" },
			{ input: "3\n5 1000000000 1000000\n0 5 1000000\n0 7 1000000", output: "2000000 1" },
			{ input: "70\n0 1 1\n0 1 1\n1 2 1\n1 2 1\n2 3 1\n2 3 1\n3 4 1\n3 4 1\n4 5 1\n4 5 1\n5 6 1\n5 6 1\n6 7 1\n6 7 1\n7 8 1\n7 8 1\n8 9 1\n8 9 1\n9 10 1\n9 10 1\n10 11 1\n10 11 1\n11 12 1\n11 12 1\n12 13 1\n12 13 1\n13 14 1\n13 14 1\n14 15 1\n14 15 1\n15 16 1\n15 16 1\n16 17 1\n16 17 1\n17 18 1\n17 18 1\n18 19 1\n18 19 1\n19 20 1\n19 20 1\n20 21 1\n20 21 1\n21 22 1\n21 22 1\n22 23 1\n22 23 1\n23 24 1\n23 24 1\n24 25 1\n24 25 1\n25 26 1\n25 26 1\n26 27 1\n26 27 1\n27 28 1\n27 28 1\n28 29 1\n28 29 1\n29 30 1\n29 30 1\n30 31 1\n30 31 1\n31 32 1\n31 32 1\n32 33 1\n32 33 1\n33 34 1\n33 34 1\n34 35 1\n34 35 1", output: "35 359738130" }
		]
	}
];
