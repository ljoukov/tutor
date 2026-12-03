import type { PracticeQuestion } from '../types';
import { q3CountBank } from './q3-count';

const nightBusChain = ['512 511 1 512', ...Array.from({ length: 511 }, (_, i) => `${i + 1} ${i + 2}`)].join('\n');
const tallClinic = ['80 6', 'E.....', ...Array<string>(78).fill('......'), '.....P'].join('\n');

export const q3SearchBank: PracticeQuestion[] = [
	{
		id: "workshop-exits",
		title: "Workshop exits",
		unitId: "grid-graphs",
		skill: "List the legal destinations of one move",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "shortest-routes", role: "prerequisite", context: "unobstructed-ray" },
		prompt: `A trolley starts on square S. It can slide any positive number of squares in one straight direction along a row or column. It cannot enter or pass through a closed square.

Read two integers H and W, each from 1 to 70. Then read H rows of W characters. S is the unique starting square, . is open, and # is closed. Print the number of different squares where the trolley could stop after one slide. Do not count S.`,
		hints: [
			"What is the first square in each of the four directions?",
			"Once a closed square is reached, can any square beyond it be a destination?",
		],
		rubric: [
			"Visit each direction separately.",
			"Stop before the first wall or the boundary.",
			"Exclude the starting square.",
		],
		sourceRefs: [],
		examples: [{
			input: "3 5\n..#..\n..S#.\n.....",
			output: "3",
			explanation: "The trolley can stop on either of the two squares to the left, or on the square directly below. The other two directions are blocked.",
		}],
		tests: [
			{ input: "1 1\nS", output: "0" },
			{ input: "1 5\n..S..", output: "4" },
			{ input: "1 5\n.S#..", output: "1" },
			{ input: "4 4\n#...\n..S.\n#.#.\n....", output: "4" },
			{ input: "3 3\n.#.\n#S#\n.#.", output: "0" },
			{ input: "2 5\nS....\n.....", output: "5" },
		],
	},
	{
		id: "night-bus",
		title: "Night bus",
		unitId: "grid-graphs",
		skill: "Count the minimum number of directed hops",
		difficulty: "Core",
		marks: 5,
		adaptive: { skillId: "shortest-routes", role: "check", context: "directed-transit" },
		prompt: `Night buses on this network travel between named stops in one direction. Each bus ride takes you from one stop to the next stop on that route. Routes may share stops and stop pairs.

Read N M S T on the first line. There are N stops numbered 1 to N, M one-way rides, a starting stop S and a destination T. Each of the next M lines gives A B for a ride from A to B. Here 1 ≤ N ≤ 3000 and 0 ≤ M ≤ 12000. Print the fewest rides needed, 0 if S equals T, or −1 if there is no journey.`,
		hints: [
			"How many rides have you used when you first reach a stop one edge from S?",
			"Can a route back to a stop improve the first distance you found by searching one ride at a time?",
		],
		rubric: [
			"Keep directions as given.",
			"Handle repeated rides and cycles.",
			"Return the minimum ride count or −1.",
		],
		sourceRefs: [],
		examples: [{
			input: "5 5 1 5\n1 2\n2 3\n3 5\n1 4\n4 5",
			output: "2",
			explanation: "One shortest journey takes the rides 1 to 4 and 4 to 5.",
		}],
		tests: [
			{ input: "4 2 4 1\n1 3\n3 4", output: "-1" },
			{ input: "1 0 1 1", output: "0" },
			{ input: "2 0 1 2", output: "-1" },
			{ input: "4 5 1 4\n1 2\n2 1\n2 3\n1 2\n3 4", output: "3" },
			{ input: "6 7 1 6\n1 2\n2 3\n3 4\n4 5\n5 6\n1 5\n6 1", output: "2" },
			{ input: nightBusChain, output: "511" },
		],
	},
	{
		id: "lock-dials",
		title: "Lock dials",
		unitId: "grid-graphs",
		skill: "Use the full dial setting as a state",
		difficulty: "Core",
		marks: 5,
		adaptive: { skillId: "shortest-routes", role: "check", context: "two-dial-controls" },
		prompt: `A lock has left and right dials numbered from 0 to M−1. Three buttons are available. One advances the left dial by one, one exchanges the two displayed values, and one advances both dials by one. Advancing from M−1 wraps to zero.

Read M A B C D. Here 2 ≤ M ≤ 200, and A, B, C and D are valid dial positions. The lock starts at (A, B) and must reach (C, D). Print the smallest number of button presses.`,
		hints: [
			"Could two settings with the same left value have different possibilities on the next press?",
			"What settings can you make in exactly one press from the current one?",
		],
		rubric: [
			"Represent both dials and generate all three moves.",
			"Wrap the dials independently.",
			"Count exchanges as presses and stop at the least distance.",
		],
		sourceRefs: [],
		examples: [{
			input: "7 6 2 0 3",
			output: "1",
			explanation: "Advancing both dials once changes 6 to 0 and 2 to 3.",
		}],
		tests: [
			{ input: "5 2 4 2 4", output: "0" },
			{ input: "10 9 1 1 9", output: "1" },
			{ input: "2 0 0 0 1", output: "2" },
			{ input: "5 0 0 4 4", output: "4" },
			{ input: "7 0 6 5 3", output: "5" },
			{ input: "200 149 71 148 70", output: "122" },
		],
	},
	{
		id: "clinic-evacuation",
		title: "Clinic evacuation",
		unitId: "grid-graphs",
		skill: "Combine distances from several starting points",
		difficulty: "Stretch",
		marks: 8,
		adaptive: { skillId: "shortest-routes", role: "application", context: "competing-exits" },
		prompt: `Each patient walks by the shortest available route to any exit. Patients can pass through each other's starting squares. They move simultaneously, so the evacuation is complete when the last patient reaches an exit.

Read H W, then H rows of W characters. The grid contains # for a wall, . for an open square, E for an exit and P for a patient. Walk only between squares sharing a side. Here 1 ≤ H,W ≤ 80, and there is at least one exit. Print −1 if any patient cannot reach an exit. Otherwise print the largest of the patients' shortest walking distances, or 0 if there are no patients.`,
		hints: [
			"Could a single search begin at all the exits at once?",
			"Which of the patient distances determines the completion time?",
		],
		rubric: [
			"Use a shortest route to any exit for each patient.",
			"Handle unreachable patients and an empty clinic.",
			"Respect walls and orthogonal moves.",
		],
		sourceRefs: [],
		examples: [{
			input: "2 5\nE.P.E\nP...P",
			output: "2",
			explanation: "The two patients on the bottom row need one step each. The central patient needs two steps, so everyone has reached an exit after two steps.",
		}],
		tests: [
			{ input: "1 1\nE", output: "0" },
			{ input: "2 4\nE#P.\n.#..", output: "-1" },
			{ input: "1 7\nE..P..P", output: "6" },
			{ input: "2 3\n..P\nP#E", output: "4" },
			{ input: "3 5\nE#..P\n...#.\nP#.E.", output: "3" },
			{ input: tallClinic, output: "84" },
		],
	},
	{
		id: "borrowed-pass",
		title: "Borrowed pass",
		unitId: "grid-graphs",
		skill: "Carry a limited-use resource in a route state",
		difficulty: "Stretch",
		marks: 8,
		adaptive: { skillId: "shortest-routes", role: "application", context: "gate-budget" },
		prompt: `A visitor has a pass that allows them to enter a shutter square once. Entering any G square uses the pass, even if the visitor entered that same square earlier. The visitor can leave a shutter normally. Walls cannot be entered.

Read H W, then H rows of width W. The rows contain . for open floor, # for a wall, G for a shutter, and exactly one each of S and T for the start and end. A move goes to one side-sharing square. Here 1 ≤ H,W ≤ 70. Print the minimum number of moves from S to T, or −1 if there is no route with at most one shutter entry.`,
		hints: [
			"What is different about reaching a square with the pass spent or still available?",
			"How many versions of each open square do you need to remember?",
		],
		rubric: [
			"Distinguish pass-used and pass-available states.",
			"Allow a detour that leaves the pass available.",
			"Return −1 if every route needs two shutter entries.",
		],
		sourceRefs: [],
		examples: [{
			input: "2 5\nS.G.T\n.....",
			output: "4",
			explanation: "The visitor can walk straight across the top row, entering one shutter. That takes four moves.",
		}],
		tests: [
			{ input: "1 3\nSGT", output: "2" },
			{ input: "1 4\nSGGT", output: "-1" },
			{ input: "3 5\nSG.GT\n.#.#.\n.....", output: "8" },
			{ input: "3 6\nS.G..T\n.##.#.\n......", output: "5" },
			{ input: "2 2\nS#\n#T", output: "-1" },
			{ input: "1 2\nST", output: "1" },
			{ input: "3 5\nS..#.\nG..G.\nG..#T", output: "6" },
		],
	},
	{
		id: "locker-labels",
		title: "Locker labels",
		unitId: "grid-graphs",
		skill: "Recognise a shortest route through complete arrangements",
		difficulty: "Stretch",
		marks: 10,
		adaptive: { skillId: "shortest-routes", role: "transfer", context: "directed-permutations" },
		prompt: `A locker label strip holds N distinct capital letters. You may choose three consecutive letters from it. If the first comes alphabetically before the third, you may move that first letter to the end of the chosen triple, leaving all other positions unchanged. The two end letters of the entire strip may instead be swapped if the left end comes alphabetically after the right end.

The first input line is the initial strip. The second is the requested strip, using exactly the same letters once each. Here 3 ≤ N ≤ 7. Print the least number of operations needed, or −1 if the requested strip is unattainable.`,
		hints: [
			"Can the goal be reached by going through a strip that looks less sorted?",
			"Which information lets you tell whether the next operation is legal?",
		],
		rubric: [
			"Generate only operations legal in the current arrangement.",
			"Recognise when an arrangement has already been reached.",
			"Return the shortest sequence length or −1.",
		],
		sourceRefs: [],
		examples: [{
			input: "ABCD\nBCAD",
			output: "1",
			explanation: "The chosen triple ABC has A before C, so it can change to BCA in one operation.",
		}],
		tests: [
			{ input: "ABC\nABC", output: "0" },
			{ input: "ABC\nACB", output: "2" },
			{ input: "DCBA\nABCD", output: "-1" },
			{ input: "GFEDCBA\nBDFACEG", output: "24" },
			{ input: "AGFEDCB\nGEFBDAC", output: "15" },
			{ input: "ABCDEFG\nDEFGABC", output: "6" },
		],
	},
	{
		id: "cabin-changes",
		title: "Cabin changes",
		unitId: "grid-graphs",
		skill: "Find the minimum cost when actions have different costs",
		difficulty: "Stretch",
		marks: 10,
		adaptive: { skillId: "shortest-routes", role: "transfer", context: "boarding-cost" },
		prompt: `A mountain shuttle uses red and blue cable lines. A connection is either red or blue and can be used in both directions. The first cabin is free to board. After that, a passenger changes cabin exactly when the colour of the next connection differs from that of the previous one. Passengers may take any number of connections.

Read N M S T, where stations are numbered from 1 to N, S is the departure and T the destination. Then read M triples A B C for connections between stations A and B, with colour C equal to 1 or 2. There can be both colours between a pair of stations. Here 1 ≤ N ≤ 2000 and 0 ≤ M ≤ 8000. Print the least possible number of cabin changes, or −1 if no journey exists.`,
		hints: [
			"Can the arrival colour change how expensive the next move is?",
			"Which transitions add a change and which ones cost zero?",
		],
		rubric: [
			"Keep arrival colour in the state.",
			"Board the first cabin free.",
			"Minimise changes and handle disconnected stations.",
		],
		sourceRefs: [],
		examples: [{
			input: "5 5 1 5\n1 2 1\n2 5 2\n1 3 2\n3 4 2\n4 5 2",
			output: "0",
			explanation: "The journey through stations 3 and 4 uses only blue connections. Its three rides require zero cabin changes.",
		}],
		tests: [
			{ input: "3 2 1 3\n1 2 1\n2 3 2", output: "1" },
			{ input: "3 2 2 2\n1 2 1\n2 3 2", output: "0" },
			{ input: "3 1 1 3\n1 2 1", output: "-1" },
			{ input: "4 5 1 4\n1 2 1\n1 2 2\n2 3 2\n3 4 1\n4 3 2", output: "0" },
			{ input: "5 4 1 5\n1 2 2\n2 3 1\n3 4 2\n4 5 1", output: "3" },
			{ input: "5 5 1 5\n1 2 1\n2 3 2\n3 5 1\n1 4 2\n4 3 1", output: "1" },
		],
	},
	{
		id: "shelf-pairs",
		title: "Shelf pairs",
		unitId: "enumeration-search",
		skill: "Find and deduplicate small combinations",
		difficulty: "Core",
		marks: 3,
		adaptive: { skillId: "enumerate", role: "prerequisite", context: "paired-labels" },
		prompt: `Each item on a shelf has an integer label. Pick two different items. A pair qualifies if their labels differ by exactly D and their sum is divisible by K. Two qualifying pairs count as the same when they contain the same two labels, even when the items themselves differ or the labels appear in a different order.

Read N D K, then N integers on the next line. Here 2 ≤ N ≤ 40, 0 ≤ D ≤ 40, 1 ≤ K ≤ 10 and labels are between −20 and 20. Print the number of distinct qualifying pairs.`,
		hints: [
			"How can you write the two labels in a consistent order?",
			"What is required to make a pair when D is zero?",
		],
		rubric: [
			"Choose two different items.",
			"Apply both conditions, including zero and negative labels.",
			"Count each pair of values once.",
		],
		sourceRefs: [],
		examples: [{
			input: "6 2 3\n2 4 2 4 5 7",
			output: "2",
			explanation: "The qualifying value pair (2, 4) counts once even though both labels repeat. The pair (5, 7) contributes a second pair.",
		}],
		tests: [
			{ input: "2 0 1\n2 3", output: "0" },
			{ input: "5 0 2\n2 2 2 -1 -1", output: "2" },
			{ input: "3 40 1\n20 -20 20", output: "1" },
			{ input: "5 2 5\n-3 -1 0 1 3", output: "1" },
			{ input: "6 2 1\n4 2 -2 0 -2 4", output: "3" },
			{ input: "4 2 1\n1 1 1 1", output: "0" },
		],
	},
	{
		id: "display-bracelets",
		title: "Display bracelets",
		unitId: "enumeration-search",
		skill: "Recognise when several representations describe one object",
		difficulty: "Core",
		marks: 5,
		adaptive: { skillId: "enumerate", role: "check", context: "cyclic-identification" },
		prompt: `Bracelets are recorded as strings of capital letters. The record can start at any bead and can read around the bracelet in either direction. Two records describe the same design if one can become the other by changing the starting bead, the reading direction, or both.

Read N L, followed by N lines of L letters each. Here 1 ≤ N ≤ 100 and 1 ≤ L ≤ 25. Print the number of distinct designs recorded.`,
		hints: [
			"What happens if each record is represented by the alphabetically first view of its bracelet?",
			"Do periodic strings such as ABAB have as many different views as their length?",
		],
		rubric: [
			"Allow all starting positions.",
			"Allow both reading directions.",
			"Count distinct designs even when several records coincide.",
		],
		sourceRefs: [],
		examples: [{
			input: "5 4\nABCD\nBCDA\nADCB\nAABB\nABAB",
			output: "3",
			explanation: "ABCD, BCDA and ADCB describe the same bracelet. AABB and ABAB each match neither that bracelet nor each other.",
		}],
		tests: [
			{ input: "4 1\nA\nB\nA\nB", output: "2" },
			{ input: "3 4\nABAB\nBABA\nAAAA", output: "2" },
			{ input: "3 5\nABCDE\nEDCBA\nACEBD", output: "2" },
			{ input: "4 3\nAAA\nBBB\nAAA\nBBB", output: "2" },
			{ input: "3 5\nABBCC\nBBCCA\nBCBCA", output: "2" },
			{ input: "4 25\nAAAAAAAAAAAAAAAAAAAAAAAAA\nAAAAAAAAAAAAAAAAAAAAAAAAB\nBAAAAAAAAAAAAAAAAAAAAAAAA\nABABABABABABABABABABABABA", output: "3" },
		],
	},
	{
		id: "repair-roster",
		title: "Repair roster",
		unitId: "enumeration-search",
		skill: "Count combinations while keeping repeated skill sets as separate people",
		difficulty: "Core",
		marks: 5,
		adaptive: { skillId: "enumerate", role: "check", context: "three-person-roster" },
		prompt: `A repair team needs exactly three people. To qualify, the team must cover each of three skills at least once. Two teams are different if the identities of their people differ. The order in which people are chosen is immaterial.

Read N with 3 ≤ N ≤ 30. Then read N three-character lines. The jth character is 1 when that person has skill j, or 0 otherwise. Print the number of qualifying teams.`,
		hints: [
			"How can you visit each set of three people exactly once?",
			"If two people have identical skills, can they belong to different teams?",
		],
		rubric: [
			"Use three distinct positions from the roster.",
			"Check coverage of all three skills.",
			"Ignore the order of the people chosen, while preserving their identities.",
		],
		sourceRefs: [],
		examples: [{
			input: "4\n100\n010\n001\n110",
			output: "3",
			explanation: "The person with skill 3 must be on each qualifying team. Any two of the other three then cover both remaining skills, giving three teams.",
		}],
		tests: [
			{ input: "3\n100\n010\n001", output: "1" },
			{ input: "3\n110\n110\n000", output: "0" },
			{ input: "5\n111\n000\n000\n000\n000", output: "6" },
			{ input: "5\n100\n100\n010\n001\n001", output: "4" },
			{ input: "6\n100\n010\n001\n110\n011\n101", output: "17" },
			{ input: "30\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111\n111", output: "4060" },
		],
	},
	{
		id: "painted-scraps",
		title: "Painted scraps",
		unitId: "enumeration-search",
		skill: "Compare shapes by translation, rotation and reflection",
		difficulty: "Stretch",
		marks: 8,
		adaptive: { skillId: "enumerate", role: "application", context: "free-polyominoes" },
		prompt: `A painted scrap is a maximal group of # squares joined along full edges. Other squares are blank. Two scraps share a design if moving, rotating by a multiple of 90 degrees or reflecting one scrap can make its squares coincide exactly with those of the other. Diagonal contact alone does not join scraps.

Read H W, then H rows of W characters made of # and dots. Here 1 ≤ H,W ≤ 50. Print the number of distinct designs, or zero if there are no painted squares.`,
		hints: [
			"How can every scrap be shifted to a shared reference position?",
			"Which rotated or reflected view can represent all scraps with the same design?",
		],
		rubric: [
			"Build components using shared edges.",
			"Normalise all permitted orientations.",
			"Keep holes and empty corners through coordinate comparisons.",
		],
		sourceRefs: [],
		examples: [{
			input: "4 7\n##...#.\n#....##\n.......\n..#....",
			output: "2",
			explanation: "The two three-square scraps share an L-shaped design after turning. The single square is a second design.",
		}],
		tests: [
			{ input: "1 1\n.", output: "0" },
			{ input: "1 7\n#.#.##.", output: "2" },
			{ input: "3 3\n#..\n.#.\n..#", output: "1" },
			{ input: "5 7\n##...#.\n##...#.\n.......\n###....\n#....##", output: "3" },
			{ input: "5 9\n##...##..\n.##.##...\n.........\n##.......\n.#.....#.", output: "3" },
			{ input: "6 6\n###...\n#.#...\n###...\n......\n..####\n......", output: "2" },
		],
	},
	{
		id: "museum-placards",
		title: "Museum placards",
		unitId: "enumeration-search",
		skill: "List distinct arrangements under a local restriction and find the first",
		difficulty: "Stretch",
		marks: 8,
		adaptive: { skillId: "enumerate", role: "application", context: "duplicate-letter-arrangements" },
		prompt: `A museum has one placard per letter in a given word. All placards must be used, and adjacent placards must show different letters. Placards showing the same letter are indistinguishable.

Read a word of 1 to 8 capital letters. Print the number of different valid displays. On a second line print the first valid display in standard alphabetical order, or NONE if there are no valid displays.`,
		hints: [
			"Which choices should be tried only once when several placards have the same letter?",
			"In which order could you explore choices so that the first complete display is the alphabetically first?",
		],
		rubric: [
			"Use each supplied letter the required number of times.",
			"Reject equal neighbouring letters.",
			"Count each arrangement once and find the first one.",
		],
		sourceRefs: [],
		examples: [{
			input: "AAB",
			output: "1\nABA",
			explanation: "ABA uses all three placards and is the only display with both As separated.",
		}],
		tests: [
			{ input: "A", output: "1\nA" },
			{ input: "AAA", output: "0\nNONE" },
			{ input: "AAAB", output: "0\nNONE" },
			{ input: "AAABB", output: "1\nABABA" },
			{ input: "AABBCC", output: "30\nABACBC" },
			{ input: "HGFEDCBA", output: "40320\nABCDEFGH" },
			{ input: "AAAABBCC", output: "24\nABABACAC" },
		],
	},
	{
		id: "quilt-stacks",
		title: "Quilt stacks",
		unitId: "enumeration-search",
		skill: "Recognise identical arrangements caused by interchangeable groups",
		difficulty: "Stretch",
		marks: 10,
		adaptive: { skillId: "enumerate", role: "transfer", context: "unlabelled-weight-groups" },
		prompt: `Every fabric scrap has its own tag and a positive weight. Place every scrap into exactly one of three nonempty stacks. The three total weights must be equal. We only care about which tags are together. Changing the order of scraps within a stack or exchanging two entire stacks does not produce a different arrangement.

Read N followed by the N weights on the next line, in tag order. Here 3 ≤ N ≤ 10 and each weight is between 1 and 12. Print the number of different arrangements.`,
		hints: [
			"What total must each individual stack have?",
			"How many ways can the three completely filled stacks be renamed without changing the arrangement?",
		],
		rubric: [
			"Use every tag exactly once, including equal-weight scraps.",
			"Require three equal-weight stacks.",
			"Count arrangements without distinguishing the stacks.",
		],
		sourceRefs: [],
		examples: [{
			input: "6\n1 1 1 1 1 1",
			output: "15",
			explanation: "Every stack holds two scraps. There are five ways to choose the partner of the first tag and three ways to split the remaining four scraps into two pairs.",
		}],
		tests: [
			{ input: "3\n1 1 1", output: "1" },
			{ input: "3\n1 1 2", output: "0" },
			{ input: "4\n1 1 1 6", output: "0" },
			{ input: "5\n1 1 1 1 2", output: "3" },
			{ input: "8\n1 2 1 2 1 2 3 3", output: "24" },
			{ input: "10\n1 1 1 1 1 1 1 1 1 3", output: "315" },
			{ input: "7\n2 2 2 2 2 4 4", output: "20" },
		],
	},
	{
		id: "secret-timetable",
		title: "Secret timetable",
		unitId: "enumeration-search",
		skill: "Identify valid complete schedules from precedence rules",
		difficulty: "Stretch",
		marks: 10,
		adaptive: { skillId: "enumerate", role: "transfer", context: "partial-order-schedules" },
		prompt: `A rehearsal has N sessions named with the first N capital letters of the alphabet. All sessions must appear once, one at a time. The director gives rules such as A C, which means A must happen before C. There may be several legal schedules or no legal schedule.

Read N M, with 1 ≤ N ≤ 8 and 0 ≤ M ≤ 28, followed by M lines with two different session letters. Print the total number of legal schedules. Then print, on a second line, their alphabetically first schedule as a string of letters, or NONE if there is no legal schedule.`,
		hints: [
			"What must already have happened before a particular session is allowed next?",
			"What happens if a group of sessions all require an earlier session in that same group?",
		],
		rubric: [
			"Obey every precedence rule.",
			"Count each complete schedule once.",
			"Choose the first legal order alphabetically or print NONE.",
		],
		sourceRefs: [],
		examples: [{
			input: "4 2\nA C\nB C",
			output: "8\nABCD",
			explanation: "C must appear after both A and B. D can be anywhere, so eight schedules qualify, and ABCD is first.",
		}],
		tests: [
			{ input: "1 0", output: "1\nA" },
			{ input: "3 2\nA B\nB A", output: "0\nNONE" },
			{ input: "4 3\nD C\nC B\nB A", output: "1\nDCBA" },
			{ input: "8 0", output: "40320\nABCDEFGH" },
			{ input: "6 5\nF A\nE A\nB C\nA C\nD B", output: "20\nDBEFAC" },
			{ input: "3 3\nA B\nB C\nA C", output: "1\nABC" },
			{ input: "7 6\nA D\nB D\nD E\nC F\nF G\nB G", output: "65\nABCDEFG" },
		],
	},
	...q3CountBank
];
