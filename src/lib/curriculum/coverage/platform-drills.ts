import type { PracticeDrill, Track } from '../types';

type Entry = readonly [
	contest: number,
	index: string,
	title: string,
	rating: number,
	topic: string,
	check: string
];

interface UnitDrills {
	unitId: string;
	track: Track;
	entries: readonly Entry[];
}

// Titles and ratings come from the public Codeforces problem catalogue.
const units: readonly UnitDrills[] = [
	{
		unitId: 'strings-digits',
		track: 1,
		entries: [
			[339, 'A', 'Helpful Maths', 800, 'Delimiters and sorting', 'Try one term, repeated terms and an expression in descending order.'],
			[977, 'B', 'Two-gram', 900, 'Overlapping pairs', 'Try a two-letter string, a repeating letter with overlapping pairs and a tie.'],
			[1092, 'C', 'Prefixes and Suffixes', 1700, 'String reconstruction', 'Try duplicate fragments of the same length and check both orders of the longest two.']
		]
	},
	{
		unitId: 'integer-arithmetic',
		track: 1,
		entries: [
			[1311, 'A', 'Add Odd or Subtract Even', 800, 'Parity and differences', 'Check equality and both parities of the difference in each direction.'],
			[633, 'A', 'Ebony and Ivory', 1100, 'Exact nonnegative sums', 'Try a target reached by one denomination alone and one smaller than either denomination.'],
			[1360, 'D', 'Buying Shovels', 1300, 'Divisor pairs', 'Try a size limit above the target and a prime target with a smaller size limit.']
		]
	},
	{
		unitId: 'state-simulation',
		track: 2,
		entries: [
			[144, 'A', 'Arrival of the General', 800, 'Ordered ties and adjacent swaps', 'Use repeated minimum and maximum values and a case where the selected entries cross.'],
			[1179, 'A', 'Valeriy and Deque', 1500, 'Queues and repeated states', 'Check the transition to the repeated cycle and the first query beyond a full cycle.'],
			[1296, 'C', 'Yet Another Walking Robot', 1500, 'Coordinates and repeated states', 'Compare a walk with no revisit against one hitting the same coordinate three times.']
		]
	},
	{
		unitId: 'parsing',
		track: 2,
		entries: [
			[1494, 'A', 'ABC String', 900, 'Delimiter mapping and validation', 'Try a replacement that gives the right total balance but has a negative prefix.'],
			[1097, 'C', 'Yuhao and a Parenthesis', 1400, 'Unmatched delimiters', 'Test balanced strings, fragments with both unmatched kinds and opposite one-sided balances.'],
			[5, 'C', 'Longest Regular Bracket Sequence', 1900, 'Nested ranges', 'Try equal maximum lengths at different positions and a string with no valid pair.']
		]
	},
	{
		unitId: 'grid-graphs',
		track: 3,
		entries: [
			[520, 'B', 'Two Buttons', 1400, 'Shortest paths between integer states', 'Try a target below the start and an odd target above it.'],
			[377, 'A', 'Maze', 1600, 'Connectivity and flood fill', 'Block zero cells and all but one cell, then check that every remaining empty cell is connected.'],
			[601, 'A', 'The Two Routes', 1600, 'Graphs and complements', 'Check direct rail and direct road connections, plus a graph that leaves one vehicle stranded.']
		]
	},
	{
		unitId: 'enumeration-search',
		track: 3,
		entries: [
			[550, 'B', 'Preparing Olympiad', 1400, 'Constrained subsets', 'Try subsets at both inclusive score bounds and problems with equal difficulties.'],
			[1646, 'C', 'Factorials and Powers of Two', 1500, 'Subset enumeration and bit counts', 'Try a power of two, an exact factorial and a target where mixing both types helps.'],
			[1360, 'F', 'Spy-string', 1700, 'Bounded candidate search', 'Try an already-valid candidate and a case where every one-position change fails.']
		]
	},
	{
		unitId: 'dynamic-programming',
		track: 3,
		entries: [
			[455, 'A', 'Boredom', 1500, 'Adjacent-choice dynamic programming', 'Check duplicate values and groups separated by a missing value.'],
			[706, 'C', 'Hard problem', 1600, 'State transitions with costs', 'Try equal neighbours, an impossible order and a case where the cheapest immediate choice is worse later.'],
			[628, 'D', 'Magic Numbers', 2200, 'Digit dynamic programming', 'Check both inclusive endpoints and a leading position where the distinguished digit is forbidden.']
		]
	},
	{
		unitId: 'greedy-ranking',
		track: 3,
		entries: [
			[1256, 'D', 'Binary String Minimizing', 1500, 'Lexicographic greedy choices', 'Try an already sorted string, enough swaps to move every zero left and a budget that runs out mid-run.'],
			[915, 'C', 'Permute Digits', 1700, 'Bounded lexicographic construction', 'Try repeated digits, a shorter input than the bound and a matching prefix that forces a retreat.'],
			[600, 'C', 'Make Palindrome', 1800, 'Lexicographic tie-breaking', 'Try several odd letter counts and an odd-length result needing a centre letter.']
		]
	}
];

const codeforcesById = new Map<string, PracticeDrill>();

for (const { unitId, track, entries } of units) {
	for (const [contest, index, title, rating, topic, check] of entries) {
		codeforcesById.set(`cf:${contest}${index}`, {
			id: -(contest * 100 + index.charCodeAt(0)),
			unitId,
			track,
			title,
			topic,
			check,
			difficulty: rating <= 1000 ? 'Easy' : rating <= 1600 ? 'Medium' : 'Hard',
			url: `https://codeforces.com/problemset/problem/${contest}/${index}`
		});
	}
}

export const codeforcesDrills: PracticeDrill[] = [...codeforcesById.values()];

export function findCodeforcesDrill(id: string): PracticeDrill | undefined {
	return codeforcesById.get(id);
}
