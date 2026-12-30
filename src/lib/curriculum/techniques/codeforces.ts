// Published ratings checked against the Codeforces problemset API. The linked judge
// runs the official cases. No archived tests or statements are served here.
const links: [id: string, title: string, score: number, technique: string][] = [
	['26A', 'Almost Prime', 900, 'q1-factor-set'],
	['9A', 'Die Roll', 800, 'q1-mediants'],
	['731A', 'Night at the Museum', 800, 'q1-dial'],
	['275A', 'Lights Out', 900, 'q2-parity'],
	['287A', 'IQ Test', 1100, 'q2-trial-move'],
	['166A', 'Rank List', 1100, 'q2-ranked-moves'],
	['23A', "You’re Given a String...", 1200, 'q1-stream-match'],
	['1143B', 'Nirvana', 1200, 'q3-digit-bound'],
	['189A', 'Cut Ribbon', 1300, 'q1-reachable-sums'],
	['887B', 'Cubes for Masha', 1300, 'q1-indexed-subsets'],
	['546C', 'Soldier and Cards', 1400, 'q2-full-cycle'],
	['1288C', 'Two Arrays', 1600, 'q3-suffix-state'],
	['1177B', 'Digits Sequence (Hard Edition)', 1800, 'q1-stream-offset']
];

export const contests = links.map(([id, title, score, technique]) => ({
	id, title, technique,
	url: 'https://codeforces.com/problemset/problem/' + id.slice(0, -1) + '/' + id.slice(-1),
	rating: { source: 'codeforces', score, difficulty: score <= 1000 ? 'Easy' : score <= 1400 ? 'Medium' : 'Hard' } as const
}));
