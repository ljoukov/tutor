import type { OfficialPaper, PaperReference, Track } from './types';

type PaperTopics = [title: string, skill: string, showTitle?: false][];

const topics: [number, PaperTopics][] = [
	[2007, [
		["Cards", "Count equal pairs and target-sum subsets"],
		["Mu Torere", "Enumerate legal moves and trace a two-player strategy"],
		["String rewriting", "Compose substitution counts and find characters without expansion"],
	]],
	[2008, [
		["Goldbach Conjecture", "Sieve primes and count unordered pairs"],
		["Enigma Machine", "Apply reversible permutations and step rotating state"],
		["Shirts", "Find shortest paths over permutations"],
	]],
	[2009, [
		["Digit Words", "Recognise ordered subsequences"],
		["Puzzle Game", "Find connected groups, remove them and refill a board"],
		["Child’s Play", "Count ordered compositions and unrank them"],
	]],
	[2010, [
		["Anagram Numbers", "Compare decimal digit counts after multiplication"],
		["Die Tipping", "Track die orientation, grid values and turn rules"],
		["Juggl(ug)ing", "Search fill, empty and pour states for a shortest solution"],
	]],
	[2011, [
		["Fibonacci Letters", "Iterate a recurrence with modular letter values"],
		["Accordion Patience", "Simulate stacks with priority-dependent legal moves"],
		["Upside-Down", "Count and rank complementary mirrored digits"],
	]],
	[2012, [
		["Distinct Prime Factorisation", "Find prime factors and use each once"],
		["On the Right Track", "Route through junctions with changing switch state"],
		["Number Ladder", "Search a graph defined by distances between letter counts"],
	]],
	[2013, [
		["Watching the Clock", "Find when two modular progressions meet"],
		["Neutron", "Apply ordered sliding moves and test game outcomes"],
		["Unlock", "Solve a modular grid with local button effects"],
	]],
	[2014, [
		["Lucky Numbers", "Sieve by deleting positions while keeping their order"],
		["Loops", "Trace coloured tile connections and detect closed cycles"],
		["Increasing Passwords", "Count and unrank increasing combinations"],
	]],
	[2015, [
		["Block Palindromes", "Count splits with matching prefixes and suffixes"],
		["Battleships", "Place pieces in order under overlap and adjacency constraints"],
		["Modern Art", "Rank and unrank permutations with repeated items"],
	]],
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
		["False Plan", "Count completions to find the nth string", false],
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
	2007: [2, 3, 5],
	2008: [2, 3, 5],
	2009: [2, 3, 5],
	2010: [2, 3, 5],
	2011: [2, 3, 5],
	2012: [2, 3, 5],
	2013: [2, 3, 5],
	2014: [2, 3, 4],
	2015: [2, 3, 5],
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

const historicalFileNames: Record<number, [exam: string, marks: string]> = {
	2007: ['bio07exam.pdf', 'bio07marks.pdf'],
	2010: ['bio-10-exam.pdf', 'bio-10-marks.pdf'],
	2011: ['bio2011-Round1-Exam.pdf', 'bio2011-Round1-Marks.pdf']
};

export const papers: OfficialPaper[] = topics.map(([year, items]) => {
	const base = `https://www.olympiad.org.uk/papers/${year}/bio/`;
	const stem = `bio${String(year % 100).padStart(2, '0')}`;
	const [exam, marks] = historicalFileNames[year] ?? [`${stem}-exam.pdf`, `${stem}-marks.pdf`];
	return {
		year,
		url: `${base}${exam}`,
		answerUrl: `${base}${marks}`,
		questions: tracks.map((number) => {
			const [title, skill, showTitle] = items[number - 1];
			return { number, title, skill, showTitle };
		})
	};
});

export function paperReference(year: number, question?: string): PaperReference {
	const paper = papers.find((entry) => entry.year === year);
	if (!paper) throw new Error(`Missing Round One paper for ${year}`);
	const track = Number(question?.match(/Q([123])/)?.[1]) as Track;
	const page = questionPages[year]?.[track - 1];
	const entry = paper.questions[track - 1];
	const title = entry?.showTitle === false ? undefined : entry?.title;
	return {
		year,
		label: question ? [`${year} ${question}`, title].filter(Boolean).join(' · ') : `${year} Round One`,
		url: page ? `${paper.url}#page=${page}` : paper.url,
		answerUrl: paper.answerUrl,
		question
	};
}
