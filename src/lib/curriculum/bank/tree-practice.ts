import type { PracticeQuestion } from '../types.js';

export const treePractice: PracticeQuestion[] = [
	{
		id: 'reporting-lines', unitId: 'dynamic-programming', title: 'Reporting lines',
		difficulty: 'Core', marks: 5, skill: 'Orient a tree from a given root and total each branch',
		adaptive: { skillId: 'count', role: 'prerequisite', context: 'unordered-staff-directory', repairFor: ['branch-sensors'] },
		prompt: 'An organisation has `N` staff numbered from `1` to `N`. Everyone except the director reports to one manager. Following managers always leads to the director.\n\nThe staff directory lists each manager and direct report as a pair, in either order. A person’s team includes that person and everyone who reports to them, directly or indirectly. For each person, count how many people on their team have applied for training.',
		input: '- The first line gives `N D`, the number of staff and the director’s number.\n- The second line gives `N` digits in staff number order, with no spaces. A `1` means the person applied and a `0` means they did not.\n- Each of the next `N − 1` lines gives one pair of staff numbers. The pairs can appear in any order. Numbers on each line are separated by a space.',
		output: 'Print `N` space-separated counts on one line, in staff number order from `1` to `N`.',
		constraints: '`1 ≤ N ≤ 120` and `1 ≤ D ≤ N`. Every reporting link appears exactly once.',
		hints: [
			'Start at the director. Which person on the way to a staff member must be their manager?',
			'Once you know the counts for all direct reports, whose application might still need to be counted?'
		],
		rubric: ['Use the specified director and both directions of each pair.', 'Include each applicant in their own team.', 'Keep the staff numbers when printing the totals.'],
		sourceRefs: [],
		examples: [
			{ input: '6 4\n101011\n5 2\n6 3\n4 2\n1 2\n3 4', output: '1 2 2 4 1 1',
				explanation: 'Staff 1 and 5 applied on person 2’s team. Person 3 and their direct report 6 both applied. Director 4 did not apply, but all four applicants are on the director’s team.' }
		],
		tests: [
			{ input: '1 1\n0', output: '0' },
			{ input: '1 1\n1', output: '1' },
			{ input: '4 2\n0100\n1 2\n2 4\n3 2', output: '0 1 0 0' },
			{ input: '5 1\n00000\n2 4\n3 1\n5 4\n2 3', output: '0 0 0 0 0' },
			{ input: '5 3\n10001\n1 4\n2 5\n4 3\n3 2', output: '1 1 2 1 1' },
			{ input: '7 5\n1011001\n3 4\n4 2\n5 6\n6 2\n4 7\n1 5', output: '1 3 1 3 4 3 1' },
			{ input: ['120 120', '1'.repeat(120), ...Array.from({ length: 119 }, (_, i) => (i + 1) + ' ' + (i + 2))].join('\n'),
				output: Array.from({ length: 120 }, (_, i) => i + 1).join(' ') }
		]
	},
	{
		id: 'festival-stalls', unitId: 'dynamic-programming', title: 'Festival stalls',
		difficulty: 'Core', marks: 4, skill: 'Count weighted choices by the last type used',
		adaptive: { skillId: 'count', role: 'prerequisite', context: 'festival-signs', repairFor: ['signal-forks'] },
		prompt: 'Each of `N` stalls in a row must display one sign from its own collection. Some signs are plain and others light up. Two neighbouring stalls must not both display lit signs.\n\nCount the displays that end with a plain sign and those that end with a lit sign. Choosing a different sign at any stall gives a different display, even if both signs are of the same type.',
		input: '- The first line gives `N`.\n- Each of the next `N` lines gives two space-separated integers `P L`, the numbers of plain and lit signs at one stall, from left to right.',
		output: 'Print two exact counts on one line, separated by a space. Give the count ending plain first, then the count ending lit. If no display is possible, print `0 0`.',
		constraints: '`1 ≤ N ≤ 40`. At each stall, `0 ≤ P, L ≤ 3` and `P + L ≥ 1`.',
		hints: [
			'Which endings at the previous stall allow a lit sign here?',
			'If there are three plain signs here, how many displays can you make from each allowed earlier display?'
		],
		rubric: ['Separate the two possible endings.', 'Count the individual signs of each type.', 'Allow a type to have zero available signs.'],
		sourceRefs: [],
		examples: [
			{ input: '3\n1 2\n2 1\n1 2', output: '7 12',
				explanation: 'With a plain middle sign, the first stall has three choices and the middle stall has two. This gives six displays ending plain and twelve ending lit. With a lit middle sign, both ends must be plain, adding one more display ending plain.' },
			{ input: '2\n0 2\n0 1', output: '0 0', explanation: 'Both stalls would have to use lit signs.' }
		],
		tests: [
			{ input: '1\n0 3', output: '0 3' },
			{ input: '1\n2 1', output: '2 1' },
			{ input: '2\n1 3\n2 0', output: '8 0' },
			{ input: '4\n1 1\n0 1\n0 2\n1 1', output: '0 0' },
			{ input: '5\n2 2\n1 0\n0 3\n2 0\n0 1', output: '0 24' },
			{ input: '5\n3 1\n1 2\n2 3\n3 2\n3 1', output: '408 96' },
			{ input: '40\n' + Array(40).fill('3 3').join('\n'), output: '2013067960941475997896540941 1244144421525277905745498155' }
		]
	},
	{
		id: 'signal-forks', unitId: 'dynamic-programming', title: 'Signal forks',
		difficulty: 'Core', marks: 5, skill: 'Combine independent branches for each possible parent colour',
		adaptive: { skillId: 'count', role: 'prerequisite', context: 'beacon-patterns', repairFor: ['branch-sensors'] },
		prompt: 'A network has `N` beacons numbered from `1` to `N`. Beacon 1 starts a signal. Each other beacon receives the signal from one lower-numbered beacon, its parent.\n\nEvery beacon must flash one of its own patterns. Each pattern is red, green or blue. A beacon must use a different colour from its parent. Beacons with the same parent may use the same colour.\n\nCount the valid displays. Two displays differ if any beacon uses a different pattern, even of the same colour.',
		input: '- The first line gives `N`.\n- Each of the next `N` lines gives four space-separated integers `P R G B` for one beacon, in number order. `P` is the parent number, or `0` for beacon 1. `R`, `G` and `B` are the numbers of red, green and blue patterns available at this beacon.',
		output: 'Print the exact number of valid displays on one line. Print `0` if no display is possible.',
		constraints: '`1 ≤ N ≤ 50`. For beacon `i` other than beacon 1, `1 ≤ P < i`. Each colour has 0 to 3 patterns per beacon. Each beacon has at least one pattern.',
		hints: [
			'If you know the colour of a beacon, which patterns can each of its children use?',
			'If one branch has two possible displays and another has three, how many pairs can you make?'
		],
		rubric: ['Respect the parent of each beacon.', 'Combine every compatible pair of branch displays.', 'Count distinct patterns even when their colours match.'],
		sourceRefs: [],
		examples: [
			{ input: '3\n0 1 1 0\n1 1 0 2\n1 2 1 0', output: '8',
				explanation: 'If beacon 1 is red, beacon 2 has two blue patterns and beacon 3 has one green pattern, giving two displays. If beacon 1 is green, beacon 2 has three choices and beacon 3 has two, giving six more.' }
		],
		tests: [
			{ input: '1\n0 1 3 2', output: '6' },
			{ input: '2\n0 2 0 0\n1 1 0 0', output: '0' },
			{ input: '2\n0 2 1 0\n1 0 2 1', output: '7' },
			{ input: '3\n0 1 0 0\n1 1 1 0\n2 1 0 0', output: '1' },
			{ input: '4\n0 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1', output: '24' },
			{ input: '5\n0 1 2 1\n1 0 3 2\n2 1 0 3\n1 2 0 1\n3 3 0 0', output: '81' },
			{ input: '6\n0 0 0 2\n1 1 0 1\n1 2 2 0\n2 0 1 1\n2 2 1 0\n3 1 1 1', output: '32' },
			{ input: '50\n0 3 3 3\n' + Array(49).fill('1 3 3 3').join('\n'), output: '1212421916197146090964709400684804440064' }
		]
	}
];
