import { paperReference } from './papers';
import type { PracticeQuestion } from './types';

export const countingStepIds: Record<string, string[]> = {
	count: ['stepping-stones-small', 'lc-70-climbing-stairs', 'closed-landing', 'three-blue-flags'],
	rank: ['ribbon-block', 'ribbon-rank', 'ribbon-at-position', 'lc-1415-happy-strings'],
	'bounded-counts': ['three-key-counter', 'lc-902-digit-set', 'seven-window', 'neighbouring-digits']
};

export const countingSteps: PracticeQuestion[] = [
	{
		id: 'stepping-stones-small', unitId: 'dynamic-programming', title: 'Jumps of two or three',
		prompt: 'Start on stone 0. Each jump moves forward exactly 2 or 3 stones. Two routes are different if their jumps are in a different order. Staying on stone 0 counts as one route of length zero.\n\nRead one integer N, from 0 to 18. Print the number of routes that finish exactly on stone N.',
		marks: 3, skill: 'Count ordered routes, including the empty route', difficulty: 'Core',
		hints: ['Can you list every route to 5? Are 2 then 3 and 3 then 2 the same sequence?', 'If the last jump lands on stone 7, which two stones could it have come from?'],
		rubric: ['Count the empty route once', 'Give zero for an unreachable destination', 'Count different jump orders separately'],
		sourceRefs: [paperReference(2009, 'Q3(a)')],
		examples: [
			{ input: '7', output: '3', explanation: 'The routes are 2+2+3, 2+3+2 and 3+2+2. The first ends in a jump of 3. The other two end in a jump of 2.' },
			{ input: '0', output: '1', explanation: 'You are already at the destination. There is one empty sequence of jumps.' }
		],
		tests: [
			{ input: '1', output: '0' }, { input: '2', output: '1' }, { input: '3', output: '1' },
			{ input: '5', output: '2' }, { input: '6', output: '2' }, { input: '10', output: '7' },
			{ input: '18', output: '65' }
		]
	},
	{
		id: 'lc-70-climbing-stairs', unitId: 'dynamic-programming', title: 'Climbing Stairs',
		prompt: 'A flight of stairs has N steps. In one move, climb either one step or two. Read N (1 to 45) and print the number of move sequences that end exactly at the top.',
		marks: 3, skill: 'Combine the counts for the two possible last moves', difficulty: 'Core',
		hints: ['What position must you have occupied before your last move?', 'For four steps, count routes ending in a single step separately from those ending in a double step.'],
		rubric: ['Treat different move orders as different routes', 'Count both ways to finish', 'Reuse smaller counts up to 45 steps'],
		sourceRefs: [{ label: 'LeetCode 70 · Climbing Stairs', url: 'https://leetcode.com/problems/climbing-stairs/' }],
		examples: [
			{ input: '2', output: '2', explanation: 'The moves can be 1+1 or a single 2.' },
			{ input: '3', output: '3', explanation: 'Appending a single step to each route to 2 gives 1+1+1 and 2+1. Appending a double step to the route to 1 adds 1+2.' }
		],
		tests: [
			{ input: '1', output: '1' }, { input: '4', output: '5' }, { input: '12', output: '233' },
			{ input: '30', output: '1346269' }, { input: '45', output: '1836311903' }
		]
	},
	{
		id: 'closed-landing', unitId: 'dynamic-programming', title: 'One closed landing',
		prompt: 'A staircase has landings numbered 0 to N. From any landing you can climb 1 or 2 steps. Landing C is closed. You may jump over it, but you may never land on it.\n\nRead N and C on one line, where 2 ≤ N ≤ 250 and 1 ≤ C < N. Print the exact number of different routes from 0 to N.',
		marks: 4, skill: 'Build each new count from two earlier counts', difficulty: 'Core',
		hints: ['Write the counts beside landings 0 to 5 with landing 2 closed. What count belongs at 2?', 'For each open landing, can you use the totals you already wrote for the two places just below it?'],
		rubric: ['Allow jumping across the closed landing', 'Keep one starting route at 0', 'Reuse earlier counts with exact integer arithmetic'],
		sourceRefs: [paperReference(2009, 'Q3(a)')],
		examples: [
			{ input: '5 2', output: '2', explanation: 'The counts at landings 0 through 5 are 1, 1, 0, 1, 1, 2. The final two routes visit 0–1–3–5 and 0–1–3–4–5.' },
			{ input: '4 1', output: '2', explanation: 'Both routes begin with a jump to 2. From there you can jump straight to 4 or go via 3.' }
		],
		tests: [
			{ input: '2 1', output: '1' }, { input: '4 3', output: '2' }, { input: '10 6', output: '24' },
			{ input: '40 20', output: '45765225' }, { input: '250 124', output: '3531344263943546932558265769135146180726568843765624' }
		]
	},
	{
		id: 'three-blue-flags', unitId: 'dynamic-programming', title: 'A row of flags',
		prompt: 'Hang N flags in a row. Each flag is amber (A) or blue (B), and three consecutive blue flags are forbidden. Two rows differ if a colour differs at any position.\n\nRead N, from 0 to 100. Print the exact number of valid rows. There is one empty row.',
		marks: 5, skill: 'Remember just enough of a prefix to decide its next move', difficulty: 'Core',
		hints: ['Compare rows ending in A, AB and ABB. Which can take another blue flag?', 'After adding an amber flag, how much of the old ending still matters?'],
		rubric: ['Count the empty row once', 'Distinguish zero, one and two trailing blue flags or an equivalent recurrence', 'Reuse the counts for shorter rows'],
		sourceRefs: [paperReference(2020, 'Q3(a)')],
		examples: [
			{ input: '3', output: '7', explanation: 'There are eight possible rows. Only BBB is forbidden. Of the seven valid rows, four end in A, two in AB and one in BB.' },
			{ input: '4', output: '13', explanation: 'An amber flag can follow any of the seven valid rows of length 3. Blue can follow the four ending in A and the two ending in AB, giving 7 + 4 + 2.' }
		],
		tests: [
			{ input: '0', output: '1' }, { input: '1', output: '2' }, { input: '2', output: '4' },
			{ input: '5', output: '24' }, { input: '8', output: '149' }, { input: '30', output: '98950096' },
			{ input: '100', output: '331800673921785084815380861' }
		]
	},
	{
		id: 'ribbon-block', unitId: 'greedy-ranking', title: 'Finish the ribbon',
		prompt: 'A finished ribbon has N beads labelled A or B and contains exactly K beads labelled B. Some beads have already been threaded from the left. Count the ways to finish if the next bead is A, and the ways if the next bead is B.\n\nRead N and K on the first line (1 ≤ N ≤ 60, 0 ≤ K ≤ N). The second line is a nonempty prefix that can be extended to a valid ribbon, or is already a valid complete ribbon. Print the two counts in A, B order, separated by a space. If the ribbon is complete, print 0 0.',
		marks: 4, skill: 'Count the suffixes beneath each of two possible next letters', difficulty: 'Core',
		hints: ['Once you fix the next bead, how many B beads and empty positions remain?', 'Choosing positions for the remaining B beads fixes all the A beads too. What if there are too few positions?'],
		rubric: ['Use the B beads already in the prefix', 'Count each choice of remaining B positions once', 'Treat a forbidden next bead as having zero completions'],
		sourceRefs: [paperReference(2014, 'Q3(a)')],
		examples: [
			{ input: '5 2\nAB', output: '2 1', explanation: 'After ABA, one B is still needed. It can go in either remaining position, giving ABAAB or ABABA. After ABB, only ABBAA is possible.' },
			{ input: '3 1\nAA', output: '0 1', explanation: 'Only one place is left, and the ribbon still needs a B. Adding A would leave no valid completion.' }
		],
		tests: [
			{ input: '5 2\nB', output: '3 1' }, { input: '4 0\nA', output: '1 0' }, { input: '4 4\nBBBB', output: '0 0' },
			{ input: '5 2\nAABAB', output: '0 0' }, { input: '60 30\nBB', output: '15033633249770520 14031391033119152' }
		]
	},
	{
		id: 'ribbon-rank', unitId: 'greedy-ranking', title: 'Position of a ribbon',
		prompt: 'Read one ribbon, a string of 1 to 60 beads labelled A or B. Consider all ribbons that use exactly the same number of each bead. Sort them in dictionary order, with A before B.\n\nPrint the position of the given ribbon in this list. Positions start at 1.',
		marks: 5, skill: 'Add every earlier prefix block to obtain a one-based rank', difficulty: 'Core',
		hints: ['If your ribbon begins with B, which whole group comes before it?', 'As you read from the left, at which letters do you have to skip a group of ribbons?'],
		rubric: ['Rank only ribbons with the same bead counts', 'Count the whole A block when taking B', 'Count the first ribbon as position 1'],
		sourceRefs: [paperReference(2015, 'Q3(a)')],
		examples: [
			{ input: 'ABABA', output: '5', explanation: 'The first three ribbons begin AA. Among those beginning AB, ABAAB comes just before ABABA. Four ribbons come before the input, so its position is 5.' },
			{ input: 'AABBA', output: '3', explanation: 'The ribbons beginning AA are AAABB, AABAB and AABBA. Every other valid ribbon follows these three.' }
		],
		tests: [
			{ input: 'A', output: '1' }, { input: 'B', output: '1' }, { input: 'BAAA', output: '4' },
			{ input: 'BAAB', output: '4' }, { input: 'BBAAA', output: '10' },
			{ input: 'B'.repeat(30) + 'A'.repeat(30), output: '118264581564861424' }
		]
	},
	{
		id: 'ribbon-at-position', unitId: 'greedy-ranking', title: 'Ribbon at a given position',
		prompt: 'Sort the ribbons of length N containing exactly K beads labelled B in dictionary order. Every other bead is labelled A, and A comes before B.\n\nRead N, K and R on one line, where 1 ≤ N ≤ 60 and 0 ≤ K ≤ N. R is a valid one-based position in the list. Print the ribbon at position R.',
		marks: 5, skill: 'Skip prefix blocks to recover a ribbon from its rank', difficulty: 'Core',
		hints: ['If the A block has three ribbons, where do positions 3 and 4 fall?', 'After skipping that block, what is the position inside the B block?'],
		rubric: ['Keep one-based positions at block boundaries', 'Subtract only blocks that were skipped', 'Update the remaining bead counts after every choice'],
		sourceRefs: [paperReference(2015, 'Q3(a)')],
		examples: [
			{ input: '4 2 3', output: 'ABBA', explanation: 'The first three ribbons are AABB, ABAB and ABBA. Position 3 is the last ribbon beginning with A.' },
			{ input: '4 2 4', output: 'BAAB', explanation: 'Skip the three ribbons beginning with A. The target is now the first ribbon beginning with B. The remaining A, A and B go in their earliest order.' }
		],
		tests: [
			{ input: '4 0 1', output: 'AAAA' }, { input: '4 4 1', output: 'BBBB' },
			{ input: '5 2 1', output: 'AAABB' }, { input: '5 2 5', output: 'ABABA' }, { input: '5 2 10', output: 'BBAAA' },
			{ input: '60 30 77777777777777777', output: 'BABAABBBBAAABAAABAAAAABBAABBABABBBBBBAAABBBBAABABBAABBABAABA' }
		]
	},
	{
		id: 'lc-1415-happy-strings', unitId: 'greedy-ranking', title: 'The k-th Lexicographical String of All Happy Strings of Length n',
		prompt: 'Make words of length N using lowercase a, b and c. Neighbouring letters must be different. Put all valid words in dictionary order. Read N and K on one line (1 ≤ N ≤ 10 and 1 ≤ K ≤ 100). Print the word in position K, counting from 1. If there are fewer than K words, print an empty line.',
		marks: 5, skill: 'Unrank a string when its previous letter limits the next choice', difficulty: 'Core',
		hints: ['After the first letter, how many choices remain for each new position?', 'Inside the block beginning with c, which second letter has the first block of its own?'],
		rubric: ['Omit equal neighbouring letters', 'Use the order a, b, c with one-based ranks', 'Output an empty line for an unavailable position'],
		sourceRefs: [{ label: 'LeetCode 1415 · The k-th Lexicographical String of All Happy Strings of Length n', url: 'https://leetcode.com/problems/the-k-th-lexicographical-string-of-all-happy-strings-of-length-n/' }],
		examples: [
			{ input: '3 9', output: 'cab', explanation: 'Four words begin with a and four begin with b. Position 9 is the first word beginning with c. Its earliest legal suffix is ab.' },
			{ input: '1 3', output: 'c', explanation: 'The three choices are a, b and c.' },
			{ input: '1 4', output: '', explanation: 'A fourth single-letter word does not exist, so the output line is empty.' }
		],
		tests: [
			{ input: '2 1', output: 'ab' }, { input: '2 6', output: 'cb' }, { input: '2 7', output: '' },
			{ input: '4 8', output: 'acbc' }, { input: '4 9', output: 'baba' }, { input: '5 49', output: '' },
			{ input: '10 100', output: 'abacbabacb' }
		]
	},
	{
		id: 'three-key-counter', unitId: 'dynamic-programming', title: 'Three working keys',
		prompt: 'Only the keys 0, 2 and 5 work on a keypad. All codes have the same width as the displayed limit, and a code may begin with zero.\n\nRead the limit as a string of 1 to 40 decimal digits. Print the number of codes that use only working keys and are at most the limit. Include the all-zero code.',
		marks: 4, skill: 'Distinguish prefixes equal to the limit from prefixes below it', difficulty: 'Core',
		hints: ['For limit 024, can a code beginning 00 ever be too large?', 'If the prefix still matches the limit, what changes when the next digit is smaller?'],
		rubric: ['Keep the same width, including leading zeros', 'Allow every working key after a smaller prefix', 'Include the limit when all its keys work'],
		sourceRefs: [paperReference(2026, 'Q3(a)')],
		examples: [
			{ input: '024', output: '5', explanation: 'The codes starting 00 are 000, 002 and 005. Starting 02 adds 020 and 022. The next code, 025, exceeds the limit.' },
			{ input: '025', output: '6', explanation: 'Raising the limit by one admits 025 itself.' }
		],
		tests: [
			{ input: '0', output: '1' }, { input: '1', output: '1' }, { input: '0000', output: '1' },
			{ input: '222', output: '14' }, { input: '499', output: '18' }, { input: '555', output: '27' },
			{ input: '2' + '0'.repeat(38) + '4', output: '4052555153018976269' },
			{ input: '9'.repeat(40), output: '12157665459056928801' }
		]
	},
	{
		id: 'lc-902-digit-set', unitId: 'dynamic-programming', title: 'Numbers At Most N Given Digit Set',
		prompt: 'The first line lists the available digits as one string, such as 1357. It contains one to nine distinct digits from 1 to 9 in ascending order. Each digit can be used any number of times. The second line contains an integer N (1 ≤ N ≤ 10⁹). Print how many positive integers at most N can be written using only the available digits.',
		marks: 5, skill: 'Count shorter lengths before the bounded final length', difficulty: 'Core',
		hints: ['With digits 1, 3, 5, 7, how many numbers have exactly one digit? Exactly two?', 'For an answer with as many digits as N, which choices make all the remaining places free?'],
		rubric: ['Count each shorter length once', 'Count valid choices that first fall below the bound', 'Include the bound when every one of its digits is available'],
		sourceRefs: [{ label: 'LeetCode 902 · Numbers At Most N Given Digit Set', url: 'https://leetcode.com/problems/numbers-at-most-n-given-digit-set/' }],
		examples: [
			{ input: '1357\n100', output: '20', explanation: 'There are 4 one-digit choices and 4 × 4 two-digit choices. The smallest possible three-digit number is 111, already too large.' },
			{ input: '149\n1000000000', output: '29523', explanation: 'All numbers of one through nine digits fit. Their counts are 3, 9, 27, and so on up to 19,683. Their sum is 29,523.' },
			{ input: '7\n8', output: '1', explanation: '7 fits, but 77 is too large.' }
		],
		tests: [
			{ input: '9\n1', output: '0' }, { input: '2\n222', output: '3' }, { input: '12\n20', output: '4' },
			{ input: '12\n21', output: '5' }, { input: '28\n828', output: '12' },
			{ input: '123456789\n999999999', output: '435848049' }
		]
	},
	{
		id: 'seven-window', unitId: 'dynamic-programming', title: 'Sevens in an interval',
		prompt: 'Read three integers L, H and K on one line. Count the integers from L to H inclusive whose usual decimal representation contains exactly K digits equal to 7. Zero is written as 0.\n\nThe bounds satisfy 0 ≤ L ≤ H < 10¹⁸ and 0 ≤ K ≤ 18. Print the exact count.',
		marks: 5, skill: 'Carry a digit count through a bound and subtract two prefix totals', difficulty: 'Core',
		hints: ['If you knew how many qualifying numbers were at most H, which smaller prefix would you remove?', 'For a prefix below the bound, what information about its sevens is still needed?'],
		rubric: ['Track exactly K occurrences of 7', 'Include both ends of the interval', 'Handle zero and exact large counts'],
		sourceRefs: [paperReference(2026, 'Q3(a)')],
		examples: [
			{ input: '68 78 1', output: '8', explanation: '70 through 76 contribute seven integers. Skip 77 because it has two sevens, then include 78. Neither 68 nor 69 qualifies.' },
			{ input: '7 7 1', output: '1', explanation: 'The interval contains only 7, which has exactly one seven.' }
		],
		tests: [
			{ input: '0 0 0', output: '1' }, { input: '0 0 1', output: '0' }, { input: '77 77 1', output: '0' },
			{ input: '77 77 2', output: '1' }, { input: '5 100 1', output: '18' }, { input: '700 799 2', output: '18' },
			{ input: '0 999999999999999999 2', output: '283512088894331673' }
		]
	},
	{
		id: 'neighbouring-digits', unitId: 'dynamic-programming', title: 'Different neighbours',
		prompt: 'Read one integer N, where 0 ≤ N < 10¹⁸. Print how many positive integers at most N have no equal neighbouring digits in their usual decimal representation. A single digit always qualifies. Leading zeros are never part of a number.',
		marks: 6, skill: 'Track the last real digit separately from padding at the start', difficulty: 'Stretch',
		hints: ['Count the one-digit numbers separately. For a two-digit number below the limit, how many choices can follow its first digit?', 'If you use fixed-width padded strings, when does the first real digit appear? Should the padding count as its neighbour?'],
		rubric: ['Exclude zero, include valid one-digit numbers', 'Compare only actual neighbours', 'Respect the upper bound, including the number itself when valid', 'Count without iterating to N'],
		sourceRefs: [paperReference(2026, 'Q3(a)')],
		examples: [
			{ input: '21', output: '20', explanation: 'All nine one-digit numbers qualify. Between 10 and 19, only 11 fails, adding nine more. Both 20 and 21 qualify, bringing the count to 20.' },
			{ input: '101', output: '91', explanation: 'There are nine one-digit numbers and 9 × 9 valid two-digit numbers. Of the next two numbers, 100 repeats a zero and 101 has different neighbours.' }
		],
		tests: [
			{ input: '0', output: '0' }, { input: '1', output: '1' }, { input: '10', output: '10' },
			{ input: '11', output: '10' }, { input: '99', output: '90' }, { input: '100', output: '90' },
			{ input: '121', output: '101' }, { input: '10000', output: '7380' },
			{ input: '333333333333333333', output: '57675253378013550' },
			{ input: '999999999999999999', output: '168856464709124010' }
		]
	}
];
