import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

const meshAndCascadeExercises: PracticeQuestion[] = [
	{
		"id": "relief-cascade",
		"unitId": "state-simulation",
		"title": "Relief cascade",
		"prompt": "An empty depot has H rows and W columns of bins. When a bin holds at least four parcels, it can dispatch four of them simultaneously, one to each orthogonal neighbour. Deliveries that leave the depot are lost. After each batch of new parcels, keep dispatching from overloaded bins until every bin holds at most three parcels. Process all Q batches in order.\n\nRead H W Q, where 1 ≤ H, W ≤ 20 and 0 ≤ Q ≤ 25. Each of the next Q lines contains a one-based row, a one-based column, and a batch size from 1 to 100. Print the number of lost parcels, followed by the final H rows, with spaces between bin counts.",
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
		"starterCode": "height, width, batches = map(int, input().split())\nfor _ in range(batches):\n    row, column, parcels = map(int, input().split())\n    # Add this batch and stabilise the depot.\n",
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
				"input": "2 2 2\n1 1 4\n2 2 3",
				"output": "2\n0 1\n1 3"
			},
			{
				"input": "3 3 3\n2 2 20\n1 1 9\n3 3 6",
				"output": "22\n1 3 0\n3 0 2\n0 2 2"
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
		"prompt": "Two players draw grid edges in a prescribed order. The first player starts. A player who completes one or two unit squares scores one point per square and keeps the turn. Otherwise the turn passes. Each edge is undirected. A repeated edge changes nothing and does not consume a turn.\n\nRead H W M, where 1 ≤ H, W ≤ 20 and 0 ≤ M ≤ 5,000. The board contains H by W unit squares and its dots have zero-based row and column coordinates. Each of the M lines contains r1 c1 r2 c2 for two orthogonally adjacent dots. Print player 1's score, player 2's score, and the number of the player who would take the next turn, even if all edges have been drawn.",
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
		"starterCode": "height, width, moves = map(int, input().split())\nfor _ in range(moves):\n    r1, c1, r2, c2 = map(int, input().split())\n    # Draw the edge and update the score.\n",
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
		"prompt": "A floor uses two unit triangular tiles per lattice cell. At coordinates x y, type U has corners (x,y), (x+1,y) and (x,y+1). Type D has corners (x+1,y), (x,y+1) and (x+1,y+1). The lattice axes meet at 60 degrees. Tiles are neighbours exactly when they share a full edge. Unfilled tiles reachable from arbitrarily far away by crossing shared edges are outside air.\n\nRead N (1 ≤ N ≤ 300), then N distinct lines x y U or x y D with both coordinates between -30 and 30 inclusive. Those N tiles are filled. Print the number of filled sides bordering outside air and the number of unfilled tiles that cannot reach outside air.",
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
		"starterCode": "count = int(input())\nfilled = set()\nfor _ in range(count):\n    x, y, direction = input().split()\n    filled.add((int(x), int(y), direction))\n# Count the outside boundary and the enclosed empty tiles.\n",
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

const archiveExercises: PracticeQuestion[] = [
	{
		id: "jump-corridor",
		unitId: "grid-graphs",
		title: "Power-of-two corridors",
		skill: "BFS by arithmetic offsets and count paths at the same distance",
		difficulty: "Stretch",
		marks: 8,
		prompt: "The open rooms of a corridor have distinct positive integer labels. A move changes the label by a power of two (including 1) in either direction and must land in an open room.\n\nRead N S T, followed on the next line by N room labels. There are at most 50,000 rooms, all labels are at most 10⁹, and S and T are open rooms. Print the fewest moves from S to T and the number of shortest routes modulo 1,000,000,007. Print -1 0 if T is unreachable. Staying at S takes zero moves and counts as one route.",
		starterCode: "size, start, target = map(int, input().split())\nopen_rooms = set(map(int, input().split()))\n# Search the corridor without constructing every pair of rooms.\n",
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
		],
	},
	{
		id: "equal-weight-kits",
		unitId: "dynamic-programming",
		title: "Equal-weight kits",
		skill: "Count multiset choices and combine per-kit counts",
		difficulty: "Stretch",
		marks: 8,
		prompt: "A warehouse packs P kits for P distinct customers, one kit for each customer. Each kit weighs W units, and the kits contain K items in total. Each item uses one of the M allowed weights. Items of the same weight are indistinguishable inside a kit.\n\nRead P W K M, then the M distinct allowed positive weights. Assume 1 ≤ P ≤ 6, 1 ≤ W ≤ 50, 1 ≤ K ≤ 100, 1 ≤ M ≤ 12, and every allowed weight is at most W. Print the exact number of assignments of kit contents to customers.",
		starterCode: "customers, kit_weight, item_total, options = map(int, input().split())\nweights = list(map(int, input().split()))\n# Count single-kit patterns before combining customers.\n",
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
		],
	},
	{
		id: "rotating-alphabet",
		unitId: "state-simulation",
		title: "Rotating alphabet",
		skill: "Wrap indices in a shrinking list and an offset register",
		difficulty: "Core",
		marks: 7,
		prompt: "You are given an alphabet string A of distinct uppercase letters in a chosen order. Build a lookup string B as follows. Start with a circular list equal to A and a cursor at its first symbol. Count K symbols including the current one and remove the symbol reached. Append it to B. Continue from its successor until the list is empty.\n\nProcess the message one letter at a time. For the letter at position i (starting at zero), let a be its zero-based index in A. Output B[(a + i × R) modulo |A|]. Read A K R message on one line. The length of A is 1…26, 1 ≤ K ≤ 10⁹, 0 ≤ R ≤ 10⁹, and the message contains 1…200 symbols from A. Print B, then the encoded message on the next line.",
		starterCode: "alphabet, jump, turn, message = input().split()\njump, turn = int(jump), int(turn)\n# Build the lookup alphabet, then encode the message.\n",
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
		prompt: "Read one line of one to eight distinct integers from −100 to 100. A move swaps two neighboring values, but only if a neighboring value immediately outside that pair has a value strictly between the two swapped values. Either the immediate left or immediate right witness suffices; a missing neighbor cannot count.\n\nConsider all states reachable from the original sequence, including the original itself. Print the number of reachable states and the maximum, over those states, of the fewest swaps needed to reach that state.",
		starterCode: "start = tuple(map(int, input().split()))\n# Enumerate legal swaps from each visited state.\n",
		hints: ["For a proposed swap, compare only the neighbors just outside the pair.", "Use a queue and record a state when adding it, so its first distance is minimal."],
		rubric: ["Test both witness sides", "Remember states that are already queued", "Return 1 0 if the start cannot move"],
		sourceRefs: [paperReference(2018, 'Q3(a)')],
		examples: [
			{ input: "4 1 3 2", output: "3 1", explanation: "The start reaches two different states in one legal swap and those moves give the whole component." },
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
		prompt: "Begin at (0,0), facing north. Read LIFETIME LIMIT COMMANDS. LIFETIME is 0…10,000, LIMIT is 0…100,000, and COMMANDS contains one to twenty letters F, L or R, repeated as needed. At move j, apply the next instruction, where F keeps direction and L/R turn 90 degrees. Try the cell ahead. If blocked by a mark, turn right and retry, up to four directions altogether. If all four are blocked, halt facing the direction of the first attempt. Otherwise move and mark the cell you left. A mark laid on move j blocks entry through the end of move j+LIFETIME. North increases y and east increases x.\n\nPrint the final x-coordinate, y-coordinate, heading (N, E, S or W), and number of completed moves.",
		starterCode: "life, limit, commands = input().split()\nlife, limit = int(life), int(limit)\n# Use positions, headings and mark expiration times.\n",
		hints: ["Store for each marked position the last move on which its mark prevents entry.", "A right-turn retry changes the heading used for the next instruction if the move succeeds."],
		rubric: ["Wrap the command index", "Do not allow a marked position on its final blocked move", "Stop without incrementing the move count if all neighbors are blocked"],
		sourceRefs: [paperReference(2019, 'Q2(a)')],
		examples: [
			{ input: "0 4 L", output: "0 0 N 4", explanation: "With lifetime zero the four left turns bring the walker back to the start." },
			{ input: "8 0 F", output: "0 0 N 0", explanation: "With a limit of zero, the initial position and heading remain unchanged." },
		],
		tests: [
			{ input: "5 12 FLR", output: "-4 8 N 12" },
			{ input: "1 25 LRF", output: "-9 16 W 25" },
			{ input: "20 30 L", output: "-3 -3 S 30" },
			{ input: "2 100 LLRFFF", output: "-3 -1 W 100" },
			{ input: "100 100 FLRLL", output: "1 0 W 17" },
		],
	},
	{
		id: "no-rising-triple",
		unitId: "enumeration-search",
		title: "No rising triple",
		skill: "Count completions by compressing order information",
		difficulty: "Stretch",
		marks: 8,
		prompt: "Complete a permutation of the labels 1,…,N so that no three entries, consecutive or not, increase from left to right. The beginning of the permutation is fixed. Read one line containing N followed by zero or more distinct prefix entries in 1…N. Assume 1 ≤ N ≤ 40. Print the exact number of valid completions.",
		starterCode: "number, *prefix = map(int, input().split())\n# Record the prefix constraints before counting its completions.\n",
		hints: ["Track the smallest seen value and the smallest final value of a seen increasing pair.", "Once an increasing pair has appeared, every unused value larger than its final value would force a forbidden triple.", "If two states have the same relative ranks, their actual labels are irrelevant to the number of completions."],
		rubric: ["Reject prefixes that already contain a rising triple", "Detect a larger unused value that cannot be placed", "Use rank compression or a counting recurrence rather than generating every permutation"],
		sourceRefs: [paperReference(2019, 'Q3(a)')],
		examples: [
			{ input: "3", output: "5", explanation: "Without a fixed prefix and with three labels, only the fully increasing order is invalid." },
			{ input: "4 2 4", output: "2", explanation: "The two missing labels are both below 4, and either order is valid." },
		],
		tests: [
			{ input: "4 1 2", output: "0" },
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
		prompt: "Read S R C, where S has 1…35 characters from IVXLCDM, R is 0…12, and C is one character from IVXLCDM. Repeat this operation R times: take each maximal run of equal characters, replace the run by its length written in canonical Roman notation and then the repeated character, and concatenate the replacements. The input is a string of symbols, not necessarily a numeral. Use standard subtractive pairs IV, IX, XL, XC, CD and CM when writing counts.\n\nPrint the length of the final string and the number of occurrences of C in it. No run exceeds 3,999 symbols.",
		starterCode: "word, rounds, symbol = input().split()\nrounds = int(rounds)\n# Convert each run length to a Roman numeral before forming the next string.\n",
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
		prompt: "A connected tree has vertices numbered 1,…,N. It is encoded by its Prüfer sequence of N−2 labels: repeatedly remove the smallest leaf, recording its neighbor, until two vertices are left.\n\nA walker starts at vertex 1 at time 0. Each vertex remembers its own departures and uses its neighbors in increasing numerical order, returning to the beginning after the last. Thus the first departure from any vertex uses its smallest neighbor. Read N A B on the first line, then the Prüfer sequence on the second line when N > 2. Assume 2 ≤ N ≤ 1,000 and 0 ≤ A ≤ B ≤ 100,000. Print the walker’s vertices at times A and B.",
		starterCode: "rooms, first_time, last_time = map(int, input().split())\ncode = list(map(int, input().split())) if rooms > 2 else []\n# Decode the tree before following the room-specific rotors.\n",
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
		prompt: "An alphabet is given as A, a string of one to eight distinct uppercase letters in increasing order. List all strings of length L using A in lexicographic order, but omit any string with more than R identical consecutive letters.\n\nRead A L R K, where 1 ≤ L ≤ 60, 1 ≤ R ≤ L, and K is a positive rank given in decimal. Print the word of one-based rank K, or NONE if that rank is too large.",
		starterCode: "alphabet, length, run_limit, rank = input().split()\nlength, run_limit, rank = int(length), int(run_limit), int(rank)\n# Count legal suffixes without listing all the words.\n",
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
		prompt: "A lettering game scores decompositions of a word. A one-letter word has one decomposition. A longer word is split into two nonempty blocks such that every symbol in the left block is strictly later in the alphabet than every symbol in the right block. Reverse each block and decompose each of them independently. Different split choices or block decompositions count separately.\n\nRead two nonempty uppercase words A and B of at most eight letters each. Print the number of decompositions of A, of B, and of A followed by B.",
		starterCode: "a, b = input().split()\n# Try each legal split and combine counts for its reversed parts.\n",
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
		prompt: "A conveyor starts empty. Items A, B, C and so on are available in this order. You can append the next unused item to the right end, swap the first two items, or move the last item to the front. The last two operations require at least two items. They count as different operations even if they happen to produce the same state.\n\nRead a permutation of the first N uppercase letters, 1 ≤ N ≤ 8. Print the minimum number of operations that reaches the target and the number of distinct sequences of that minimum length.",
		starterCode: "target = input().strip()\n# Search over arrangements, including states with fewer than all items.\n",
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
