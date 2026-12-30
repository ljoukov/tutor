import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

export const practice1: PracticeQuestion[] = [
	{
		id: 'tile-frontier', title: 'Tile frontier', unitId: 'integer-arithmetic',
		marks: 8, difficulty: 'Stretch', skill: 'Compare complete addresses across nested grid boundaries',
		adaptive: { skillId: 'integer-rules', role: 'transfer', context: 'disjoint-tile-addresses' },
		prompt: "Divide a square into `B` rows of `B` equal squares. Label them with the first $B^2$ uppercase letters, reading each row from left to right, starting at the top. Repeat this division inside every new square, starting the letters again at `A` each time.\n\nAfter `D` divisions the smallest squares are tiles. Each tile’s address lists the letters on its path from the largest subdivision to the smallest. For `B = 2` and `D = 2` the addresses are\n\n```text\nAA AB BA BB\nAC AD BC BD\nCA CB DA DB\nCC CD DC DD\n```\n\nTwo tiles are compatible if they share an edge and their addresses have no letter in common. A shared letter rules out a pair even if it appears in different positions. Opposite edges of the board do not touch.\n\nCount the tiles with at least one compatible neighbour. How many of those tiles have at least two compatible neighbours?",
		input: "One line contains two space-separated integers `B D`, the number of squares per side in each division and the number of divisions.",
		output: "Print two space-separated integers on one line. Give the count for at least one neighbour first, then the count for at least two. Count a tile at most once in each total.",
		constraints: "2 ≤ B ≤ 4 and 1 ≤ D ≤ 6. The board has $B^D$ tiles along each side.",
		examples: [
			{
				input: '2 2', output: '4 4',
				explanation: "In the diagram, `AD` touches both `BC` and `CB`. Each of those also touches `DA`. These four tiles each have two compatible neighbours. No other pair qualifies. For instance, `AB` and `BA` share both letters."
			},
			{
				input: '3 2', output: '32 16',
				explanation: 'There are 24 compatible pairs in this 9 × 9 grid. Each of the four crossings between large squares has four tiles with two compatible neighbours. The other 16 tiles in the pairs each have just one, giving 32 tiles in all.'
			}
		],
		tests: [
			{ input: '2 1', output: '4 4' },
			{ input: '2 6', output: '4 4' },
			{ input: '3 1', output: '9 9' },
			{ input: '3 4', output: '176 16' },
			{ input: '3 6', output: '752 16' },
			{ input: '4 1', output: '16 16' },
			{ input: '4 3', output: '508 36' },
			{ input: '4 6', output: '24124 36' }
		],
		hints: [
			'What letter must two tiles have in common if they belong to the same square of the first division?',
			'Across each internal edge of the first division, examine pairs of neighbouring tiles. The base-B digits of their row and column numbers give the smaller squares they occupy.',
			'Visit each pair once. When the two sets of letters are disjoint, add a neighbour to the tally for each endpoint.'
		],
		rubric: ['Find all eligible horizontal and vertical pairs', 'Compare letters across all levels', 'Count both endpoints and distinguish the two thresholds'],
		sourceRefs: [paperReference(2026, 'Q1(c)')]
	},
	{
		id: 'prefix-parades', title: 'Parade leaders', unitId: 'strings-digits',
		marks: 8, difficulty: 'Stretch', skill: 'Count arrangements with prescribed ends under repeated reversal',
		adaptive: { skillId: 'digits-and-symbols', role: 'transfer', context: 'parade-leaders' },
		prompt: "A parade has `N` marchers, numbered 1 through `N`, each appearing once. The following rules decide whether a row of marchers is valid.\n\n- A single marcher forms a valid row.\n- A longer row is valid if you can cut it into two nonempty groups so that every number in the left group is smaller than every number in the right group, and reversing each group separately gives two valid rows. Keep the original numbers throughout.\n\nFor example, `1 3 2` is valid. Cut after `1` and reverse the two groups to get `1` and `2 3`, which are both valid.\n\nCount the different valid parades with a specified first marcher. The last marcher may also be specified. Count each order just once.",
		input: "One line contains three space-separated integers `N A B`. Marcher `A` must be first. If `B` is positive, marcher `B` must be last. A value of `0` for `B` leaves the last position unrestricted.",
		output: "Print the exact number of valid orders on one line. Print `0` if none satisfy the requirements.",
		constraints: "1 ≤ N ≤ 50, 1 ≤ A ≤ N and 0 ≤ B ≤ N. When N = 1 the single marcher is both first and last.",
		examples: [
			{
				input: '4 2 0', output: '2',
				explanation: "A cut after the first marcher would leave the smaller number `1` on the right. The valid orders are `2 1 | 4 3` and `2 3 1 | 4`, with a bar at each cut. Reversing the groups gives `1 2` and `3 4` in the first case, then `1 3 2` and `4` in the second."
			},
			{
				input: '4 2 3', output: '1',
				explanation: "Of the two orders starting with `2`, only `2 1 4 3` ends with `3`."
			}
		],
		tests: [
			{ input: '1 1 1', output: '1' },
			{ input: '1 1 0', output: '1' },
			{ input: '2 1 1', output: '0' },
			{ input: '2 1 2', output: '1' },
			{ input: '3 3 0', output: '0' },
			{ input: '7 3 0', output: '18' },
			{ input: '7 3 5', output: '4' },
			{ input: '12 1 12', output: '0' },
			{ input: '14 4 9', output: '2367' },
			{ input: '32 8 25', output: '3961788857528' },
			{ input: '50 1 0', output: '131327898242169365477991900' },
			{ input: '50 18 48', output: '177599512433896957166700' }
		],
		hints: [
			'A cut after k marchers forces the left group to contain precisely the k smallest numbers. Which end of that group must contain A after reversal?',
			'In a reversed valid group of length at least two, the first number exceeds the last. Could there be another valid cut inside that group?',
			'Count shorter rows by length and the required ranks at their ends. Allow either end to be unrestricted. Multiply independent counts at a cut and save results for repeated requests.'
		],
		rubric: ['Respect the order and reversal rules at every cut', 'Transfer endpoint requirements into each smaller group', 'Count each valid order once using exact integers'],
		sourceRefs: [paperReference(2021, 'Q1(b)'), paperReference(2021, 'Q1(c)')]
	},
	{
		id: 'first-stream-match', title: 'First stream match', unitId: 'strings-digits',
		marks: 9, difficulty: 'Stretch', skill: 'Recover consecutive integers from a partial decimal pattern',
		adaptive: { skillId: 'digits-and-symbols', role: 'transfer', context: 'decimal-stream-alignment' },
		prompt: "Write the positive integers in decimal, starting at 1, with no leading zeroes or separators. The stream begins `1234567891011121314…`. Number its digits from 1.\n\nFind the earliest occurrence of a target string of consecutive digits. It can start or end partway through an integer. Also count how many different integers supply at least one digit of this earliest occurrence.",
		input: "One line contains the target digit string.",
		output: "Print two space-separated integers on one line, the starting position of the earliest occurrence followed by the number of integers that supply its digits.",
		constraints: "The target contains 1 to 18 decimal digits. Its first digit is nonzero, so it always occurs at least as the decimal writing of one integer.",
		examples: [
			{
				input: '111', output: '12 2',
				explanation: "The first nine digits are `1` through `9`. Then `10` occupies positions 10 and 11. The next three digits are the whole of `11` and the first digit of `12`. This is the first run of three ones, starting at position 12."
			},
			{
				input: '9899100', output: '186 3',
				explanation: "The match uses all of `98`, `99` and `100`. Before `98` there are nine one-digit numbers and 88 two-digit numbers, giving 185 digits."
			}
		],
		tests: [
			{ input: '1', output: '1 1' },
			{ input: '10', output: '10 1' },
			{ input: '98', output: '149 2' },
			{ input: '1000', output: '2890 1' },
			{ input: '999', output: '2588 2' },
			{ input: '17918018', output: '427 3' },
			{ input: '9910001001', output: '2888 3' },
			{ input: '91200', output: '3689 2' },
			{ input: '91201', output: '249 3' },
			{ input: '12345678910111213', output: '1 13' },
			{ input: '314159265358979323', output: '259639999153738242 2' },
			{ input: '909090909090909090', output: '89797979790 2' },
			{ input: '800000000000000000', output: '14288888888888888890 1' },
			{ input: '999999999999999999', output: '16088888888888888873 2' }
		],
		hints: [
			'The first integer in the match cannot have more digits than the target. Try each possible width and starting offset.',
			'For a crossing, the target fixes the end of one integer and the beginning of the next. The visible beginning gives a lower bound on the next integer. Find the smallest candidate consistent with both pieces, allowing for carries and a possible extra digit.',
			'Write a short run of consecutive integers to verify each candidate. Count whole blocks of shorter integers to convert its offset into a stream position.'
		],
		rubric: ['Cover partial numbers and changes of width', 'Verify the entire pattern across consecutive integers', 'Find the earliest one-based position and count all contributing integers'],
		sourceRefs: [paperReference(2024, 'Q1(c)')]
	},
	{
		id: 'fibonacci-budgets', title: 'Fibonacci budgets', unitId: 'integer-arithmetic',
		marks: 8, difficulty: 'Stretch', skill: 'Count nonadjacent Fibonacci selections within a price range',
		adaptive: { skillId: 'integer-rules', role: 'transfer', context: 'voucher-budgets' },
		prompt: "A book contains 80 vouchers numbered 1 through 80. Vouchers 1 and 2 are worth 1 and 2 pounds respectively. Each later voucher is worth the sum of the two preceding values, so the values begin `1 2 3 5 8 13 21`.\n\nChoose exactly `K` different vouchers. You cannot choose two consecutive voucher numbers, and voucher number `F` is unavailable. The remaining vouchers keep their original numbers.\n\nCount the selections whose total value is between `L` and `R` pounds inclusive. Order does not matter. The empty selection has value zero.",
		input: "One line contains four space-separated integers `L R K F`, the lower and upper bounds on the total, the number of vouchers to choose and the unavailable voucher number.",
		output: "Print the exact number of selections on one line. Print `0` if there are none.",
		constraints: "$0 \\le L \\le R \\le 10^{18}$, 0 ≤ K ≤ 40 and 1 ≤ F ≤ 80.",
		examples: [
			{
				input: '6 13 2 3', output: '4',
				explanation: "Voucher 3 is unavailable. The possible pairs of values are `1 + 5`, `2 + 5`, `1 + 8` and `2 + 8`. The sum `5 + 8` reaches 13 but uses consecutive vouchers 4 and 5."
			},
			{
				input: '0 0 0 1', output: '1',
				explanation: "The only way to choose no vouchers is the empty selection. Its value is in the interval."
			}
		],
		tests: [
			{ input: '0 0 1 8', output: '0' },
			{ input: '1 1 1 1', output: '0' },
			{ input: '1 2 0 80', output: '0' },
			{ input: '3 3 2 5', output: '0' },
			{ input: '4 4 2 2', output: '1' },
			{ input: '4 4 2 3', output: '0' },
			{ input: '17 135 3 4', output: '38' },
			{ input: '2010 5000 7 3', output: '176' },
			{ input: '999999999 5000000001 11 43', output: '365484654' },
			{ input: '37889062373143906 37889062373143906 1 80', output: '0' },
			{ input: '61305790721611590 1000000000000000000 40 1', output: '1' },
			{ input: '123456789012345 56789123456789012 18 9', output: '1942493760079966' },
			{ input: '0 1000000000000000000 20 24', output: '4686927878151661' }
		],
		hints: [
			'Count selections up to a single limit. Which two limits give the inclusive interval when you subtract their counts?',
			'Compare the largest possible nonadjacent sum using vouchers 1 through i with the value of voucher i + 1. When can you ignore the remaining budget?',
			'Consider the largest available index. Skipping it leaves one fewer index. Taking it uses one pick and rules out the index below it. Save results for the unrestricted counts.'
		],
		rubric: ['Use voucher numbers for the exclusion and spacing rules', 'Enforce the exact selection size', 'Count both endpoints correctly, including empty and impossible selections'],
		sourceRefs: [paperReference(2023, 'Q1(c)'), paperReference(2023, 'Q1(d)')]
	},
	{
		id: 'apex-switches', title: 'Apex switches', unitId: 'strings-digits',
		marks: 9, difficulty: 'Stretch', skill: 'Track how a single colour change affects repeated pair updates',
		adaptive: { skillId: 'simultaneous-updates', role: 'transfer', context: 'triangle-switches' },
		prompt: "A row of `N` lamps starts entirely red. Change exactly one lamp to green, then build a triangle one row at a time. Each adjacent pair in the current row produces one lamp in the next row, in left-to-right order. Pairs overlap.\n\n- Two lamps of the same colour produce that colour.\n- Two different colours produce the missing colour out of red, green and blue.\n\nThe last row consists of one lamp, called the apex. If `N = 1`, the changed lamp is already the apex.\n\nTry each starting position for the green lamp independently, resetting the other lamps to red each time. How many positions give a red apex, how many give green and how many give blue?",
		input: "One line contains the integer `N`, the length of the starting row.",
		output: "Print three space-separated counts on one line, in the order red, green, blue. Include any zero counts.",
		constraints: "$1 \\le N \\le 10^{18}$.",
		examples: [
			{
				input: '3', output: '0 2 1',
				explanation: "Writing `R`, `G` and `B` for the colours, the three trials are `GRR → BR → G`, `RGR → BB → B` and `RRG → RB → G`. Two positions give green and one gives blue."
			},
			{
				input: '4', output: '2 0 2',
				explanation: "Choosing either middle lamp gives a red apex. Choosing either end gives blue. For instance, `RGRR → BBR → BG → R`."
			}
		],
		tests: [
			{ input: '1', output: '0 1 0' },
			{ input: '2', output: '0 0 2' },
			{ input: '5', output: '1 4 0' },
			{ input: '8', output: '2 2 4' },
			{ input: '9', output: '0 5 4' },
			{ input: '13', output: '9 4 0' },
			{ input: '27', output: '0 14 13' },
			{ input: '1000000', output: '998056 968 976' },
			{ input: '450283905890997363', output: '0 225141952945498682 225141952945498681' },
			{ input: '450283905890997364', output: '450283905890997362 0 2' },
			{ input: '1000000000000000000', output: '999999992653359616 3673319936 3673320448' }
		],
		hints: [
			'Try representing red, green and blue by 0, 1 and 2. What is the sum of a pair and its result modulo 3?',
			'Each step adds two contributions and changes the sign. Ignoring the common sign, how many paths lead from each starting position to the apex? Compare with Pascal’s triangle.',
			'Modulo 3, the expansion of (1 + x)³ reduces to 1 + x³. Use the base-three digits of the number of steps to count coefficients equal to 1 and 2, then restore the sign.'
		],
		rubric: ['Treat each switch independently', 'Account for repeated overlapping contributions and cancellations', 'Report three exact counts in the required colour order'],
		sourceRefs: [paperReference(2017, 'Q1(d)')]
	}
];
