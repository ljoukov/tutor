import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

export const techniqueSteps: PracticeQuestion[] = [
	{
		id: 'mirror-prefix', title: 'Mirror tickets', unitId: 'strings-digits',
		marks: 2, difficulty: 'Core', skill: 'Reflect a row of digits while keeping a single centre digit',
		adaptive: { skillId: 'digits-and-symbols', role: 'prerequisite', context: 'mirror-tickets', repairFor: ['next-mirror'] },
		prompt: 'A ticket number must read the same forwards and backwards. A faulty printer may have changed digits in the right half. The left half is correct, as is the middle digit if there is one.\n\nRestore the ticket number without changing its length or any of the correct digits. A ticket may start with zero.',
		input: 'One line contains the printed ticket number as a string of decimal digits.',
		output: 'Print the restored ticket number on one line, keeping any leading zeroes.',
		constraints: 'The ticket contains 1 to 300 digits.',
		examples: [
			{
				input: '28149', output: '28182',
				explanation: 'The first digit `2` fixes the last digit, and the second digit `8` fixes the next to last. The middle digit `1` stays where it is, giving `28182`.'
			},
			{
				input: '0741', output: '0770',
				explanation: 'There are two digits on each side. The left half `07` needs a matching right half `70`.'
			}
		],
		tests: [
			{ input: '0', output: '0' },
			{ input: '9', output: '9' },
			{ input: '06', output: '00' },
			{ input: '80', output: '88' },
			{ input: '107', output: '101' },
			{ input: '1991', output: '1991' },
			{ input: '6000198', output: '6000006' },
			{ input: '90123158', output: '90122109' },
			{ input: '00345000000', output: '00345054300' },
			{ input: '1' + '0'.repeat(148) + '3' + '9'.repeat(150), output: '1' + '0'.repeat(148) + '33' + '0'.repeat(148) + '1' }
		],
		hints: [
			'Which two positions are the same distance from the ends of the ticket?',
			'For a ticket of length 5, how many digits belong to the right half? Compare with length 4. Only that many digits from the left need a second copy.'
		],
		rubric: ['Keep the left half and any middle digit unchanged', 'Match every pair of opposite positions, including zeroes'],
		sourceRefs: [paperReference(2019, 'Q1(a)')]
	},
	{
		id: 'fewest-coins', title: 'Fewest coins', unitId: 'strings-digits',
		marks: 4, difficulty: 'Core', skill: 'Find the fewest coins for an exact total when values can repeat',
		adaptive: { skillId: 'digits-and-symbols', role: 'prerequisite', context: 'arcade-coin-buttons', repairFor: ['mirror-change'] },
		prompt: 'An arcade machine has a row of buttons, each marked with a different digit. Pressing a button gives you one coin worth that many points. You can press each button as often as you like.\n\nFind the fewest coins that give you exactly `T` points. You start with no coins.',
		input: '- Line 1 contains the button digits in a single string with no spaces.\n- Line 2 contains the target `T` as an integer.',
		output: 'Print one integer on one line, the minimum number of coins. If `T` is zero, print `0`.',
		constraints: '- The buttons have distinct digits from `1` to `9`, in any order. There is always a `1` button.\n- 0 ≤ T ≤ 5000.',
		examples: [
			{
				input: '134\n6', output: '2',
				explanation: 'Two presses of `3` give exactly 6 points. No single coin is worth 6. Starting with `4` would take three coins in all, worth 4, 1 and 1.'
			},
			{
				input: '5173\n10', output: '2',
				explanation: 'Both `5 + 5` and `7 + 3` give 10 points. A single coin is worth at most 7 points, so the minimum count is 2.'
			}
		],
		tests: [
			{ input: '861\n0', output: '0' },
			{ input: '1\n1', output: '1' },
			{ input: '391\n2', output: '2' },
			{ input: '1792\n9', output: '1' },
			{ input: '154\n12', output: '3' },
			{ input: '7561\n23', output: '4' },
			{ input: '81\n22', output: '8' },
			{ input: '9641\n20', output: '4' },
			{ input: '571\n999', output: '143' },
			{ input: '912345678\n2000', output: '223' },
			{ input: '1\n5000', output: '5000' },
			{ input: '1974\n5000', output: '556' }
		],
		hints: [
			'If the last coin is worth 4 points, how many points must the other coins supply?',
			'Start with zero coins for zero points. For each larger total, try every button that fits as the last press. Add one to the best count for the points still needed and keep the smallest result.'
		],
		rubric: ['Read each digit as a separate coin value', 'Allow repeated presses and zero presses', 'Find a minimum count even when taking the largest coin first costs extra'],
		sourceRefs: [paperReference(2025, 'Q1(a)')]
	},
	{
		id: 'cube-trail', title: 'Cube trail', unitId: 'state-simulation',
		marks: 3, difficulty: 'Core', skill: 'Track the top face of a cube through a sequence of rolls',
		adaptive: { skillId: 'rules-and-ties', role: 'prerequisite', context: 'cube-roll-trace', repairFor: ['labelled-cube-walk'] },
		prompt: 'A cube rests on a table with `1` on top and `6` underneath. Its sides face north, east, south and west with labels `2`, `4`, `5` and `3` respectively.\n\nRoll the cube once for each instruction, in order. The compass directions stay fixed on the table. Each roll is a quarter turn over the bottom edge in the given direction. The side facing that direction goes underneath, the opposite side comes to the top and the other two sides keep facing the same way.\n\nRecord the label on top after each roll.',
		input: 'One line contains a string of instructions with no spaces. The letters `N`, `E`, `S` and `W` mean north, east, south and west respectively.',
		output: 'Print one line of digits with no spaces, one digit per roll in order. Start with the result of the first roll.',
		constraints: 'There are 1 to 100 instructions. The table is large enough for every roll.',
		examples: [
			{
				input: 'ENWS', output: '3513',
				explanation: 'Rolling east brings the west face `3` to the top and puts `1` on the east. Rolling north brings `5` up and puts `3` on the north. Rolling west brings `1` up again. The last roll south brings `3` up from the north side. The cube is back where it started with a different face on top.'
			},
			{
				input: 'SN', output: '21',
				explanation: 'The south roll lifts `2` to the top. The north roll undoes it, bringing `1` back up.'
			}
		],
		tests: [
			{ input: 'N', output: '5' },
			{ input: 'E', output: '3' },
			{ input: 'S', output: '2' },
			{ input: 'W', output: '4' },
			{ input: 'EEEE', output: '3641' },
			{ input: 'NSWE', output: '5141' },
			{ input: 'ESSEENNNW', output: '324632456' },
			{ input: 'NNEESWNNW', output: '563153142' },
			{ input: 'SSWWNNNEEESW', output: '264126542362' },
			{ input: 'NWSSWENEWNSEWSN', output: '541323151415131' },
			{ input: 'NNNN'.repeat(25), output: '5621'.repeat(25) }
		],
		hints: [
			'If you roll east twice, which label is on top after the second roll? Why does the answer depend on the old bottom face?',
			'Give the six positions names. On an east roll, the top moves east, east goes underneath, the bottom moves west and west comes up. Save all four old labels before changing any of them.'
		],
		rubric: ['Use the given starting orientation and fixed directions', 'Move four labels per roll while preserving the other two', 'Record each new top label in order'],
		sourceRefs: [paperReference(2010, 'Q2(a)')]
	},
	{
		id: 'booked-slots', title: 'Booked slots', unitId: 'greedy-ranking',
		marks: 3, difficulty: 'Core', skill: 'Count slots that belong to at least a given number of inclusive intervals',
		adaptive: { skillId: 'event-and-constraints', role: 'prerequisite', context: 'hall-bookings', repairFor: ['bank-covered-length'] },
		prompt: 'A sports centre divides the day into 48 half-hour slots, numbered from 1 to 48. Each booking reserves one court for every slot from its first slot to its last, including both ends. Bookings with identical times reserve separate courts.\n\nHow many slots need at least `K` courts? Count each such slot once.',
		input: '- The first line contains two space-separated integers `N K`, the number of bookings and the required number of courts.\n- Each of the next `N` lines contains two space-separated integers `L R`, the first and last slot for one booking.',
		output: 'Print the number of qualifying slots on one line. Print `0` if there are none.',
		constraints: '- 1 ≤ K ≤ N ≤ 100.\n- 1 ≤ L ≤ R ≤ 48. Bookings may appear in any order.',
		examples: [
			{
				input: '3 2\n2 5\n4 7\n5 5', output: '2',
				explanation: 'The first two bookings both cover slots 4 and 5. The last booking adds a third court at slot 5. Slots 4 and 5 each count once, giving 2 slots in total.'
			},
			{
				input: '2 2\n1 2\n3 4', output: '0',
				explanation: 'The first booking ends at slot 2 and the next starts at slot 3. No slot needs two courts.'
			}
		],
		tests: [
			{ input: '1 1\n1 1', output: '1' },
			{ input: '1 1\n1 48', output: '48' },
			{ input: '2 2\n46 48\n48 48', output: '1' },
			{ input: '3 3\n1 10\n4 12\n11 13', output: '0' },
			{ input: '3 2\n8 13\n8 13\n1 1', output: '6' },
			{ input: '4 1\n10 12\n8 10\n1 1\n45 48', output: '10' },
			{ input: '4 3\n8 20\n7 11\n9 10\n10 18', output: '3' },
			{ input: '5 2\n31 34\n2 6\n1 5\n33 38\n2 3', output: '6' },
			{ input: '100 100\n' + '1 48\n'.repeat(99) + '24 24', output: '1' }
		],
		hints: [
			'For slot 5, which bookings require a court? Check what happens when the first or last slot equals 5.',
			'Keep a count for each of the 48 slots. Add one to all slots in a booking, then compare the final counts with K.'
		],
		rubric: ['Include both endpoints and single-slot bookings', 'Count repeated bookings separately', 'Count a qualifying slot once even if it needs more than K courts'],
		sourceRefs: [{ label: 'Adapted from Covered length with a 48-slot timetable', url: '/practice/bank-covered-length' }]
	}
];
