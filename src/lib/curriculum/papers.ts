import type { OfficialPaper, PaperReference, Track } from './types';

type PaperTopics = [title: string, skill: string][];

const topics: [number, PaperTopics][] = [
	[2016, [
		["Promenade Fractions", "Track fraction bounds with exact integer arithmetic"],
		["Migration", "Queue cascades across a sparse square grid"],
		["Prime Connections", "Find shortest paths in an implicit graph of primes"],
	]],
	[2017, [
		["Coloured Triangles", "Repeated adjacent-pair reduction"],
		["Dots and Boxes", "Grid edges, ownership and extra turns"],
		["Mystery Parcel", "Count packings with exact item and weight totals"],
	]],
	[2018, [
		["Debt Repayment", "Monthly update and ceiling rounding"],
		["Decoder Ring", "Circular removals and shifting lookup"],
		["Serial Numbers", "BFS over legal swaps; farthest reachable distance"],
	]],
	[2019, [
		["Palindromic Numbers", "Digit mirroring, carry and long inputs"],
		["Trail", "Direction, obstacles and expiry order"],
		["Block-chain", "Constrained permutations and prefix counts"],
	]],
	[2020, [
		["Roman Look-and-Say", "Group runs and apply a string rewrite"],
		["Alpha Complex", "Build a graph, then track a parity-based walk"],
		["False Plan", "Count completions to find the nth string"],
	]],
	[2021, [
		["Down Pat", "Recursive string splits and reversal"],
		["Tri-iso-game", "Triangular cells and perimeter traversal"],
		["Window Dressing", "Shortest paths over arrangements"],
	]],
	[2022, [
		["Decrypt", "Undo a toy letter transform with modular arithmetic"],
		["Game of Drones", "Hex edges, shared ownership and tie rules"],
		["Parking", "Count choices and unrank preference lists"],
	]],
	[2023, [
		["Zeckendorf Representation", "Generate Fibonacci numbers; greedy selection"],
		["Pentominoes", "Translate, test contact and deduplicate shapes"],
		["Dreaming Spires", "Shortest paths over four stacks"],
	]],
	[2024, [
		["Integer Strings", "Locate a digit in a concatenated sequence"],
		["Parsing Lists", "Nested grammar and lazy index evaluation"],
		["Word Game", "Count suffixes to rank a word"],
	]],
	[2025, [
		["Palindromic Sums", "Find a minimal sum and apply tie rules"],
		["Safe Haven", "Circular setup, components and ordered ties"],
		["Short Fuse", "Enumerate event states and deduplicate times"],
	]],
	[2026, [
		["Grid Notation", "Base-5 coordinates and orientation"],
		["Playing Codes", "Precise deck shuffles, indexing and rotations"],
		["Raindrop Numbers", "Bounded counting with digit DP"],
	]],
];

const questionPages: Record<number, [number, number, number]> = {
	2016: [2, 3, 5],
	2017: [2, 3, 5],
	2018: [2, 3, 4],
	2019: [2, 3, 5],
	2020: [2, 3, 5],
	2021: [2, 3, 5],
	2022: [2, 3, 5],
	2023: [2, 3, 5],
	2024: [2, 3, 4],
	2025: [2, 3, 5],
	2026: [2, 3, 5]
};

const tracks = [1, 2, 3] as const;

export const papers: OfficialPaper[] = topics.map(([year, items]) => {
	const base = `https://www.olympiad.org.uk/papers/${year}/bio/bio${year % 100}`;
	return {
		year,
		url: `${base}-exam.pdf`,
		answerUrl: `${base}-marks.pdf`,
		questions: tracks.map((number) => ({
			number,
			title: items[number - 1][0],
			skill: items[number - 1][1]
		}))
	};
});

export function paperReference(year: number, question?: string): PaperReference {
	const paper = papers.find((entry) => entry.year === year);
	if (!paper) throw new Error(`Missing Round One paper for ${year}`);
	const track = Number(question?.match(/Q([123])/)?.[1]) as Track;
	const page = questionPages[year]?.[track - 1];
	return {
		year,
		label: question ? `${year} ${question} · ${paper.questions[track - 1]?.title}` : `${year} Round One`,
		url: page ? `${paper.url}#page=${page}` : paper.url,
		answerUrl: paper.answerUrl,
		question
	};
}
