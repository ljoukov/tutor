import { paperReference } from './papers';
import type { PaperReference, Track } from './types';

const strings = 'strings-digits';
const arithmetic = 'integer-arithmetic';
const simulation = 'state-simulation';
const parsing = 'parsing';
const graphs = 'grid-graphs';
const search = 'enumeration-search';
const dp = 'dynamic-programming';
const ranking = 'greedy-ranking';

type UnitId = typeof strings | typeof arithmetic | typeof simulation | typeof parsing |
	typeof graphs | typeof search | typeof dp | typeof ranking;
type QuestionThemes = [primary: UnitId, ...secondary: UnitId[]];

// Part A only. A question contributes its main method and explicitly named supporting skills.
const paperThemes: [year: number, first: QuestionThemes, second: QuestionThemes, third: QuestionThemes][] = [
	[2007, [search], [simulation, search], [dp, parsing]],
	[2008, [arithmetic], [simulation, arithmetic], [graphs]],
	[2009, [strings], [simulation, graphs], [ranking, dp]],
	[2010, [strings, arithmetic], [simulation, graphs], [graphs]],
	[2011, [arithmetic], [simulation], [ranking, strings]],
	[2012, [arithmetic], [simulation, graphs], [graphs, strings]],
	[2013, [arithmetic], [simulation, graphs], [search, arithmetic]],
	[2014, [simulation, arithmetic], [graphs], [ranking]],
	[2015, [dp, strings], [simulation, graphs], [ranking, search]],
	[2016, [arithmetic], [simulation, graphs], [graphs, arithmetic]],
	[2017, [strings], [simulation, graphs], [dp, search]],
	[2018, [arithmetic], [simulation, arithmetic], [graphs]],
	[2019, [strings, arithmetic], [simulation, graphs], [ranking, search]],
	[2020, [strings], [simulation, graphs, parsing], [ranking, dp]],
	[2021, [parsing, strings], [simulation, graphs], [graphs]],
	[2022, [arithmetic, strings], [simulation, graphs], [ranking, dp]],
	[2023, [arithmetic], [graphs, search], [graphs]],
	[2024, [strings, arithmetic], [parsing, dp], [ranking, dp]],
	[2025, [strings, search], [simulation, graphs], [search, arithmetic]],
	[2026, [arithmetic, graphs], [simulation, arithmetic], [dp, strings]]
];

const tracks = [1, 2, 3] as const;

export const analysedProgrammingQuestions = paperThemes.length * tracks.length;

export function getSkillEvidence(unitId: string) {
	const matches = paperThemes.flatMap(([year, ...topics]) => tracks.flatMap((track) => {
		const themes = topics[track - 1];
		return themes.some((theme) => theme === unitId) ? [{
			year,
			track,
			primary: themes[0] === unitId,
			reference: paperReference(year, `Q${track}(a)`)
		}] : [];
	}));

	return {
		unitId,
		years: [...new Set(matches.map(({ year }) => year))],
		primaryQuestions: matches.filter(({ primary }) => primary).length,
		relatedQuestions: matches.length,
		references: matches.map(({ reference }) => reference)
	};
}

export type SkillStage = 'foundation' | 'state-modelling' | 'search-and-count' | 'synthesis';

export interface SyllabusTactic {
	id: string;
	stage: SkillStage;
	title: string;
	practiceFocus: string;
	sourceRefs: PaperReference[];
}

function refs(...questions: [year: number, track: Track, parts?: string][]): PaperReference[] {
	return questions.map(([year, track, parts = 'a']) => paperReference(year, `Q${track}(${parts})`));
}

export const syllabusTactics: SyllabusTactic[] = [
	{
		id: 'exact-io', stage: 'foundation', title: 'Exact input and output',
		practiceFocus: 'Read one contest-style input, write only the result, and prove the empty, smallest or equal case is handled.',
		sourceRefs: refs([2013, 1], [2016, 1], [2026, 1])
	},
	{
		id: 'matching-representations', stage: 'foundation', title: 'Subsequences and frequency counts',
		practiceFocus: 'Decide whether order, adjacency or multiplicity matters before matching values.',
		sourceRefs: refs([2007, 1], [2009, 1], [2010, 1], [2012, 3])
	},
	{
		id: 'exact-arithmetic', stage: 'foundation', title: 'Integer rounding, modular cycles and divisibility',
		practiceFocus: 'Keep exact arithmetic through wrap, carry and rounding. Find the first positive repeat of a modular state.',
		sourceRefs: refs([2012, 1], [2013, 1], [2018, 1], [2022, 1])
	},
	{
		id: 'digits-prefixes', stage: 'foundation', title: 'Carry and mirrored prefixes',
		practiceFocus: 'Sort cases by digit width, mirror the fixed prefix, and test the transition across a run of nines.',
		sourceRefs: refs([2011, 3], [2019, 1], [2024, 1], [2025, 1])
	},
	{
		id: 'runs-and-pairs', stage: 'foundation', title: 'Run grouping and adjacent reductions',
		practiceFocus: 'Process one old row at a time and compare it with a tiny hand trace before looping.',
		sourceRefs: refs([2017, 1], [2020, 1])
	},
	{
		id: 'circular-order', stage: 'state-modelling', title: 'Circular lists, queues and fixed tie rules',
		practiceFocus: 'Choose a fixed origin and track wrap-around, removals and where the next operation starts.',
		sourceRefs: refs([2007, 2], [2011, 2], [2018, 2], [2026, 2])
	},
	{
		id: 'transition-state', stage: 'state-modelling', title: 'One deterministic transition',
		practiceFocus: 'Put reads, mutations and tie breaks in an explicit order. Trace both the pre-state and output state.',
		sourceRefs: refs([2007, 2], [2017, 2], [2022, 2], [2025, 2])
	},
	{
		id: 'move-orient', stage: 'state-modelling', title: 'Orientation and persistent controls',
		practiceFocus: 'Separate location, heading, orientation and mutable controls. Check whether an update can change a later move.',
		sourceRefs: refs([2008, 2], [2010, 2], [2012, 2], [2019, 2])
	},
	{
		id: 'grids-update', stage: 'state-modelling', title: 'Regions, removal and expiry',
		practiceFocus: 'Discover all affected cells first, then apply changes in the order required by the model.',
		sourceRefs: refs([2009, 2], [2016, 2], [2019, 2], [2023, 2], [2025, 2])
	},
	{
		id: 'parse-structure', stage: 'state-modelling', title: 'Recursive structure and parsing',
		practiceFocus: 'State the grammar or recursive definition, identify base cases, and test a valid inner expression inside a larger one.',
		sourceRefs: refs([2007, 3], [2020, 2], [2021, 1], [2024, 2])
	},
	{
		id: 'skip-expansion', stage: 'search-and-count', title: 'Skip recursively expanded blocks',
		practiceFocus: 'Count the length or size of a block before emitting it. Subtract whole blocks and recurse only into the selected one.',
		sourceRefs: refs([2007, 3], [2024, 1], [2024, 2])
	},
	{
		id: 'bfs-states', stage: 'search-and-count', title: 'Shortest paths in implicit state graphs',
		practiceFocus: 'Identify one complete state and one legal edge. Mark states on enqueue and check a graph with several routes to the same state.',
		sourceRefs: refs([2008, 3], [2010, 3], [2012, 3], [2016, 3], [2021, 3], [2023, 3])
	},
	{
		id: 'multi-paths', stage: 'search-and-count', title: 'Reachability, layer counts and maximum distance',
		practiceFocus: 'Separate visit order from path length, then add the layer, count or farthest-distance statistic the question asks for.',
		sourceRefs: refs([2008, 3, 'b,c'], [2012, 3, 'c'], [2018, 3], [2021, 3, 'b,c'])
	},
	{
		id: 'enumerate-prune', stage: 'search-and-count', title: 'Systematic enumeration and duplicate removal',
		practiceFocus: 'Choose a canonical representation. Compare candidate counts with a complete hand list before adding pruning.',
		sourceRefs: refs([2007, 1], [2015, 3], [2019, 3], [2023, 2])
	},
	{
		id: 'memoise-state', stage: 'search-and-count', title: 'Count completions from a state',
		practiceFocus: 'Name exactly what is being counted. Derive the base case, use only the future-relevant fields and cache repeat states.',
		sourceRefs: refs([2009, 3], [2017, 3], [2020, 3], [2024, 3])
	},
	{
		id: 'rank-unrank', stage: 'synthesis', title: 'Rank or unrank by prefix counts',
		practiceFocus: 'Count the completions of candidate prefixes in order, then use blocks to skip to the desired one-based rank.',
		sourceRefs: refs([2011, 3], [2014, 3], [2015, 3], [2020, 3], [2022, 3], [2024, 3])
	},
	{
		id: 'bounded-digits', stage: 'synthesis', title: 'Digit DP with a tight upper bound',
		practiceFocus: 'Track whether the prefix still equals the bound, whether a real digit has started and any adjacency constraint.',
		sourceRefs: refs([2011, 3], [2024, 1], [2026, 3])
	},
	{
		id: 'modular-constraints', stage: 'synthesis', title: 'Eliminate forced choices in modular constraints',
		practiceFocus: 'Reduce repeated operations to residue counts. Guess a small boundary and propagate the forced rows, or eliminate variables in the linear system.',
		sourceRefs: refs([2013, 3])
	},
	{
		id: 'event-search', stage: 'synthesis', title: 'State search with exact event times',
		practiceFocus: 'Jump to the next event, update all events tied at that time, and deduplicate states using integer-scaled or rational time.',
		sourceRefs: refs([2025, 3])
	},
	{
		id: 'written-reasoning', stage: 'synthesis', title: 'Construct, prove and check by hand',
		practiceFocus: 'Build one witness, justify completeness or give a counterexample. Practise explaining an invariant with a minimal example.',
		sourceRefs: refs([2007, 3, 'c,d'], [2014, 2, 'd'], [2016, 3, 'd'], [2020, 3, 'c'], [2025, 2, 'c,d'], [2026, 3, 'd'])
	}
];
