import type { PracticeQuestion } from '../types';

// Original Round One practice. Each pair changes the setting and the input contract.
export const pilots: PracticeQuestion[] = [
	{
		id: 'till-readings', title: 'Till readings',
		unitId: 'integer-arithmetic', marks: 4, difficulty: 'Core',
		adaptive: { skillId: 'simultaneous-updates', role: 'check', context: 'signed-till-balances' },
		skill: 'Recover readings on either side of a known amount',
		prompt: 'A shop records the amount of money in its till at regular intervals. Each reading is a whole number of pence from 0 to 9999 inclusive.\n\nOnly one reading survives, but the shop also recorded every change. A change is the next reading minus the previous reading. A positive change means money went in, a negative change means money came out, and zero means the amount stayed the same.\n\nRecover all the readings, or report that the records are impossible.',
		input: '- The first line contains three space-separated integers `N P A`. There were `N` readings, numbered from 1 in time order. Reading `P` was `A` pence.\n- The second line contains `N − 1` space-separated integers in time order. The first is the change from reading 1 to reading 2.',
		output: 'Print all `N` readings in time order on one line, separated by spaces. If any reading would be outside the allowed range, print `IMPOSSIBLE` instead.',
		constraints: '- `2 ≤ N ≤ 50`, `1 ≤ P ≤ N` and `0 ≤ A ≤ 9999`.\n- Each change is between −9999 and 9999 inclusive.',
		hints: [
			'If the till lost 3 pence and now holds 26 pence, how much did it hold before?',
			'Starting at the surviving reading, add each change as you move right. Moving left undoes a change, so subtract it.'
		],
		rubric: [
			'Place the surviving reading at the given one-based position',
			'Recover the earlier and later amounts in the correct order',
			'Check the bounds at every reading, including the ones in the middle'
		],
		sourceRefs: [],
		examples: [
			{ input: '5 3 26\n7 -3 0 10', output: '22 29 26 26 36', explanation: 'The third reading was 26. The change of −3 brought the till down from 29, after a rise of 7 from 22. The last two changes leave 26 and then 36.' },
			{ input: '3 2 4\n5 1', output: 'IMPOSSIBLE', explanation: 'A rise of 5 to reach 4 would mean the first reading was −1.' }
		],
		tests: [
			{ input: '2 1 0\n9999', output: '0 9999' },
			{ input: '2 2 0\n-9999', output: '9999 0' },
			{ input: '4 4 19\n-1 3 -6', output: '23 22 25 19' },
			{ input: '4 1 9\n-9 6 -7', output: 'IMPOSSIBLE' },
			{ input: '5 3 9999\n5 -1 -5 0', output: 'IMPOSSIBLE' },
			{ input: '5 2 0\n-2 9999 1 -1', output: 'IMPOSSIBLE' },
			{ input: '6 4 82\n0 3 -5 -8 14', output: '84 84 87 82 74 88' },
			{ input: '6 3 24\n-23 25 0 -1 1', output: 'IMPOSSIBLE' },
			{ input: '7 5 100\n-200 300 -100 0 1 -2', output: 'IMPOSSIBLE' },
			{ input: '50 24 0\n' + Array(49).fill(0).join(' '), output: Array(50).fill(0).join(' ') }
		]
	},
	{
		id: 'strip-scanner', title: 'Strip scanner',
		unitId: 'strings-digits', marks: 6, difficulty: 'Stretch',
		adaptive: { skillId: 'simultaneous-updates', role: 'transfer', context: 'decimal-strip-scanner' },
		skill: 'Find all possible digit strips from overlapping readings',
		prompt: 'A strip carries a row of digits. For every pair of neighbouring digits, a scanner records the last digit of their sum. It reads from left to right and moves one place at a time. For example, `819` gives `90` because 8 + 1 is 9 and 1 + 9 is 10.\n\nSome digits on the strip have faded since it was scanned. Find every possible original strip that agrees with both the scanner and the digits you can still see.',
		input: '- The first line is the scanner reading, a string of decimal digits.\n- The second line shows the strip. Each character is a visible decimal digit or `?` for one faded digit. Neither line contains spaces.',
		output: 'Print each possible strip on a separate line, in increasing numerical order. Keep all leading zeroes. If there is no possible strip, print `NONE`.',
		constraints: 'The strip has between 2 and 100 digits inclusive. The scanner reading has one fewer digit. Any number of digits may have faded, including all or none.',
		hints: [
			'If the next reading is 2 and the first digit of the pair is 5, which digit can follow it?',
			'Try each possible first digit. Each sum then determines the next digit. Discard a strip as soon as a visible digit disagrees.'
		],
		rubric: [
			'Use all overlapping pairs and allow sums greater than 9',
			'Check every visible position, including both ends',
			'List every valid row once, preserving its width and order'
		],
		sourceRefs: [],
		examples: [
			{ input: '572\n?2??', output: '3257', explanation: 'On `3257` the three sums are 5, 7 and 12. No other strip with a 2 in the second position gives these readings.' },
			{ input: '0\n??', output: '00\n19\n28\n37\n46\n55\n64\n73\n82\n91', explanation: 'Both digits have faded. A sum of 0 or 10 gives the required reading.' }
		],
		tests: [
			{ input: '9\n09', output: '09' },
			{ input: '1\n99', output: 'NONE' },
			{ input: '0101\n????2', output: '00192' },
			{ input: '12345\n???6?3', output: 'NONE' },
			{ input: '987654321\n?8???6???4', output: '1807968574' },
			{ input: '05349\n??7??2', output: 'NONE' },
			{ input: '5001\n5????', output: '50001' },
			{ input: '7852\n?????', output: '07148\n16239\n25320\n34411\n43502\n52693\n61784\n70875\n89966\n98057' },
			{ input: '20\n?0?', output: '200' },
			{ input: '9'.repeat(99) + '\n' + '?'.repeat(49) + '9' + '?'.repeat(50), output: '09'.repeat(50) }
		]
	},
	{
		id: 'corner-flags', title: 'Corner flags',
		unitId: 'state-simulation', marks: 5, difficulty: 'Core',
		adaptive: { skillId: 'grid-rules', role: 'check', context: 'diamond-flag-patterns' },
		skill: 'Score every pattern completed by a single placement',
		prompt: 'Each square on a rectangular board is empty or holds a red or blue flag. Four flags of the same colour form a diamond if they are immediately above, below, left and right of one square. All four flags must be on the board. The centre square can be empty or hold either colour.\n\nPlace one flag on the marked square. How many new diamonds does it complete? Diamonds may share flags. A diamond already on the board scores nothing.',
		input: '- The first line contains the height `H`, the width `W` and the colour of the new flag (`R` or `B`), separated by spaces.\n- Each of the next `H` lines contains `W` characters with no spaces. `R` and `B` mark flags, `.` marks an empty square and `?` marks the empty square for the new flag.',
		output: 'Print one integer, the number of new diamonds.',
		constraints: '`1 ≤ H, W ≤ 50`. There is exactly one `?`.',
		hints: [
			'Which squares could be the centre of a diamond that uses the new flag?',
			'For each possible centre, check the four neighbouring squares. The colour at the centre does not matter.'
		],
		rubric: [
			'Count only diamonds whose four flags include the new placement',
			'Check all orientations and reject patterns crossing an edge',
			'Require all four flags to match and ignore the centre'
		],
		sourceRefs: [],
		examples: [
			{ input: '5 5 R\n..R..\n.R.R.\n..?.R\n...R.\n.....', output: '2', explanation: 'The red flag completes one diamond centred above it and one centred to its right. Both diamonds also use the flag in row 2, column 4.' },
			{ input: '3 3 B\n.B.\nB?B\n.B.', output: '0', explanation: 'The blue diamond already existed. Filling its centre adds no new diamond.' }
		],
		tests: [
			{ input: '1 1 B\n?', output: '0' },
			{ input: '1 5 R\nRR?RR', output: '0' },
			{ input: '3 3 B\n.?.\nBRB\n.B.', output: '1' },
			{ input: '3 3 R\n.B.\nR.?\n.R.', output: '0' },
			{ input: '3 3 B\n.B.\n?.B\n.B.', output: '1' },
			{ input: '4 4 R\nRRRR\nRRRR\nRRRR\n?RRR', output: '0' },
			{ input: '5 5 B\n..B..\n.B.B.\nB.?.B\n.B.B.\n..B..', output: '4' },
			{ input: '5 6 R\n..R...\n.R.R..\nR.?.B.\n.R.R..\n..R...', output: '3' },
			{ input: '50 50 R\n' + 'R'.repeat(48) + '?R\n' + Array(49).fill('R'.repeat(50)).join('\n'), output: '1' }
		]
	},
	{
		id: 'jetty-repairs', title: 'Jetty repairs',
		unitId: 'state-simulation', marks: 8, difficulty: 'Stretch',
		adaptive: { skillId: 'grid-rules', role: 'transfer', context: 'changing-shoreline' },
		skill: 'Recount connected sections, enclosed water and exposed sides after each change',
		prompt: 'A floating jetty is built of square platforms. Each square on a map contains a platform or water. Beyond all four edges of the map is open sea.\n\n- Platforms sharing a side are connected. A section is a group of platforms connected to each other by a chain of such links. Count each whole group once.\n- Water can flow between squares sharing a side. A water square is trapped if it has no route through water to the open sea. A water square at the edge of the map always has a route out.\n- A platform side faces the sea if it touches open sea or water that is not trapped.\n\nCorner contact never counts. Each repair removes a platform if one is present, or adds one if the square is water. After each repair, report the number of sections, the number of trapped water squares and the number of platform sides facing the sea.',
		input: '- The first line contains three space-separated integers `H W K`, the height, width and number of repairs.\n- Each of the next `H` lines contains `W` characters. `#` is a platform and `.` is water.\n- Each of the last `K` lines gives the row and column of one repair, separated by a space. Rows are numbered from 1 at the top, columns from 1 at the left.',
		output: 'Print one line after each repair, in order. Give three space-separated integers on each line, in the order sections, trapped water squares, sides facing the sea. With no platforms, print `0 0 0`.',
		constraints: '`1 ≤ H, W ≤ 30` and `1 ≤ K ≤ 40`. Every repair is within the map. The same square may be changed more than once.',
		hints: [
			'Can removing a single platform turn one section into four? Reconsider connections after every repair.',
			'Surround the map with one extra row and column of water on every side. Which squares of water can you reach from that frame?',
			'For each platform, count one side for every neighbour reached from the sea. Count platform groups separately.'
		],
		rubric: [
			'Apply repairs in sequence and recount groups after joins and splits',
			'Separate trapped water from water connected to any map edge by side steps',
			'Count sides touching the open sea and exclude the walls of enclosed pools'
		],
		sourceRefs: [],
		examples: [
			{ input: '3 3 3\n#.#\n#.#\n###\n1 2\n1 1\n1 2', output: '1 1 12\n1 1 12\n1 0 14', explanation: 'The first repair closes a ring with 12 outer sides. Removing its top left corner leaves the centre trapped because water cannot flow diagonally. Removing the next platform lets the sea reach the centre. The six remaining platforms form one section with 14 exposed sides.' },
			{ input: '1 3 2\n###\n1 2\n1 2', output: '2 0 8\n1 0 8', explanation: 'Removing the middle platform leaves two separate squares. Restoring it joins them. Both shapes have eight sides touching the sea.' }
		],
		tests: [
			{ input: '1 1 3\n.\n1 1\n1 1\n1 1', output: '1 0 4\n0 0 0\n1 0 4' },
			{ input: '5 1 3\n#\n.\n#\n.\n#\n2 1\n4 1\n3 1', output: '2 0 12\n1 0 12\n2 0 12' },
			{ input: '2 2 4\n..\n..\n1 1\n2 2\n2 1\n1 2', output: '1 0 4\n2 0 8\n1 0 8\n1 0 8' },
			{ input: '3 3 4\n###\n#.#\n###\n1 1\n3 3\n2 2\n1 2', output: '1 1 12\n2 1 12\n1 0 12\n1 0 12' },
			{ input: '4 7 5\n#######\n#..#..#\n#..#..#\n#######\n2 4\n1 4\n1 3\n2 4\n1 3', output: '1 9 22\n1 0 38\n1 0 36\n1 4 30\n1 8 24' },
			{ input: '5 5 4\n#####\n#...#\n#.#.#\n#...#\n#####\n2 3\n1 3\n2 3\n1 3', output: '1 7 20\n2 7 22\n2 0 36\n2 8 20' },
			{ input: '3 3 4\n.#.\n###\n.#.\n2 2\n3 1\n2 2\n2 3', output: '4 1 12\n3 1 12\n1 0 12\n1 0 10' },
			{ input: '4 7 5\n##.#...\n#.###..\n..#.#.#\n#..##..\n1 3\n3 3\n4 3\n4 4\n2 5', output: '3 1 28\n3 0 30\n3 0 32\n4 0 32\n5 0 32' },
			{ input: '30 30 40\n' + ('#'.repeat(30) + '\n').repeat(30) + Array(40).fill('15 16').join('\n'), output: Array(20).fill('1 1 120\n1 0 120').join('\n') }
		]
	},
	{
		id: 'festival-passes', title: 'Festival passes',
		unitId: 'grid-graphs', marks: 5, difficulty: 'Core',
		adaptive: { skillId: 'shortest-routes', role: 'check', context: 'festival-deliveries' },
		skill: 'Find every venue first supplied on a particular day',
		prompt: 'Several festival venues receive passes on day 0. Each morning, every venue that already has passes sends copies to all the venues on its delivery list. The copies arrive that evening, so the recipients can send them on from the next morning. Deliveries go only in the listed direction.\n\nWhich venues receive passes for the first time on day `D`? A venue receiving several deliveries on the same day counts just once.',
		input: '- The first line contains four space-separated integers `N M S D`, the number of venues, number of delivery links, number of venues supplied on day 0 and day to report.\n- The second line lists the `S` starting venues, separated by spaces.\n- Each of the next `M` lines contains two space-separated venue numbers `A B`. Venue `A` sends copies to `B`.',
		output: 'Print the venue numbers in increasing order on one line, separated by spaces. If no venue first receives passes on day `D`, print `NONE`.',
		constraints: '- `1 ≤ N ≤ 100`, `0 ≤ M ≤ 500`, `1 ≤ S ≤ N` and `0 ≤ D ≤ 100`. Venues are numbered from 1 to `N`.\n- Starting venues are distinct. Each delivery link joins different venues and occurs at most once. The reverse link may also be present.',
		hints: [
			'What day should you record for a venue that receives passes from two senders on different days?',
			'Start with all day 0 venues together. Record the day for each new venue before moving on to the next day.'
		],
		rubric: [
			'Start at every supplied venue on day zero and follow directed links',
			'Exclude late deliveries to venues already supplied',
			'Return all first arrivals on the requested day once, in numerical order'
		],
		sourceRefs: [],
		examples: [
			{ input: '6 6 2 2\n1 5\n1 2\n5 3\n2 3\n3 4\n2 4\n4 6', output: '4', explanation: 'On day 1, venues 2 and 3 receive passes. Both send copies to venue 4 on day 2. Venue 3 receives another copy from venue 2, but it already had passes. Venue 6 must wait until day 3.' },
			{ input: '3 2 1 2\n1\n1 2\n2 1', output: 'NONE', explanation: 'The copies sent back to venue 1 on day 2 arrive two days after its first passes.' }
		],
		tests: [
			{ input: '1 0 1 0\n1', output: '1' },
			{ input: '4 0 2 1\n1 2', output: 'NONE' },
			{ input: '7 3 3 0\n5 7 1\n1 2\n5 3\n2 7', output: '1 5 7' },
			{ input: '5 5 2 1\n3 4\n1 3\n3 4\n3 5\n4 5\n4 2', output: '2 5' },
			{ input: '5 4 1 2\n5\n1 5\n2 1\n5 4\n4 3', output: '3' },
			{ input: '10 6 1 2\n4\n4 7\n7 10\n7 2\n4 2\n7 9\n7 3', output: '3 9 10' },
			{ input: '5 5 2 3\n4 1\n1 2\n2 3\n3 5\n4 3\n3 4', output: 'NONE' },
			{ input: '4 4 1 100\n3\n1 2\n2 3\n3 4\n4 1', output: 'NONE' },
			{ input: '100 500 1 2\n1\n' + Array.from({ length: 500 }, (_, i) => (1 + Math.floor(i / 5)) + ' ' + ((Math.floor(i / 5) + i % 5 + 1) % 100 + 1)).join('\n'), output: '7 8 9 10 11' },
			{ input: '100 99 1 99\n1\n' + Array.from({ length: 99 }, (_, i) => (i + 1) + ' ' + (i + 2)).join('\n'), output: '100' }
		]
	},
	{
		id: 'orbital-console', title: 'Orbital console',
		unitId: 'grid-graphs', marks: 8, difficulty: 'Stretch',
		adaptive: { skillId: 'shortest-routes', role: 'transfer', context: 'orbital-button-sequences' },
		skill: 'Separate exact reachability, first arrivals and shortest button sequences',
		prompt: 'A console displays a number from 0 to `N − 1`. It starts at `S`. Each press of a button changes the display according to one rule.\n\n- `A` adds 1, wrapping from `N − 1` to 0.\n- `B` subtracts 1, wrapping from 0 to `N − 1`.\n- `C` doubles the number and takes the remainder on division by `N`.\n\nA press counts even if the display stays the same. You may revisit any number. Find all the numbers that can appear after exactly `K` presses, then those whose minimum number of presses is `K`.\n\nSeparately, how many different shortest button sequences take the display from `S` to `T`? There is no limit of `K` for this part. Different buttons count as different choices, even when they have the same effect. If `S` equals `T`, the empty sequence is the one shortest sequence.',
		input: 'One line contains four space-separated integers `N S K T`, the number of possible displays, starting number, press count and target.',
		output: 'Print three lines.\n\n1. All numbers possible after exactly `K` presses.\n2. All numbers first reachable in `K` presses.\n3. The exact number of shortest button sequences to `T`.\n\nOn each of the first two lines list each number once in increasing order, separated by spaces. Print `NONE` for an empty list.',
		constraints: '`2 ≤ N ≤ 100`, `0 ≤ S, T < N` and `0 ≤ K ≤ 100`.',
		hints: [
			'After pressing A and then B the starting number is possible again. Is this the first time it was possible?',
			'Keep the set of possible displays after each press separately from the first press count for each display.',
			'When two buttons both reach a number in the fewest presses, both contribute to its sequence count. Include every predecessor that reaches it in that many presses.'
		],
		rubric: [
			'Allow previously seen displays to return after exactly K presses',
			'List only displays whose earliest occurrence is at K on the second line',
			'Count each shortest sequence of named buttons, preserving equal effects and equal-length alternatives'
		],
		sourceRefs: [],
		examples: [
			{ input: '10 1 2 5', output: '0 1 3 4 9\n3 4 9\n2', explanation: 'One press gives 0 or 2. From 0 the next display can be 1, 9 or 0. From 2 it can be 3, 1 or 4. Both 0 and 1 were possible earlier. The shortest sequences to 5 are `ACA` and `CCA`, each passing through 2 and 4.' },
			{ input: '5 2 0 2', output: '2\n2\n1', explanation: 'With no presses the only display is 2. It is also the target, so the empty sequence suffices.' }
		],
		tests: [
			{ input: '2 1 1 0', output: '0\n0\n3' },
			{ input: '8 1 1 2', output: '0 2\n0 2\n2' },
			{ input: '21 19 2 13', output: '0 13 15 16 17 18 19\n0 13 15 16\n1' },
			{ input: '7 3 15 4', output: '0 1 2 3 4 5 6\nNONE\n1' },
			{ input: '26 22 3 7', output: '6 8 9 11 12 14 15 16 17 18 19 20 21 22 23 25\n6 8 9 11 12 14 15 25\n2' },
			{ input: '8 7 4 3', output: '0 1 2 3 4 5 6 7\nNONE\n2' },
			{ input: '10 0 0 3', output: '0\n0\n2' },
			{ input: '11 4 3 5', output: '0 1 3 4 5 6 7 8 9 10\n0 1\n1' },
			{ input: '13 1 2 4', output: '0 1 3 4 12\n3 4 12\n2' },
			{ input: '10 1 4 7', output: '0 1 2 3 4 5 6 7 8 9\n7\n6' },
			{ input: '12 8 3 8', output: '0 1 2 3 4 5 6 7 8 9 10 11\n0 1 11\n1' },
			{ input: '100 99 100 53', output: Array.from({ length: 100 }, (_, i) => i).join(' ') + '\nNONE\n2' }
		]
	}
];
