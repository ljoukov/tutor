import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

const meshAndCascadeExercises: PracticeQuestion[] = [
	{
		"id": "relief-cascade",
		"unitId": "state-simulation",
		"title": "Relief cascade",
		"prompt": "An empty depot has `H` rows and `W` columns of bins. Add each batch of parcels to its specified bin.\n\nA bin holding at least four parcels can dispatch four at once, one in each of the four directions (up, down, left and right). A parcel sent past the edge of the depot is lost. After each batch, keep dispatching from eligible bins until every bin holds at most three parcels. Any order of eligible dispatches gives the same result. Then process the next batch.\n\nFind the number of parcels lost and the final contents of the depot.",
		"input": "- The first line contains `H W Q`, the height, width and number of batches.\n- Each of the next `Q` lines contains `r c k`. Add `k` parcels to row `r`, column `c`. Row and column numbers start at 1 from the top-left bin.",
		"output": "Print the number of parcels lost on the first line. Then print `H` lines of `W` space-separated bin counts in grid order.",
		"constraints": "- $1 \\le H,W \\le 20$ and $0 \\le Q \\le 25$.\n- Each batch contains 1 to 100 parcels.",
		"marks": 7,
		"skill": "Stabilise a batch update with a queue and count boundary losses",
		"difficulty": "Core",
		"hints": [
			"After dispatching, only the changed bins could have become overloaded.",
			"A bin with ten parcels can dispatch twice before its neighbours are processed.",
			"Check conservation by adding the final inventory to all lost parcels."
		],
		"rubric": [
			"Process every batch",
			"Count one loss per delivery outside the grid",
			"Repeat dispatches until no overloaded bin remains",
			"Print the final bins in row order"
		],
		"examples": [
			{
				"input": "1 2 1\n1 1 4",
				"output": "3\n0 1",
				"explanation": "One delivery stays in the depot and three leave it."
			},
			{
				"input": "3 3 1\n2 2 20",
				"output": "4\n2 2 2\n2 0 2\n2 2 2",
				"explanation": "The centre dispatches repeatedly, then its four neighbours dispatch and send parcels back."
			}
		],
		"tests": [
			{
				"input": "1 1 1\n1 1 11",
				"output": "8\n3"
			},
			{
				"input": "2 3 0",
				"output": "0\n0 0 0\n0 0 0"
			},
			{
				"input": "3 4 4\n2 2 2\n2 2 2\n2 3 3\n2 2 3",
				"output": "0\n0 2 1 0\n2 0 1 1\n0 2 1 0"
			},
			{
				"input": "2 4 4\n1 2 71\n2 3 37\n1 4 17\n2 1 9",
				"output": "118\n3 1 1 3\n3 3 2 0"
			}
		],
		"sourceRefs": [paperReference(2016, 'Q2(a)')]
	},
	{
		"id": "fence-relay",
		"unitId": "state-simulation",
		"title": "Fence relay",
		"prompt": "Two players take turns drawing edges between adjacent dots on a rectangular board. Player 1 starts with an empty board. Process the edges in the order supplied.\n\n- A new edge that completes one or two unit squares scores one point per square for the current player, who keeps the turn.\n- A new edge that completes no square passes the turn to the other player.\n- Drawing an existing edge has no effect on either the score or the turn. Its two endpoints can appear in either order.",
		"input": "- The first line contains `H W M`, the number of rows and columns of squares and the number of edge events. The dots have rows 0 through `H` and columns 0 through `W`.\n- Each of the next `M` lines contains `r1 c1 r2 c2`, the coordinates of the edge’s two endpoints. The dots are one row or one column apart.",
		"output": "On one line, print player 1’s score, player 2’s score and the number of the player whose turn it is, separated by spaces. Include the next player number even when every edge has already been drawn.",
		"constraints": "$1 \\le H,W \\le 20$ and $0 \\le M \\le 5000$.",
		"marks": 7,
		"skill": "Normalise undirected edges and score all adjacent boxes before switching players",
		"difficulty": "Core",
		"hints": [
			"Store the two endpoints of an edge in a consistent order.",
			"Only squares bordering the new edge could have become complete.",
			"Decide whether to pass the turn only after counting every completed square."
		],
		"rubric": [
			"Treat swapped endpoints as the same edge",
			"Ignore duplicate edges without advancing the turn",
			"Award both boxes if a shared edge completes two",
			"Carry the current player forward correctly"
		],
		"examples": [
			{
				"input": "1 1 2\n0 0 0 1\n0 1 0 0",
				"output": "0 0 2",
				"explanation": "The second event repeats the first edge, so it stays player 2’s turn."
			},
			{
				"input": "1 2 7\n0 0 0 1\n0 1 0 2\n0 2 1 2\n1 2 1 1\n1 1 1 0\n1 0 0 0\n0 1 1 1",
				"output": "2 0 1",
				"explanation": "The final divider closes both boxes together and player 1 scores both."
			}
		],
		"tests": [
			{
				"input": "1 1 0",
				"output": "0 0 1"
			},
			{
				"input": "1 1 4\n0 0 0 1\n0 0 1 0\n1 0 1 1\n0 1 1 1",
				"output": "0 1 2"
			},
			{
				"input": "1 2 8\n0 0 0 1\n0 0 1 0\n1 0 1 1\n0 1 1 1\n1 1 1 0\n0 1 0 2\n0 2 1 2\n1 1 1 2",
				"output": "0 2 2"
			},
			{
				"input": "2 1 8\n0 0 0 1\n0 0 1 0\n1 0 2 0\n2 0 2 1\n2 1 1 1\n1 1 0 1\n1 1 1 0\n1 0 1 1",
				"output": "2 0 1"
			},
			{
				"input": "2 2 10\n0 0 0 1\n0 0 1 0\n1 0 1 1\n0 1 1 1\n1 0 2 0\n2 0 2 1\n1 1 2 1\n1 1 1 2\n2 1 2 2\n1 2 2 2",
				"output": "0 3 2"
			}
		],
		"sourceRefs": [paperReference(2017, 'Q2(a)')]
	},
	{
		"id": "triangular-tile-boundary",
		"unitId": "state-simulation",
		"title": "Triangular tile boundary",
		"prompt": "An infinite floor is tiled with unit triangles. The coordinate axes meet at $60^\\circ$. Each integer coordinate $(x,y)$ identifies a pair of triangles.\n\n- `U` has corners $(x,y)$, $(x+1,y)$ and $(x,y+1)$.\n- `D` has corners $(x+1,y)$, $(x,y+1)$ and $(x+1,y+1)$.\n\nSome tiles are filled. An empty tile is outside if it can reach arbitrarily distant tiles by moving through empty tiles across full shared edges. Crossing at a corner is disallowed. Find the outside boundary length of the filled tiles and the number of enclosed empty tiles.",
		"input": "- The first line contains `N`, the number of filled tiles.\n- Each of the next `N` lines contains `x y U` or `x y D` and identifies a different filled tile.",
		"output": "Print two space-separated integers on one line. The first is the total number of sides of filled tiles that share an edge with outside air. The second is the number of enclosed empty tiles.",
		"constraints": "$1 \\le N \\le 300$ and $-30 \\le x,y \\le 30$.",
		"marks": 8,
		"skill": "Represent oriented triangles, distinguish outside and enclosed regions, and count boundary sides",
		"difficulty": "Stretch",
		"hints": [
			"Derive all three neighbours of each tile orientation.",
			"Put an empty frame around every filled tile, then find all unfilled tiles connected to the frame.",
			"Count an exposed side as exterior only when its unfilled neighbour was reached from the frame."
		],
		"rubric": [
			"Find all three neighbours for either orientation",
			"Use a padded region to model unbounded outside air",
			"Count enclosed tiles without including the outside frame",
			"Exclude sides bordering holes from the outside perimeter"
		],
		"examples": [
			{
				"input": "1\n0 0 U",
				"output": "3 0",
				"explanation": "All three sides of the single tile touch outside air."
			},
			{
				"input": "3\n0 0 D\n-1 0 D\n0 -1 D",
				"output": "6 1",
				"explanation": "The three filled downward triangles enclose the upward triangle at (0,0)."
			}
		],
		"tests": [
			{
				"input": "2\n-2 -3 D\n-1 -3 U",
				"output": "4 0"
			},
			{
				"input": "4\n0 0 U\n0 0 D\n1 0 U\n0 1 U",
				"output": "6 0"
			},
			{
				"input": "12\n0 0 D\n-1 0 D\n0 -1 D\n-1 1 D\n0 1 U\n-1 1 U\n1 -1 D\n1 0 U\n1 -1 U\n-1 -1 D\n-1 0 U\n0 -1 U",
				"output": "9 1"
			},
			{
				"input": "8\n0 0 U\n0 0 D\n0 1 U\n0 1 D\n1 0 U\n1 0 D\n1 1 U\n1 1 D",
				"output": "8 0"
			}
		],
		"sourceRefs": [paperReference(2021, 'Q2(a)')]
	}
];

// Each pair of offsets makes a diamond with two shortest routes. Consecutive
// diamonds are joined by one edge, with no other power-of-two differences.
function corridorModulusInput() {
	const powers = [
		[12, 20, 19], [16, 13, 19], [15, 22, 10], [20, 8, 13], [13, 7, 6],
		[14, 19, 21], [7, 15, 17], [14, 23, 10], [21, 19, 18], [20, 12, 5],
		[21, 4, 6], [16, 4, 19], [14, 11, 24], [6, 10, 22], [11, 24, 8],
		[21, 18, 6], [6, 14, 20], [19, 7, 13], [21, 14, 24], [22, 13, 18],
		[6, 23, 16], [14, 22, 11], [13, 9, 10], [9, 5, 12], [19, 6, 23],
		[8, 24, 5], [6, 21, 16], [20, 12, 24], [6, 14, 7], [12, 7, 11],
	];
	const rooms = [1];
	let lastRoom = 1;
	for (const [first, second, gap] of powers) {
		const entry = lastRoom + 2 ** gap;
		const left = 2 ** first;
		const right = 2 ** second;
		lastRoom = entry + left + right;
		rooms.push(entry, entry + left, entry + right, lastRoom);
	}
	return `${rooms.length} 1 ${lastRoom}\n${rooms.sort((left, right) => left - right).join(' ')}`;
}

const archiveExercises: PracticeQuestion[] = [
	{
		id: "jump-corridor",
		unitId: "grid-graphs",
		title: "Power-of-two corridors",
		skill: "BFS by arithmetic offsets and count paths at the same distance",
		difficulty: "Stretch",
		marks: 8,
		prompt: "Open rooms along a corridor have distinct positive integer labels. In one move you can add or subtract a power of two from your current label. The result must label an open room. Powers of two include 1, 2, 4 and 8.\n\nFind the fewest moves from room `S` to room `T` and the number of routes using that many moves. A route is a sequence of room labels. If the two rooms are the same, staying there is one route of length zero.",
		input: "- The first line contains `N S T`, the number of open rooms and the start and target labels.\n- The second line contains the `N` space-separated room labels, in any order. Both `S` and `T` occur on this line.",
		output: "Print the minimum number of moves and the number of shortest routes modulo $1\\,000\\,000\\,007$, on one line separated by a space. If no route exists, print `-1 0`.",
		constraints: "There are 1 to 50,000 open rooms. Room labels range from 1 to $10^9$.",
		hints: ["From any room, check only room labels at positive or negative power-of-two offsets.", "When finding another predecessor at the same shortest distance, add its route count."],
		rubric: ["Do not compare every pair of rooms", "Distinguish zero moves from unreachable", "Do not add routes from a longer path"],
		sourceRefs: [paperReference(2016, 'Q3(a)')],
		examples: [
			{ input: "6 4 13\n4 5 6 9 12 13", output: "2 2", explanation: "Room 4 can reach room 13 in two moves through either 5 or 12." },
			{ input: "3 5 20\n5 9 20", output: "-1 0", explanation: "Room 5 can reach 9, but room 20 is in a different component." },
		],
		tests: [
			{ input: "4 1 4\n1 2 3 4", output: "2 2" },
			{ input: "2 8 8\n7 8", output: "0 1" },
			{ input: "5 1000000000 999999995\n1000000000 999999999 999999998 999999995 999999996", output: "2 2" },
			{ input: "5 2 17\n2 3 5 9 17", output: "4 1" },
			{ input: corridorModulusInput(), output: "90 73741817" },
			{ input: "10001 1 1000000000\n" + Array.from({ length: 10_000 }, (_, index) => index + 1).join(" ") + " 1000000000", output: "-1 0" },
		],
	},
	{
		id: "equal-weight-kits",
		unitId: "dynamic-programming",
		title: "Equal-weight kits",
		skill: "Count multiset choices and combine per-kit counts",
		difficulty: "Stretch",
		marks: 8,
		prompt: "A warehouse packs one kit for each of `P` distinct customers. Every kit weighs exactly `W` units and the kits together use exactly `K` items.\n\nEach item has one of the allowed weights, and unlimited items of each weight are available. A kit is identified by the number of items of each weight that it contains. Switching two different kits between customers gives a different assignment.\n\nCount the assignments of kit contents to customers.",
		input: "- The first line contains `P W K M`, the number of customers, the required weight per kit, the total number of items and the number of allowed weights.\n- The second line contains `M` distinct space-separated weights.",
		output: "Print the exact number of assignments as one integer. Print `0` if none are possible.",
		constraints: "- $1 \\le P \\le 6$, $1 \\le W \\le 50$, $1 \\le K \\le 100$ and $1 \\le M \\le 12$.\n- Every allowed weight is an integer from 1 to `W`.",
		hints: ["Iterate by weight type to count one-kit multisets without considering permutations of items.", "Combine customers one at a time; a state can track just how many items have been used."],
		rubric: ["Treat each single-kit multiset as an unordered choice", "Treat customers as distinct", "Print zero for impossible totals"],
		sourceRefs: [paperReference(2017, 'Q3(a)')],
		examples: [
			{ input: "2 4 6 3\n1 2 3", output: "5", explanation: "The only possible kit-size pairs are (4,2), (3,3) and (2,4). They give 2, 1 and 2 choices." },
			{ input: "1 8 2 3\n1 3 5", output: "1", explanation: "One item of weight three and one of weight five form the only valid kit." },
		],
		tests: [
			{ input: "3 5 6 4\n1 2 3 4", output: "8" },
			{ input: "2 8 4 2\n2 4", output: "1" },
			{ input: "1 3 2 1\n3", output: "0" },
			{ input: "4 15 22 7\n1 2 3 4 5 7 8", output: "9543698" },
			{ input: "6 50 100 12\n1 2 3 4 5 6 7 8 9 10 11 12", output: "22331369535541248753289293888" },
		],
	},
	{
		id: "rotating-alphabet",
		unitId: "state-simulation",
		title: "Rotating alphabet",
		skill: "Wrap indices in a shrinking list and an offset register",
		difficulty: "Core",
		marks: 7,
		prompt: "Build a lookup string `B` from an alphabet `A` in the given order.\n\n1. Form a ring containing the letters of `A` and start counting at its first letter. Include the starting letter in the count and wrap around as often as needed.\n2. Remove the `K`th letter and append it to `B`.\n3. If letters remain, start the next count at the next remaining letter after the one removed. Repeat until the ring is empty.\n\nFor the letter at zero-based message position $i$, find that letter’s zero-based index $a$ in the original `A`. Replace the letter with the one at index $(a+iR) \\bmod |A|$ in `B`, where $|A|$ is the alphabet size.",
		input: "A single line contains `A K R message`. The alphabet `A` contains distinct uppercase letters. Every letter in `message` occurs in `A`.",
		output: "Print `B` on the first line and the encoded message on the second line.",
		constraints: "- `A` has 1 to 26 letters and the message has 1 to 200 letters.\n- $1 \\le K \\le 10^9$ and $0 \\le R \\le 10^9$.",
		hints: ["Count from the current symbol inclusively, so move by K−1 first.", "The cursor after removal is the removed index in the shortened list, wrapped when it was the final index."],
		rubric: ["Use the given order of A", "Reduce K before each removal", "Track the shift separately from the shrinking list"],
		sourceRefs: [paperReference(2018, 'Q2(a)')],
		examples: [
			{ input: "ABCD 2 1 DADA", output: "BDCA\nADDA", explanation: "Every second removal yields BDCA. The message uses offsets 0,1,2,3." },
			{ input: "ABCDEF 1000000000 0 FED", output: "DCBEAF\nFAE", explanation: "A zero rotation uses the same lookup positions for every letter." },
		],
		tests: [
			{ input: "A 999999999 4 AAA", output: "A\nAAA" },
			{ input: "ABCDE 1 2 AEBCDE", output: "ABCDE\nABADBE" },
			{ input: "QWERTY 7 19 WQT", output: "QEYWRT\nEEQ" },
			{ input: "ACGT 4 3 TATGTAC", output: "TAGC\nCCACCCC" },
		],
	},
	{
		id: "bracket-swaps",
		unitId: "grid-graphs",
		title: "Bracket swaps",
		skill: "Find the component size and furthest distance under local swap rules",
		difficulty: "Stretch",
		marks: 7,
		prompt: "You may swap adjacent entries of a sequence if an entry immediately outside the pair has a value strictly between the two entries being swapped. Only the entry just to the left or just to the right can qualify. At an end of the sequence, one of those entries may be absent.\n\nFind how many sequences can be reached from the starting sequence, counting the start itself. Also find the greatest minimum swap count among those sequences.",
		input: "A single line contains the space-separated starting sequence. There is no length field.",
		output: "Print the number of reachable sequences and the greatest minimum swap count on one line, separated by a space.",
		constraints: "There are 1 to 8 distinct integers, each between $-100$ and $100$ inclusive.",
		hints: ["For a proposed swap, compare only the neighbors just outside the pair.", "Use a queue and record a state when adding it, so its first distance is minimal."],
		rubric: ["Test both witness sides", "Remember states that are already queued", "Return 1 0 if the start cannot move"],
		sourceRefs: [paperReference(2018, 'Q3(a)')],
		examples: [
			{ input: "4 1 3 2", output: "3 1", explanation: "Swapping 4 and 1 gives 1 4 3 2, with 3 as the witness. Swapping 1 and 3 gives 4 3 1 2, with 2 as the witness. Each new state has only one legal swap, which returns to the start." },
			{ input: "10 20 30", output: "1 0", explanation: "The third value is not between 10 and 20, and the first is not between 20 and 30." },
		],
		tests: [
			{ input: "13 -4 8 0 20", output: "6 3" },
			{ input: "31", output: "1 0" },
			{ input: "5 1 4 2 6 3", output: "16 7" },
			{ input: "17 38 -8 11 26 4 59 5", output: "56 8" },
		],
	},
	{
		id: "chalk-walk",
		unitId: "state-simulation",
		title: "Chalk walk",
		skill: "Simulate relative turns while a trail expires after each move",
		difficulty: "Stretch",
		marks: 7,
		prompt: "A walker begins at $(0,0)$ facing north on an infinite square grid. North increases $y$ and east increases $x$.\n\nFor each attempted move, read the next command, cycling back to the first after the last.\n\n1. `F` keeps the current heading. `L` turns left by 90° and `R` turns right by 90°.\n2. Try to step into the cell ahead. If an active chalk mark blocks it, turn right and try again. Try at most four headings in total.\n3. After a successful step, retain its heading and mark the cell just left. A mark made on move $j$ blocks entry through the end of move $j+T$.\n\nStart numbering moves at 1. Stop after `LIMIT` successful moves or if all four attempted headings are blocked. In the latter case, keep the heading of that move’s first attempt.",
		input: "A single line contains `T LIMIT COMMANDS`, the mark lifetime, the maximum number of moves and the command string.",
		output: "Print the final $x$ coordinate, $y$ coordinate, heading (`N`, `E`, `S` or `W`) and number of successful moves. Separate the values with spaces.",
		constraints: "- $0 \\le T \\le 10000$ and $0 \\le \\mathrm{LIMIT} \\le 100000$.\n- `COMMANDS` contains 1 to 20 characters, each `F`, `L` or `R`.",
		hints: ["Store for each marked position the last move on which its mark prevents entry.", "A right-turn retry changes the heading used for the next instruction if the move succeeds."],
		rubric: ["Wrap the command index", "Do not allow a marked position on its final blocked move", "Stop without incrementing the move count if all neighbors are blocked"],
		sourceRefs: [paperReference(2019, 'Q2(a)')],
		examples: [
			{ input: "0 4 L", output: "0 0 N 4", explanation: "With lifetime zero the four left turns bring the walker back to the start." },
			{ input: "8 0 F", output: "0 0 N 0", explanation: "With a limit of zero, the initial position and heading remain unchanged." },
		],
		tests: [
			{ input: "2 4 L", output: "0 0 N 4" },
			{ input: "3 4 L", output: "1 -1 E 4" },
			{ input: "5 12 FLR", output: "-4 8 N 12" },
			{ input: "1 25 LRF", output: "-9 16 W 25" },
			{ input: "20 30 L", output: "-3 -3 S 30" },
			{ input: "2 100 LLRFFF", output: "-3 -1 W 100" },
			{ input: "100 100 FLRLL", output: "1 0 W 17" },
			{ input: "10000 100000 F", output: "0 100000 N 100000" },
		],
	},
	{
		id: "no-rising-triple",
		unitId: "enumeration-search",
		title: "No rising triple",
		skill: "Count completions by compressing order information",
		difficulty: "Stretch",
		marks: 8,
		prompt: "Complete a permutation of the integers from 1 to `N` by keeping the supplied prefix and appending the unused numbers. A rising triple is any three entries whose positions and values both increase strictly from left to right. The three positions may have other entries between them.\n\nCount the completions with no rising triple.",
		input: "A single line contains `N` followed by zero or more space-separated prefix entries. The prefix entries are distinct integers from 1 to `N`, and their order is fixed.",
		output: "Print the exact number of valid completions, or `0` if there are none.",
		constraints: "$1 \\le N \\le 40$.",
		hints: ["Track the smallest seen value and the smallest final value of a seen increasing pair.", "Once an increasing pair has appeared, every unused value larger than its final value would force a forbidden triple.", "If two states have the same relative ranks, their actual labels are irrelevant to the number of completions."],
		rubric: ["Reject prefixes that already contain a rising triple", "Detect a larger unused value that cannot be placed", "Use rank compression or a counting recurrence rather than generating every permutation"],
		sourceRefs: [paperReference(2019, 'Q3(a)')],
		examples: [
			{ input: "3", output: "5", explanation: "Without a fixed prefix and with three labels, only the fully increasing order is invalid." },
			{ input: "4 2 4", output: "2", explanation: "The two missing labels are both below 4, and either order is valid." },
		],
		tests: [
			{ input: "4 1 2", output: "0" },
			{ input: "5 3 4 5", output: "0" },
			{ input: "3 3 1 2", output: "1" },
			{ input: "7 5 2", output: "5" },
			{ input: "16 7 4 16", output: "440" },
			{ input: "40", output: "2622127042276492108820" },
		],
	},
	{
		id: "roman-run-counts",
		unitId: "strings-digits",
		title: "Roman run counts",
		skill: "Convert maximal run lengths to Roman numerals during repeated rewrites",
		difficulty: "Core",
		marks: 6,
		prompt: "In one rewrite, replace each maximal run of equal symbols with the run’s length in Roman numerals followed by one copy of the run’s symbol. Find all runs in the string at the start of the rewrite, then join their replacements in order. For example, `XXXX` becomes `IVX`.\n\nFor the counts, use Roman symbols `I`, `V`, `X`, `L`, `C`, `D` and `M` with values 1, 5, 10, 50, 100, 500 and 1000. The subtractive pairs `IV`, `IX`, `XL`, `XC`, `CD` and `CM` represent 4, 9, 40, 90, 400 and 900. Write the thousands, hundreds, tens and units parts in that order. A zero part contributes no symbols.\n\nApply `R` rewrites to the given string. Zero rewrites leave it unchanged.",
		input: "A single line contains `S R C`, the starting string, the number of rewrites and the single symbol to count. The starting string can be any sequence of symbols from `IVXLCDM`. The symbol `C` is from the same set.",
		output: "Print the length of the final string and the number of occurrences of `C`, on one line separated by a space.",
		constraints: "The starting string has 1 to 35 symbols, $0 \\le R \\le 12$, and no run to be rewritten is longer than 3999 symbols.",
		hints: ["Start by writing a helper that converts positive integers to Roman counts.", "A single replacement uses Roman count then the original symbol, even when those are the same."],
		rubric: ["Use maximal runs", "Handle zero rounds", "Use subtractive notation for run lengths like 4 and 9"],
		sourceRefs: [paperReference(2020, 'Q1(a)')],
		examples: [
			{ input: "XXVVV 1 X", output: "7 1", explanation: "XX becomes IIX and VVV becomes IIIV, for seven characters and one X." },
			{ input: "MDDM 0 D", output: "4 2", explanation: "At zero rounds the original four characters are retained, including two Ds." },
		],
		tests: [
			{ input: "IIIIIIIIIIII 1 I", output: "4 3" },
			{ input: "IIV 3 I", output: "9 7" },
			{ input: "MCMXL 4 V", output: "20 5" },
			{ input: "XXX 8 X", output: "20 1" },
		],
	},
	{
		id: "tree-rotors",
		unitId: "state-simulation",
		title: "Tree rotors",
		skill: "Decode a Prüfer sequence and maintain outgoing pointers by room",
		difficulty: "Stretch",
		marks: 8,
		prompt: "A tree has vertices labelled 1 through `N`. Its Prüfer code is formed by repeatedly removing the leaf with the smallest label and recording its neighbour. Stop when two vertices remain. The input gives the recorded labels.\n\nA walker starts at vertex 1 at time 0. Each move takes one unit of time. On successive departures from a vertex, the walker uses its neighbours in increasing label order, starting at the smallest and cycling back after the largest. This cycle advances only at the vertex the walker leaves.\n\nFind the walker’s position at two given times.",
		input: "- The first line contains `N A B`, the number of vertices and the two times.\n- If `N` is greater than 2, the second line contains the `N−2` space-separated labels of the Prüfer code. For `N = 2`, there is no second line.",
		output: "Print the vertex at time `A` and the vertex at time `B` on one line, separated by a space.",
		constraints: "$2 \\le N \\le 1000$ and $0 \\le A \\le B \\le 100000$.",
		hints: ["A label that no longer occurs in the remaining code is a leaf, unless it was already removed.", "For each room store the index of its next exit. A move updates only the room it leaves."],
		rubric: ["Join the final two vertices", "Use numerical neighbor order", "Allow both times to be zero or the same"],
		sourceRefs: [paperReference(2020, 'Q2(a)')],
		examples: [
			{ input: "4 0 8\n2 2", output: "1 1", explanation: "The tree is a star centered at 2. At times zero and eight the walker is back at vertex 1." },
			{ input: "5 3 12\n3 3 3", output: "3 2", explanation: "The center is 3. At odd step 3 the walker is at 3; by time 12 its independent rotor has returned the walker to leaf 2." },
		],
		tests: [
			{ input: "2 1 1", output: "2 2" },
			{ input: "7 5 28\n3 4 4 2 7", output: "2 4" },
			{ input: "5 0 0\n5 4 3", output: "1 1" },
			{ input: "6 9 500\n3 1 3 2", output: "3 1" },
		],
	},
	{
		id: "limited-run-rank",
		unitId: "greedy-ranking",
		title: "Ranked words with a run limit",
		skill: "Count suffixes to unrank words with a bound on identical runs",
		difficulty: "Stretch",
		marks: 8,
		prompt: "Consider the words of length `L` made from an alphabet `A`. A word is allowed if no run of identical consecutive letters is longer than `R`.\n\nOrder the allowed words lexicographically. Compare the first position where two words differ using the order of letters in `A`. The first word has rank 1. Find the word with a given rank.",
		input: "A single line contains `A L R K`, the alphabet, word length, maximum run length and requested rank. `A` contains distinct uppercase letters in increasing order. `K` is a positive decimal integer and may exceed the number of allowed words.",
		output: "Print the word of rank `K`. If that rank does not exist, print `NONE`.",
		constraints: "The alphabet has 1 to 8 letters and $1 \\le R \\le L \\le 60$.",
		hints: ["A suffix count is determined by how many letters are still needed and the current run state.", "At a position, subtract whole prefix groups until the rank lands in one of them."],
		rubric: ["Do not use zero-based ranks accidentally", "Handle a one-letter alphabet", "Keep counts exact or cap them safely at the requested rank"],
		sourceRefs: [paperReference(2020, 'Q3(a)')],
		examples: [
			{ input: "ABC 3 1 6", output: "BAC", explanation: "With prefix A there are four words; under BA, BAB is fifth and BAC sixth overall." },
			{ input: "AB 4 1 3", output: "NONE", explanation: "Only ABAB and BABA alternate for four positions, so rank 3 is unavailable." },
		],
		tests: [
			{ input: "G 5 5 1", output: "GGGGG" },
			{ input: "G 5 4 1", output: "NONE" },
			{ input: "ABCD 8 2 1217", output: "AACBDBCA" },
			{ input: "AC 20 3 25262", output: "AACAACACCACAACAAACAA" },
			{ input: "XYZ 60 2 100000000000000000000000000", output: "YZXXYXZYZZXZZYXZXZXXYZXYZXYZYXZYYZXYXXYZZXXYXZYZYYXZYZXZXYXY" },
		],
	},
	{
		id: "mirror-split-count",
		unitId: "strings-digits",
		title: "Mirror split counts",
		skill: "Check ordered split candidates and memoize reversed subproblems",
		difficulty: "Stretch",
		marks: 7,
		prompt: "A one-letter word has exactly one decomposition. To decompose a longer word, split it into a nonempty left block and a nonempty right block. Every letter in the left block must occur strictly later in the alphabet than every letter in the right block.\n\nReverse each block separately, then decompose each reversed block by the same rules. Two decompositions are different whenever they choose a different split at any stage. A word that cannot be decomposed all the way to single letters has zero decompositions.\n\nFind the counts for two words and for their concatenation.",
		input: "A single line contains two nonempty uppercase words `A` and `B`, separated by a space.",
		output: "Print three space-separated integers on one line, in order, giving the counts for `A`, `B` and the word formed by immediately appending `B` to `A`.",
		constraints: "Each input word has at most eight letters.",
		hints: ["Every recursive argument is shorter than the current word.", "A candidate split is legal when the smallest left symbol is larger than the largest right symbol.", "Do not mistake a repeated letter on opposite sides for a strict ordering."],
		rubric: ["Return one for a single letter", "Try every split", "Multiply the number of choices within the two blocks and add across splits"],
		sourceRefs: [paperReference(2021, 'Q1(a)')],
		examples: [
			{ input: "BC A", output: "0 1 1", explanation: "BC itself has no decreasing split. BCA splits into BC and A; the reverse CB is decomposable." },
			{ input: "CA BD", output: "1 0 0", explanation: "CA has one decomposition and BD has none. No split of CABD gives two decomposable reversed blocks." },
		],
		tests: [
			{ input: "B A", output: "1 1 1" },
			{ input: "A A", output: "1 1 0" },
			{ input: "CD AB", output: "0 0 1" },
			{ input: "DC B", output: "1 1 0" },
			{ input: "DCCBA GHFE", output: "0 0 0" },
		],
	},
	{
		id: "belt-sort",
		unitId: "grid-graphs",
		title: "Conveyor arrangements",
		skill: "Search shortest operation sequences over partial permutations",
		difficulty: "Stretch",
		marks: 8,
		prompt: "A conveyor belt starts empty. There is one item for each of the first `N` letters of the alphabet. You can carry out any applicable operation in one step.\n\n- Append the next unused item in alphabetical order to the right end of the belt.\n- Swap the two leftmost items, if at least two are on the belt.\n- Move the rightmost item to the left end, if at least two are on the belt.\n\nSwapping and moving the rightmost item are distinct operations even on a belt of two items. Find the minimum number of operations needed to get the target left-to-right arrangement and how many sequences of operations achieve that minimum.",
		input: "A single line contains the target arrangement, using each of the first `N` uppercase letters exactly once. Its length gives `N`.",
		output: "Print the minimum number of operations and the exact number of sequences of that minimum length on one line, separated by a space.",
		constraints: "$1 \\le N \\le 8$.",
		hints: ["The next available item is determined by the number already on the belt.", "When two minimum-length paths reach the same state, keep both counts.", "A swap and a last-to-front move on two items reach the same state by distinct actions."],
		rubric: ["Include the empty arrangement", "Allow swaps before appending all items", "Count duplicate neighbor states when their operations are distinct"],
		sourceRefs: [paperReference(2021, 'Q3(a)')],
		examples: [
			{ input: "BAC", output: "4 3", explanation: "Swap or rotate at AB, then append C; or append all three and swap. All three routes use four operations." },
			{ input: "DCBA", output: "7 3", explanation: "The reverse four-item target has three shortest routes of seven operations." },
		],
		tests: [
			{ input: "A", output: "1 1" },
			{ input: "ACB", output: "5 1" },
			{ input: "CDBEA", output: "10 5" },
			{ input: "HFGEBDCA", output: "15 1" },
		],
	},
];

export const training2016To2021 = [...meshAndCascadeExercises, ...archiveExercises];
