import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

export const practice3: PracticeQuestion[] = [
	{
		id: 'one-use-trails', title: 'One stamp per stop',
		unitId: 'enumeration-search', marks: 6, difficulty: 'Stretch',
		adaptive: { skillId: 'enumerate', role: 'application', context: 'simple-hiking-routes' },
		skill: 'Count every route that visits each stop at most once',
		prompt: "Walking trails connect numbered stops in a park. A walker starts at stop `S`, follows trails in either direction and finishes on reaching stop `T`. The walker collects a stamp at each stop, including the start. A card may never have two stamps from the same stop.\n\nHow many different routes are possible? Count routes of every length. Two routes are different if the lists of stops on the cards differ, even if they contain the same stops in a different order.",
		input: "- The first line contains three space-separated integers `N S T`, the number of stops, the start and the finish.\n- The next `N` lines each contain `N` digits with no spaces. In row `i`, digit `j` is `1` if a trail connects stops `i` and `j`, or `0` otherwise. Rows and digits are numbered from 1.",
		output: "Print one integer, the number of routes. Print `0` if the finish cannot be reached.",
		constraints: "- `2 ≤ N ≤ 10` and `1 ≤ S, T ≤ N`. The start and finish are different.\n- The table is symmetric and its diagonal contains only zeroes.",
		hints: [
			'Two walkers may have reached the same stop with different stamps on their cards. Can they always use the same trails next?',
			'Try each unstamped neighbour in turn. When you go back to explore a different choice, restore the card to how it was before that step.'
		],
		rubric: [
			'Start with S already stamped and stop on reaching T',
			'Prevent repeated stops on a route while allowing other routes to share stops',
			'Count routes of every length and distinguish different orders'
		],
		sourceRefs: [paperReference(2016, 'Q3(b)')],
		examples: [
			{
				input: '4 1 4\n0110\n1011\n1101\n0110', output: '4',
				explanation: "The routes are `1 2 4`, `1 3 4`, `1 2 3 4` and `1 3 2 4`. The last two routes collect all four stamps in different orders. The route `1 2 3 2 4` would stamp stop 2 twice."
			},
			{ input: '4 1 4\n0110\n1010\n1100\n0000', output: '0', explanation: 'Stop 4 has no trail to any other stop.' }
		],
		tests: [
			{ input: '2 1 2\n00\n00', output: '0' },
			{ input: '2 2 1\n01\n10', output: '1' },
			{ input: '3 1 3\n011\n101\n110', output: '2' },
			{ input: '5 2 4\n01001\n10000\n00011\n00100\n10100', output: '1' },
			{ input: '6 3 4\n011000\n101000\n110000\n000011\n000101\n000110', output: '0' },
			{ input: '7 5 3\n0100110\n1011011\n0100001\n0100100\n1001000\n1100001\n0110010', output: '11' },
			{ input: '7 1 7\n0110000\n1011000\n1101000\n0110110\n0001011\n0001101\n0000110', output: '16' },
			{ input: '8 8 4\n01110000\n10111110\n11010101\n11101100\n01010111\n01111010\n01001101\n00101010', output: '151' },
			{ input: '10 10 1\n0111111111\n1011111111\n1101111111\n1110111111\n1111011111\n1111101111\n1111110111\n1111111011\n1111111101\n1111111110', output: '109601' }
		]
	},
	{
		id: 'shunting-rounds', title: 'Shunting rounds',
		unitId: 'dynamic-programming', marks: 7, difficulty: 'Stretch',
		adaptive: { skillId: 'count', role: 'application', context: 'exact-move-arrangements' },
		skill: 'Count distinct arrangements after a fixed number of moves',
		prompt: "Four railway sidings stand in a row. Each holds at most two wagons. Read the wagons in each siding from the closed end to the open end. Only the wagon at the open end can leave.\n\nIn one move, take that wagon from a nonempty siding and put it at the open end of the siding immediately to its left or right. The destination must have space. The two outer sidings are not neighbours.\n\nHow many different arrangements can you reach after exactly `K` moves? You may undo a move or revisit an arrangement. You cannot skip a move. Count an arrangement once however many routes reach it. Both the siding and the order of its wagons matter.",
		input: "- The first line contains four space-separated descriptions in order from left to right. A description is `-` for an empty siding or one or two uppercase letters in wagon order.\n- The second line contains the integer `K`.",
		output: "Print one integer, the number of distinct final arrangements. Print `0` if no sequence of `K` moves is possible.",
		constraints: "- There are 1 to 8 wagons. For `N` wagons, the first `N` letters of the alphabet each occur once.\n- `0 ≤ K ≤ 40`. With zero moves the starting arrangement is the only result.",
		hints: [
			'If a wagon moves out and immediately back, in which rounds can the starting arrangement appear?',
			'Keep one set of arrangements for each move count. Deduplicate the destinations for the next round, then use them as its starting points.'
		],
		rubric: [
			'Move only the last wagon to an adjacent siding with room',
			'Merge equal arrangements in the same round and allow them to reappear in later rounds',
			'Count only the final round, including the zero-move and blocked cases'
		],
		sourceRefs: [paperReference(2023, 'Q3(c)')],
		examples: [
			{
				input: 'AB - - -\n2', output: '3',
				explanation: "The first move must give `A B - -`. Next, move `B` back to get `AB - - -`, move it right to get `A - B -`, or move `A` onto the second siding to get `- BA - -`. The starting arrangement counts because two moves can reach it."
			},
			{ input: 'AB CD EF GH\n1', output: '0', explanation: 'All four sidings are full, so the first move is impossible.' }
		],
		tests: [
			{ input: 'A - - -\n0', output: '1' },
			{ input: 'AB CD EF GH\n0', output: '1' },
			{ input: '- A - -\n1', output: '2' },
			{ input: '- - - A\n2', output: '2' },
			{ input: 'A B C D\n2', output: '13' },
			{ input: 'AB CD - -\n3', output: '6' },
			{ input: 'AB CD E F\n7', output: '22' },
			{ input: 'AB C DE F\n12', output: '24' },
			{ input: 'AB CD EF G\n23', output: '2' },
			{ input: 'AB CD EF GH\n40', output: '0' },
			{ input: 'AB - CD -\n40', output: '264' }
		]
	},
	{
		id: 'studio-bookings', title: 'Studio bookings',
		unitId: 'dynamic-programming', marks: 9, difficulty: 'Stretch',
		adaptive: { skillId: 'count', role: 'transfer', context: 'exact-first-choice-bookings' },
		skill: 'Count request lists with a fixed outcome and an exact number of first choices',
		prompt: "A studio has `N` recording slots numbered from 1 to `N`, earliest first. Each slot can hold one crew. All slots start free. Crews 1 through `N` each request one slot, and the studio processes them in crew number order. Several crews may request the same slot.\n\nA crew gets its requested slot if it is free. Otherwise it gets the latest free slot earlier than its request. If there is no such slot, the crew gets no booking. Bookings never change.\n\nYou know the final timetable, in which every crew has a booking. How many lists of requests produce this timetable with exactly `K` crews getting the slot they requested? Lists differ if any crew requests a different slot.",
		input: "- The first line contains two space-separated integers `N K`.\n- The second line contains `N` space-separated crew numbers. The number in position `i` is the crew booked into slot `i`, counting from 1.",
		output: "Print one integer, the exact number of request lists. Print `0` if none qualify.",
		constraints: "- `1 ≤ N ≤ 60` and `0 ≤ K ≤ N`.\n- The timetable contains each crew number from 1 to `N` exactly once.\n- Each request is an integer from 1 to `N`.",
		hints: [
			'When a crew books its assigned slot, which later slots have already been taken? A later free slot would stop the search.',
			'For each crew, how many requests lead to its assigned slot without being a first choice? Each of those requests leaves the same timetable for the next crew.',
			'Track how many lists give each possible number of first choices. Multiply a count by the number of ways to extend it without changing that number.'
		],
		rubric: [
			'Derive the possible requests for each crew from the given timetable',
			'Count each alternative request separately even when its effect is the same',
			'Require exactly K first choices and preserve the full integer count'
		],
		sourceRefs: [paperReference(2022, 'Q3(d)')],
		examples: [
			{
				input: '3 2\n3 2 1', output: '3',
				explanation: "Crew 1 must request slot 3. If crew 2 requests slot 2, crew 3 can request 2 or 3 and fall back to slot 1. If crew 2 requests slot 3, it falls back to 2 and crew 3 must request 1. The lists in crew order are `3 2 2`, `3 2 3` and `3 3 1`."
			},
			{ input: '3 2\n1 2 3', output: '0', explanation: 'Every crew has to request its own slot here. All later slots are still free when it books.' }
		],
		tests: [
			{ input: '1 0\n1', output: '0' },
			{ input: '1 1\n1', output: '1' },
			{ input: '4 1\n4 3 2 1', output: '6' },
			{ input: '4 3\n3 1 4 2', output: '2' },
			{ input: '5 5\n2 4 5 1 3', output: '1' },
			{ input: '5 2\n4 2 5 3 1', output: '2' },
			{ input: '6 4\n5 2 1 6 4 3', output: '13' },
			{ input: '7 0\n7 6 5 4 3 2 1', output: '0' },
			{ input: '10 3\n10 6 8 1 5 4 9 7 3 2', output: '0' },
			{
				input: '60 22\n60 59 58 57 56 55 54 53 52 51 50 49 48 47 46 45 44 43 42 41 40 39 38 37 36 35 34 33 32 31 30 29 28 27 26 25 24 23 22 21 20 19 18 17 16 15 14 13 12 11 10 9 8 7 6 5 4 3 2 1',
				output: '4533363413802585060568537458067343491357772111860636568295936043206400'
			}
		]
	},
	{
		id: 'signal-book-ends', title: 'First and last signals',
		unitId: 'greedy-ranking', marks: 7, difficulty: 'Stretch',
		adaptive: { skillId: 'rank', role: 'application', context: 'flag-colour-completions' },
		skill: 'Find both ends of an ordered list with a fixed beginning',
		prompt: "A harbour signal is a row of flags that fills exactly `L` units of rope. Each flag has a letter, a colour and a width. There are unlimited copies of each type.\n\n- `A` is red and 2 units wide.\n- `B` is red and 3 units wide.\n- `C` is yellow and 5 units wide.\n- `D` is blue and 7 units wide.\n\nNeighbouring flags must have different colours. This rule applies to the entire signal, including any flags already in place.\n\nA signal book lists the rows by their letters from left to right. At the first different letter, the earlier letter in the alphabet comes first. Find the first and last valid signals that begin with the given row of flags.",
		input: "One line contains an integer `L` and a string `P`, separated by a space. `P` gives the flags already in place at the left end, or `-` if the rope is empty.",
		output: "Print the first complete signal on one line and the last on the next, as letters with no spaces. If there is only one signal, print it twice. If there is no valid signal, print just `NONE` on one line.",
		constraints: "- `1 ≤ L ≤ 160`.\n- `P` is `-` or 1 to 40 letters from `A`, `B`, `C` and `D`. It may already break a rule or exceed the rope length.",
		hints: [
			'Some flags fit in the space left but make it impossible to fill the rest. How can you tell whether a choice has a valid continuation?',
			'Once the fixed flags have been checked, only the remaining width and previous colour affect the possible endings. Try feasible next letters in each direction.'
		],
		rubric: [
			'Include the fixed flags in the width and colour checks',
			'Reject choices that cannot lead to an exact fit',
			'Return complete signals in alphabetical order, including the one-signal and empty cases'
		],
		sourceRefs: [paperReference(2024, 'Q3(b)')],
		examples: [
			{
				input: '14 A', output: 'ACAC\nADC',
				explanation: "The red `A` leaves 12 units. The only rows that fit are `ACAC`, `ACD` and `ADC`, in that order. The first two differ at their third letter, where `A` comes before `D`."
			},
			{ input: '13 A', output: 'NONE', explanation: "After `A` there are 11 units left. Starting with `AC` leaves 6 units and starting with `AD` leaves 4. Neither gap can be filled legally." }
		],
		tests: [
			{ input: '1 -', output: 'NONE' },
			{ input: '5 -', output: 'C\nC' },
			{ input: '9 -', output: 'ACA\nDA' },
			{ input: '7 AC', output: 'AC\nAC' },
			{ input: '12 AB', output: 'NONE' },
			{ input: '24 DD', output: 'NONE' },
			{ input: '10 A', output: 'ACB\nACB' },
			{ input: '20 BC', output: 'BCADB\nBCDC' },
			{ input: '21 ACB', output: 'NONE' },
			{ input: '6 DC', output: 'NONE' },
			{ input: '145 ACACACACACACACACACACACACACACACACACACACAC', output: 'NONE' },
			{ input: '160 -', output: 'ACACACACACACACACACACACACACACACACACACACACACBDB\nDCDCDCDCDCDCDCDCDCDCDCDCDAD' }
		]
	},
	{
		id: 'neighbouring-fanfares', title: 'Neighbouring fanfares',
		unitId: 'greedy-ranking', marks: 10, difficulty: 'Stretch',
		adaptive: { skillId: 'rank', role: 'transfer', context: 'adjacent-duration-sequences' },
		skill: 'Find the largest change in length between consecutive entries and count ties',
		prompt: "A fanfare is a sequence of calls written as uppercase letters. The first `M` letters of the alphabet are available. Each call takes a fixed number of beats. Different letters are distinct calls even when their durations agree. A letter may be used repeatedly, but never twice in a row.\n\nA catalogue lists all fanfares lasting exactly `T` beats in alphabetical order. At the first different letter, the earlier letter in the alphabet comes first.\n\nFor each pair of consecutive entries in the catalogue, take the absolute difference between their numbers of calls. Find the largest such difference and count how many consecutive pairs attain it. Do not pair the last entry with the first.",
		input: "- The first line contains two space-separated integers `M T`.\n- The second line contains `M` space-separated integers, the durations in beats of `A`, `B` and so on in alphabetical order.",
		output: "Print two integers on one line separated by a space, the largest difference followed by the exact number of pairs attaining it. If there are fewer than two entries, print `0 0`.",
		constraints: "- `1 ≤ M ≤ 8` and `1 ≤ T ≤ 120`.\n- Each duration is an integer from 1 to 20 inclusive.",
		hints: [
			'All fanfares with the same first letter stay together. Which two entries become neighbours when one nonempty group follows another?',
			'What would you need to know about each group to compare its internal differences with those at its ends? Adding a common first letter increases both lengths by one.',
			'Reuse results for the same remaining beats and previous letter. A single entry has no pairs, whereas a group with several equal-length entries has a pair at every join.'
		],
		rubric: [
			'Require exactly T beats and exclude identical neighbouring calls',
			'Count consecutive pairs within groups and across consecutive nonempty groups',
			'Combine tied maxima accurately, even when the largest difference is zero'
		],
		sourceRefs: [paperReference(2024, 'Q3(d)')],
		examples: [
			{
				input: '3 5\n1 2 4', output: '1 2',
				explanation: "The complete list is `AC`, `BAB`, `CA`. Their durations are `1 + 4`, `2 + 1 + 2` and `4 + 1` beats. Their numbers of calls are 2, 3 and 2, so both consecutive pairs have difference 1."
			},
			{ input: '3 3\n1 2 4', output: '0 1', explanation: "The only fanfares are `AB` and `BA`. They have equal length, so the one pair has difference 0." }
		],
		tests: [
			{ input: '1 1\n1', output: '0 0' },
			{ input: '1 2\n1', output: '0 0' },
			{ input: '2 5\n2 2', output: '0 0' },
			{ input: '3 4\n1 2 4', output: '2 1' },
			{ input: '3 6\n1 2 3', output: '1 3' },
			{ input: '4 9\n1 2 2 3', output: '2 2' },
			{ input: '5 22\n7 1 20 8 2', output: '8 1' },
			{ input: '3 35\n1 1 2', output: '11 2' },
			{ input: '8 120\n1 8 7 12 3 20 4 1', output: '25 3' },
			{ input: '8 120\n1 1 1 1 1 1 1 1', output: '0 294955669702113458340477505615054152721932731744113769041463541058203261071219928301280737938223625143' }
		]
	},
	{
		id: 'beacon-differences', title: 'Beacon differences',
		unitId: 'dynamic-programming', marks: 10, difficulty: 'Stretch',
		adaptive: { skillId: 'bounded-counts', role: 'transfer', context: 'fixed-width-neighbour-differences' },
		skill: 'Compare consecutive digit strings with a fixed number of changed positions',
		prompt: "A beacon records its brightness at `N` successive moments as a string of digits. There are `B` brightness levels, numbered from 0 to `B − 1`. A record can begin with zero. A rise occurs when a digit is strictly greater than the digit immediately to its left. Equal neighbours do not make a rise.\n\nKeep only records with exactly one rise. List these records in order, with the smaller digit first at the first position where two records differ.\n\nCompare each record with the next one in this list. How many consecutive pairs differ in exactly `K` positions? The last record has no successor.",
		input: "One line contains three space-separated integers `B N K`, the number of brightness levels, the record length and the required number of differing positions.",
		output: "Print one integer, the exact number of qualifying pairs. Print `0` if the list contains fewer than two records or no pair qualifies.",
		constraints: "- `2 ≤ B ≤ 10`\n- `1 ≤ N ≤ 100`\n- `0 ≤ K ≤ N`",
		hints: [
			'Which facts about the digits already placed decide whether a remaining string can complete the record?',
			'Group possible endings by their first digit. For each nonempty group, keep its first and last valid endings and the count of qualifying pairs inside it. Compare the touching ends of consecutive nonempty groups.',
			'A shared prefix contributes zero differences. If you track agreements instead, each shared digit has already used one of the required agreements.'
		],
		rubric: [
			'Keep leading zeroes and require exactly one strict rise',
			'Compare only consecutive valid records, even across gaps in the possible next digits',
			'Include differences at the join and within the remaining positions, and return an exact count'
		],
		sourceRefs: [paperReference(2026, 'Q3(d)')],
		examples: [
			{
				input: '2 3 2', output: '2',
				explanation: "The records are `001`, `010`, `011`, `101`. The first pair differs in positions 2 and 3, the middle pair only in position 3, and the last pair in positions 1 and 2. Two pairs differ in exactly two positions."
			},
			{ input: '2 2 1', output: '0', explanation: "Only `01` has a rise. It has no next record to compare with." }
		],
		tests: [
			{ input: '2 1 1', output: '0' },
			{ input: '3 2 0', output: '0' },
			{ input: '3 2 2', output: '0' },
			{ input: '3 2 1', output: '2' },
			{ input: '2 4 4', output: '0' },
			{ input: '4 5 3', output: '38' },
			{ input: '5 7 2', output: '1485' },
			{ input: '7 20 15', output: '10864' },
			{ input: '10 100 99', output: '90' },
			{ input: '10 100 100', output: '9' },
			{ input: '10 100 1', output: '4245956537634894639475' },
			{ input: '10 100 8', output: '38601230823907151400' }
		]
	}
];
