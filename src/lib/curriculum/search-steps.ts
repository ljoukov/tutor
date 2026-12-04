import { paperReference } from './papers.ts';
import type { PracticeQuestion } from './types';

const shortestRoutes: PracticeQuestion[] = [
	{
		id: 'tray-neighbours', unitId: 'grid-graphs', title: 'One slide',
		skill: 'Generate legal neighbours of a board', marks: 4, difficulty: 'Core',
		prompt: "A tray has two rows of three squares. It holds five tiles labelled `A` through `E` and one gap. In one move, slide a tile that shares a horizontal or vertical edge with the gap into the gap. The tile's old square becomes the new gap.\n\nFind every board you can reach in exactly one move.",
		input: "One line of six characters with no spaces. Read the top row from left to right, then the bottom row from left to right. The line contains each letter `A` through `E` once and one gap written `_`.",
		output: "Print the reachable boards in the same six-character format, on one line separated by spaces. Sort them alphabetically using `A < B < C < D < E < _`.",
		examples: [
			{ input: '_ABCDE', output: 'A_BCDE CAB_DE', explanation: 'The starting board has the gap at the top left.\n\n```text\n_ A B\nC D E\n```\n\nSlide `A` left to get `A_BCDE` or `C` up to get `CAB_DE`.' },
			{ input: 'A_BCDE', output: 'AB_CDE ADBC_E _ABCDE', explanation: 'The gap touches A on the left, B on the right and D below. Each move starts from the original board.' }
		],
		tests: [
			{ input: 'AB_CDE', output: 'ABECD_ A_BCDE' }, { input: 'ABC_DE', output: 'ABCD_E _BCADE' },
			{ input: 'ABCD_E', output: 'ABCDE_ ABC_DE A_CDBE' }, { input: 'ABCDE_', output: 'ABCD_E AB_DEC' },
			{ input: 'EC_DBA', output: 'ECADB_ E_CDBA' }
		],
		hints: ['Draw the two rows. Which tiles share an edge with the gap?', 'If the gap is in the last column, the next character in the string belongs to a different row.', 'Make one copy of the original board for each legal swap, then sort the resulting strings.'],
		rubric: ['Use only squares sharing an edge with the gap.', 'Build every successor from the same board.', 'Print the boards in the specified order.'],
		sourceRefs: [paperReference(2008, 'Q3(a)')]
	},
	{
		id: 'next-room-layer', unitId: 'grid-graphs', title: 'The next rooms',
		skill: 'Expand one breadth-first search layer', marks: 4, difficulty: 'Core',
		prompt: "A search of a building proceeds in rounds. A room's status tells you when it was reached.\n\n- `F` means reached in the latest round.\n- `V` means visited in an earlier round.\n- `U` means unseen.\n\nFind the unseen rooms that can be reached by crossing one corridor from a room marked `F`. Every corridor is two-way.",
		input: "- The first line contains two space-separated integers `n m`, the number of rooms and corridor entries. The rooms are numbered from `1` to `n`.\n- The second line contains a string of `n` status letters with no spaces, in room-number order.\n- Each of the next `m` lines contains two space-separated room numbers for one corridor. A corridor may be repeated.",
		output: "Print the newly reached room numbers once each in increasing order, separated by spaces. Print `NONE` if there are none.",
		constraints: "- `1 ≤ n ≤ 1,000`\n- `0 ≤ m ≤ 5,000`",
		examples: [
			{ input: '7 6\nVFFUUUU\n1 2\n1 3\n2 4\n3 4\n3 6\n6 7', output: '4 6', explanation: 'Rooms 2 and 3 both reach room 4. Room 3 also reaches room 6. Room 7 would take another step.' },
			{ input: '3 2\nVFV\n1 2\n2 3', output: 'NONE', explanation: 'Both neighbours of room 2 have already been reached.' }
		],
		tests: [
			{ input: '1 0\nF', output: 'NONE' }, { input: '4 3\nUFUU\n3 2\n2 4\n1 2', output: '1 3 4' },
			{ input: '6 4\nVVFFUU\n3 4\n1 3\n2 4\n5 6', output: 'NONE' },
			{ input: '9 7\nVFFFUUUUU\n2 8\n4 5\n3 5\n8 2\n9 4\n6 7\n1 2', output: '5 8 9' },
			{ input: '10 3\nFUUUUUUUUU\n1 10\n1 9\n6 1', output: '6 9 10' }
		],
		hints: ['Look for a corridor with F at one end and U at the other.', 'Record a room number in a set so two corridors can discover it together.', 'Read all statuses from the original string. Expanding a newly discovered room would start the following round.'],
		rubric: ['Consider both directions of every corridor.', 'Expand only the supplied frontier.', 'Exclude visited rooms and remove duplicate discoveries.'],
		sourceRefs: [paperReference(2012, 'Q3(a)')]
	},
	{
		id: 'lc-841-keys-and-rooms', unitId: 'grid-graphs', title: 'Keys and Rooms',
		skill: 'Follow directed links from a starting room', marks: 4, difficulty: 'Core',
		prompt: "Room `0` is open and all other rooms are locked. When you enter a room, you can collect its keys. A key labelled with a room number opens that room. Can you eventually enter every room?",
		input: "- The first line contains the number of rooms `n`. The rooms are numbered from `0` to `n − 1`.\n- The next `n` lines are in room-number order. Each contains an integer `k` followed by `k` space-separated key numbers. A room with no keys is written as `0`.",
		output: "Print `YES` if you can enter every room, or `NO` otherwise.",
		constraints: "- `2 ≤ n ≤ 1,000`\n- There are between 1 and 3,000 keys in total. The keys in any one room have distinct numbers.",
		examples: [
			{ input: '4\n1 1\n1 2\n1 3\n0', output: 'YES', explanation: 'Room 0 gives you key 1. Room 1 holds key 2 and room 2 holds key 3, so the whole chain opens.' },
			{ input: '4\n2 1 3\n3 3 0 1\n1 2\n1 0', output: 'NO', explanation: 'Rooms 1 and 3 can both be opened from room 0. The only key for room 2 is inside room 2 itself.' }
		],
		tests: [
			{ input: '2\n0\n1 0', output: 'NO' }, { input: '2\n1 1\n1 0', output: 'YES' },
			{ input: '5\n2 1 3\n1 2\n1 1\n2 2 4\n0', output: 'YES' },
			{ input: '4\n1 3\n1 2\n1 1\n1 0', output: 'NO' }, { input: '4\n1 3\n0\n1 1\n1 2', output: 'YES' },
			{ input: ['1000', ...Array.from({ length: 999 }, (_, room) => `1 ${room + 1}`), '0'].join('\n'), output: 'YES' }
		],
		hints: ['Begin with just room 0. Which room numbers can its keys add?', 'Keep a collection of opened rooms whose keys you still need to inspect.', 'Mark a room when you first add it. After inspecting every reachable room, compare your count with n.'],
		rubric: ['Use keys from reachable rooms only.', 'Follow a key from its room to its destination.', 'Handle circular chains and multiple keys opening the same room.'],
		sourceRefs: [{ label: 'LeetCode 841 · Keys and Rooms', url: 'https://leetcode.com/problems/keys-and-rooms/' }, paperReference(2012, 'Q3(a)')]
	},
	{
		id: 'fewest-corridors', unitId: 'grid-graphs', title: 'Fewest corridors',
		skill: 'Find a shortest distance through a graph with cycles', marks: 5, difficulty: 'Core',
		prompt: "Rooms in a building are connected by two-way corridors. You start in a given room and move along one corridor at a time. Find the fewest corridors you need to cross to reach the finish.",
		input: "- The first line contains two space-separated integers `n m`, the number of rooms and corridors. The rooms are numbered from `1` to `n`.\n- The second line contains the start and finish room numbers, separated by a space.\n- Each of the next `m` lines contains two space-separated room numbers for one corridor.",
		output: "Print the minimum number of corridors crossed. Print `0` if the start is the finish, or `-1` if the finish is unreachable.",
		constraints: "- `1 ≤ n ≤ 5,000`\n- `0 ≤ m ≤ 10,000`",
		examples: [
			{ input: '6 6\n1 5\n1 2\n2 3\n3 4\n4 5\n1 6\n6 5', output: '2', explanation: 'Crossing from 1 to 6 and then to 5 takes two corridors. Going from 1 to 2 first takes four to reach 5 along that route.' },
			{ input: '5 4\n2 5\n1 2\n2 3\n3 1\n4 5', output: '-1', explanation: 'From room 2 you can visit rooms 1 and 3, but none of those three rooms connects to rooms 4 or 5.' }
		],
		tests: [
			{ input: '1 0\n1 1', output: '0' }, { input: '2 0\n1 2', output: '-1' },
			{ input: '4 4\n4 1\n1 2\n2 3\n3 4\n2 4', output: '2' },
			{ input: '5 5\n2 5\n1 2\n1 3\n3 5\n2 4\n4 5', output: '2' },
			{ input: '8 7\n8 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7\n7 8', output: '7' }
		],
		hints: ['The start is the only room at distance zero. Which rooms have distance one?', 'Record the neighbours of each room. A queue lets you finish nearby rooms before more distant ones.', 'Record each distance when adding a room to the queue. If the queue empties with the finish unseen, what should you print?'],
		rubric: ['Give the start distance zero.', 'Process rooms in increasing distance and avoid revisiting cycles.', 'Handle a finish in a disconnected part of the graph.'],
		sourceRefs: [paperReference(2012, 'Q3(a)')]
	},
	{
		id: 'cf-520b-two-buttons', unitId: 'grid-graphs', title: 'Two Buttons',
		skill: 'Find a shortest route between integer states', marks: 5, difficulty: 'Core',
		prompt: "A counter starts at a positive integer. One button doubles the displayed number. The other subtracts 1 and can only be pressed when the number is greater than 1. Find the fewest button presses needed to reach the target number.",
		input: "One line with two space-separated integers `n m`, the starting value and the target value.",
		output: "Print the minimum number of presses.",
		constraints: "`n` and `m` are distinct and each is between 1 and 10,000 inclusive.",
		examples: [
			{ input: '4 6', output: '2', explanation: 'Subtract to get 3, then double to get 6. Neither single press from 4 gives 6.' },
			{ input: '10 1', output: '9', explanation: 'Subtract nine times. A doubling would increase how far the counter must come back down.' }
		],
		tests: [
			{ input: '1 2', output: '1' }, { input: '3 10', output: '3' }, { input: '7 9', output: '4' },
			{ input: '123 10000', output: '54' }, { input: '10000 9999', output: '1' },
			{ input: '8191 8192', output: '4096' }, { input: '1 10000', output: '20' }
		],
		hints: ['List the possible values after one press from n, then after two presses. Which values reappear?', 'Once you are at or above the target, doubling again can only increase the number of subtractions still needed.', 'A breadth-first search can skip a doubling whenever the current number is at least m. Keep only positive values and mark each visited number once.'],
		rubric: ['Treat a button press as one move.', 'Allow the counter to pass the target before coming back down.', 'Find the minimum for both increasing and decreasing targets.'],
		sourceRefs: [{ label: 'Codeforces 520B · Two Buttons', url: 'https://codeforces.com/problemset/problem/520/B' }, paperReference(2010, 'Q3(a)')]
	},
	{
		id: 'tray-slide-distance', unitId: 'grid-graphs', title: 'The sliding tray',
		skill: 'Search board arrangements without a list of edges', marks: 6, difficulty: 'Core',
		prompt: "A tray has two rows of three squares. It holds five tiles labelled `A` through `E` and one gap. In one move, slide a tile that shares a horizontal or vertical edge with the gap into the gap. The tile's old square becomes the new gap.\n\nFind the shortest sequence of moves that changes the starting board into the target board.",
		input: "Two lines giving the starting board and the target board, in that order. Each line contains six characters without spaces, in top-row then bottom-row order, left to right. Each letter `A` through `E` occurs once per line, and `_` marks the gap.",
		output: "Print the minimum number of moves. Print `0` for identical boards, or `-1` if the target is unreachable.",
		examples: [
			{ input: 'ABCDE_\nA_BDEC', output: '2', explanation: 'Slide C down to get AB_DEC, then B right to get A_BDEC. A single slide cannot move both tiles.' },
			{ input: 'ABCDE_\nBACDE_', output: '-1', explanation: 'The target swaps just A and B while returning the gap to its starting square. It never appears among the boards reachable by legal slides.' }
		],
		tests: [
			{ input: 'ABC_DE\nABC_DE', output: '0' }, { input: '_ABCDE\nCAB_DE', output: '1' },
			{ input: 'AEDBC_\nBEDA_C', output: '-1' }, { input: 'EAB_CD\nEABCD_', output: '2' },
			{ input: 'ADE_CB\n_CEDAB', output: '5' }, { input: 'ABCDE_\nDE_ABC', output: '21' }
		],
		hints: ['In a room search, a room number identified a state. What would identify one arrangement here?', 'Generate neighbours by making one legal slide from the board you just removed from the queue.', 'Store the complete board when you first reach it. Two boards can have the same gap and different tiles.'],
		rubric: ['Use complete board arrangements as visited keys.', 'Allow only orthogonal slides within the tray.', 'Find the shortest distance or finish after exploring the reachable boards.'],
		sourceRefs: [paperReference(2008, 'Q3(a)'), paperReference(2021, 'Q3(a)')]
	}
];

const enumeration: PracticeQuestion[] = [
	{
		id: 'two-stamps', unitId: 'enumeration-search', title: 'Two stamps',
		skill: 'Count pairs of different positions', marks: 3, difficulty: 'Core',
		prompt: "You have a collection of stamps and need exactly two stamps whose values add to the target postage. Each stamp is a separate object, even when two stamps have the same value. Count the pairs of distinct stamps. Picking the same two stamps in the opposite order gives the same pair.",
		input: "- The first line contains two space-separated integers `n t`, the number of stamps and the target postage.\n- The second line contains `n` space-separated stamp values.",
		output: "Print the number of qualifying stamp pairs.",
		constraints: "- `1 ≤ n ≤ 200`\n- `2 ≤ t ≤ 200`\n- Each stamp value is between 1 and 100 inclusive.",
		examples: [
			{ input: '4 5\n1 4 4 1', output: '4', explanation: 'Either of the two 1s can go with either of the two 4s, giving four choices.' },
			{ input: '5 6\n3 3 1 5 3', output: '4', explanation: 'There are three ways to choose two of the three 3s, and one way to choose the 1 and the 5.' }
		],
		tests: [
			{ input: '1 2\n1', output: '0' }, { input: '5 7\n2 2 2 2 2', output: '0' },
			{ input: '5 4\n2 2 2 2 2', output: '10' }, { input: '7 5\n1 4 2 3 1 4 5', output: '5' },
			{ input: '2 200\n100 100', output: '1' }
		],
		hints: ['Number the four stamps in the first example. Which pairs of positions can you pick?', 'Choose the left position first. Where can the right position begin?', 'Count a pair only when its two values sum to the requested target.'],
		rubric: ['Pick two different positions.', 'Count each position pair once.', 'Keep separate stamps of equal value available.'],
		sourceRefs: [paperReference(2007, 'Q1(a)'), paperReference(2017, 'Q3(a)')]
	},
	{
		id: 'stamp-value-pairs', unitId: 'enumeration-search', title: 'Pairs of stamp values',
		skill: 'Deduplicate valid choices by their values', marks: 4, difficulty: 'Core',
		prompt: "You need two distinct stamps whose values add to the target postage. Count the different pairs of values you can make. A 1 and a 4 always make the same value pair, regardless of which stamp has each value or which stamp comes first. A pair such as `(3, 3)` requires two separate stamps worth 3.",
		input: "- The first line contains two space-separated integers `n t`, the number of stamps and the target postage.\n- The second line contains `n` space-separated stamp values.",
		output: "Print the number of qualifying value pairs.",
		constraints: "- `1 ≤ n ≤ 200`\n- `2 ≤ t ≤ 200`\n- Each stamp value is between 1 and 100 inclusive.",
		examples: [
			{ input: '4 5\n1 4 4 1', output: '1', explanation: 'Four physical combinations work, but each gives the single value pair (1, 4).' },
			{ input: '5 6\n3 3 1 5 3', output: '2', explanation: 'The possible value pairs are (1, 5) and (3, 3). The second is legal because there are at least two 3s.' }
		],
		tests: [
			{ input: '1 2\n1', output: '0' }, { input: '4 6\n3 2 4 1', output: '1' },
			{ input: '5 8\n1 1 1 3 6', output: '0' }, { input: '7 5\n1 4 2 3 1 4 5', output: '2' },
			{ input: '5 2\n1 1 1 1 1', output: '1' }
		],
		hints: ['List the valid pairs of positions, then write just their values underneath. Which answers look identical?', 'Give each pair one standard order by putting the smaller value first.', 'Store each successful ordered value pair in a set. Still choose from two different positions.'],
		rubric: ['Require two physical stamps, including for equal-value pairs.', 'Give reversed orders the same representation.', 'Count each distinct valid value pair once.'],
		sourceRefs: [paperReference(2017, 'Q3(a)')]
	},
	{
		id: 'lc-90-subsets-ii', unitId: 'enumeration-search', title: 'Subsets II',
		skill: 'Enumerate distinct subsets with repeated input values', marks: 5, difficulty: 'Core',
		prompt: "Choose any number of entries from a list, including none. You may use each entry once. If the same value occurs multiple times in the list, you may choose more than one copy. Selections with the same values and multiplicities count as one selection. List every distinct selection.",
		input: "One line of space-separated integers, with no count before the list.",
		output: "Print one selection per line, with its values in nondecreasing order and separated by spaces. Print `EMPTY` for the empty selection. Put shorter selections before longer ones. Compare selections of the same length from left to right, putting the smaller number first at the first difference.",
		constraints: "The list contains between 1 and 10 values, each between `-10` and `10` inclusive.",
		examples: [
			{ input: '1 2 2', output: 'EMPTY\n1\n2\n1 2\n2 2\n1 2 2', explanation: 'You can use zero, one or two copies of 2. For each choice you may also take the 1, giving six selections.' },
			{ input: '0', output: 'EMPTY\n0', explanation: 'Taking no entries and taking a single zero are different selections.' }
		],
		tests: [
			{ input: '-10 10', output: 'EMPTY\n-10\n10\n-10 10' },
			{ input: '10 2', output: 'EMPTY\n2\n10\n2 10' },
			{ input: '-1 0 -1', output: 'EMPTY\n-1\n0\n-1 -1\n-1 0\n-1 -1 0' },
			{ input: '3 1 2', output: 'EMPTY\n1\n2\n3\n1 2\n1 3\n2 3\n1 2 3' },
			{ input: '2 1 2 1', output: 'EMPTY\n1\n2\n1 1\n1 2\n2 2\n1 1 2\n1 2 2\n1 1 2 2' },
			{ input: '4 4 4 4', output: 'EMPTY\n4\n4 4\n4 4 4\n4 4 4 4' }
		],
		hints: ['For each input entry, what are your two choices?', 'If you sort the input first, equal value selections have the same sequence. Which selections in the first example can be built in two ways?', 'One approach is to store each completed selection as a tuple in a set, then sort the tuples by length and value.'],
		rubric: ['Include the empty selection.', 'Allow repeated values only up to their input multiplicities.', 'Remove duplicate selections and emit them in the specified numeric order.'],
		sourceRefs: [{ label: 'LeetCode 90 · Subsets II', url: 'https://leetcode.com/problems/subsets-ii/' }, paperReference(2017, 'Q3(a)')]
	},
	{
		id: 'bead-rings', unitId: 'enumeration-search', title: 'Bead rings',
		skill: 'Choose a representative for a rotation', marks: 5, difficulty: 'Core',
		prompt: "A ring is recorded by reading its bead colours clockwise, starting at any bead. Two records describe the same design if you can obtain one from the other by changing the starting bead. Keep the clockwise direction in both records. Count the different designs.",
		input: "- The first line contains one integer `n`, the number of rings.\n- Each of the next `n` lines contains one ring, with its bead colours written as capital letters without spaces.",
		output: "Print the number of distinct ring designs.",
		constraints: "`1 ≤ n ≤ 200`. All rings have the same length, between 1 and 20 beads inclusive.",
		examples: [
			{ input: '5\nABCA\nBCAA\nCAAB\nAACB\nBBBB', output: '3', explanation: 'The first three strings are rotations of ABCA. The clockwise order AACB is different, and BBBB is a third design.' },
			{ input: '4\nABAB\nBABA\nABBA\nBAAB', output: '2', explanation: 'ABAB and BABA alternate colours. ABBA and BAAB each have two adjacent As and give the other design.' }
		],
		tests: [
			{ input: '1\nZ', output: '1' }, { input: '4\nA\nA\nB\nC', output: '3' },
			{ input: '4\nABC\nBCA\nACB\nCBA', output: '2' }, { input: '4\nAAAA\nAAAB\nAABA\nAAAA', output: '2' },
			{ input: '3\nAACCB\nCBCBA\nCBCBA', output: '2' }
		],
		hints: ['Write down the strings obtained by starting at each bead of ABCA.', 'The rotations of BCAA form the very same collection. Which single string could name the whole collection?', 'Choose the alphabetically smallest rotation and count distinct names. Keep the clockwise direction throughout.'],
		rubric: ['Generate rotations from every possible start.', 'Identify rotationally equivalent designs.', 'Keep reflected designs distinct unless a rotation also matches them.'],
		sourceRefs: [paperReference(2023, 'Q2(a)')]
	}
];

const eventsAndConstraints: PracticeQuestion[] = [
	{
		id: 'bell-events', unitId: 'enumeration-search', title: 'When the bells ring',
		skill: 'Merge two event streams and handle ties', marks: 4, difficulty: 'Core',
		prompt: "Bell `A` first rings at time `a` and then every `a` seconds. Bell `B` first rings at time `b` and then every `b` seconds. A time when either bell rings is an event. When both bells ring at the same time, count a single event. Find event `k` in time order, starting from event 1.",
		input: "One line with three space-separated integers `a b k`.",
		output: "Print the event time in seconds, a space, and `A`, `B` or `AB` to show which bells ring.",
		constraints: "- `1 ≤ a, b ≤ 1,000,000,000`\n- `1 ≤ k ≤ 100,000`",
		examples: [
			{ input: '2 3 4', output: '6 AB', explanation: 'The first four event times are 2 (A), 3 (B), 4 (A) and 6 (both).' },
			{ input: '3 5 2', output: '5 B', explanation: 'A rings at 3. B then rings at 5, before A rings again at 6.' }
		],
		tests: [
			{ input: '7 7 3', output: '21 AB' }, { input: '10 2 5', output: '10 AB' },
			{ input: '2 3 5', output: '8 A' }, { input: '11 13 1', output: '11 A' },
			{ input: '999999937 1000000000 100000', output: '50000000000000 B' }
		],
		hints: ['For a = 2 and b = 3, write down the next scheduled time for each bell after time 4.', 'Jump to the earlier scheduled time. Which schedule must advance if both times are equal?', 'Determine the ringing bells before advancing their schedules, and count that time once.'],
		rubric: ['Count from the first strictly positive ring.', 'Advance every bell that rang at a tied event.', 'Jump between events even when the intervals are large.'],
		sourceRefs: [paperReference(2025, 'Q3(a)')]
	},
	{
		id: 'ring-lights', unitId: 'enumeration-search', title: 'Lights on a ring',
		skill: 'Try one free choice and propagate the forced presses', marks: 6, difficulty: 'Stretch',
		prompt: "Lamps sit in a circle. Pressing a lamp toggles that lamp and its clockwise neighbour. One press changes each of those lamps from on to off or from off to on. The first lamp is the clockwise neighbour of the last. Find the fewest presses needed to turn every lamp off.",
		input: "One line of 2 to 100,000 digits in clockwise order, without spaces. A `1` means on and a `0` means off.",
		output: "Print the minimum number of presses. Print `0` if all lamps are already off, or `-1` if they cannot all be turned off.",
		examples: [
			{ input: '1100', output: '1', explanation: 'Pressing the first lamp turns off both lit lamps at once.' },
			{ input: '1010', output: '2', explanation: 'Press the first lamp to get 0110, then the second to get 0000. One press cannot switch off two nonadjacent lamps.' }
		],
		tests: [
			{ input: '00100', output: '-1' }, { input: '00', output: '0' }, { input: '11', output: '1' },
			{ input: '1111', output: '2' }, { input: '1000001', output: '1' }, { input: '101101', output: '2' },
			{ input: '0000000000', output: '0' }, { input: '110110110110110110', output: '6' },
			{ input: '10'.repeat(50_000), output: '50000' }
		],
		hints: ['Pressing the same lamp twice cancels out. Which two presses can affect the first lamp?', 'First decide whether to press the final lamp. With that choice fixed, is there any choice about pressing the first lamp?', 'Work clockwise and check the final lamp at the end. Try both initial decisions and keep the smaller valid count.'],
		rubric: ['Consider both possibilities for the press at the seam.', 'Propagate the forced choices around the ring.', 'Check the final lamp and minimise over valid choices.'],
		sourceRefs: [paperReference(2013, 'Q3(a)')]
	}
];

export const searchSteps: PracticeQuestion[] = [...shortestRoutes, ...enumeration, ...eventsAndConstraints];

export const searchStepIds: Record<string, string[]> = {
	'shortest-routes': shortestRoutes.map(({ id }) => id),
	enumerate: enumeration.map(({ id }) => id),
	'event-and-constraints': eventsAndConstraints.map(({ id }) => id)
};
