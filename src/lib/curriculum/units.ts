import { paperReference } from './papers';
import type { CurriculumUnit } from './types';

export const units: CurriculumUnit[] = [
	{
		id: 'strings-digits',
		track: 1,
		title: 'Strings and digits',
		description: 'Translate an exact rule into code, then check short inputs, group boundaries and carry.',
		objectives: ['Read and print the requested format', 'Track adjacent pairs and runs', 'Handle carries and one-based positions'],
		sourceRefs: [paperReference(2017, 'Q1(a)'), paperReference(2019, 'Q1(a)'), paperReference(2020, 'Q1(a)'), paperReference(2024, 'Q1(a)')]
	},
	{
		id: 'integer-arithmetic',
		track: 1,
		title: 'Exact arithmetic',
		description: 'Use integer arithmetic for rounding, modular rules, fractions and number representations.',
		objectives: ['Avoid floating-point rounding errors', 'Convert an index or a letter with modular arithmetic', 'Check a greedy number representation with small examples'],
		sourceRefs: [paperReference(2016, 'Q1(a)'), paperReference(2018, 'Q1(a)'), paperReference(2022, 'Q1(a)'), paperReference(2023, 'Q1(a)'), paperReference(2026, 'Q1(a)')]
	},
	{
		id: 'state-simulation',
		track: 2,
		title: 'Simulation and updates',
		description: 'Choose a representation for a changing state and apply updates in the order the question defines.',
		objectives: ['Trace a full transition by hand', 'Handle circular indices and ordered ties', 'Check the state after each step'],
		sourceRefs: [paperReference(2017, 'Q2(a)'), paperReference(2018, 'Q2(a)'), paperReference(2019, 'Q2(a)'), paperReference(2022, 'Q2(a)'), paperReference(2026, 'Q2(a)')]
	},
	{
		id: 'parsing',
		track: 2,
		title: 'Parsing and stacks',
		description: 'Read a nested input, match its delimiters and evaluate only the part you need.',
		objectives: ['Identify the grammar before coding', 'Track nested structure with a stack or recursion', 'Resolve indices without expanding a large result'],
		sourceRefs: [paperReference(2024, 'Q2(a)')]
	},
	{
		id: 'grid-graphs',
		track: 3,
		title: 'Grids, graphs and shortest paths',
		description: 'Recognise connected regions and turn legal moves into a shortest-path search.',
		objectives: ['Represent positions and arrangements as states', 'Mark states when they enter a queue', 'Count steps when moves have equal cost'],
		sourceRefs: [paperReference(2016, 'Q3(a)'), paperReference(2018, 'Q3(a)'), paperReference(2021, 'Q3(a)'), paperReference(2023, 'Q3(a)'), paperReference(2025, 'Q2(a)')]
	},
	{
		id: 'enumeration-search',
		track: 3,
		title: 'Enumeration and search',
		description: 'Generate each candidate once, prune impossible branches and compare with a tiny hand list.',
		objectives: ['Define what makes two candidates the same', 'Track what remains to be placed', 'Prune only after checking the rule on a small case'],
		sourceRefs: [paperReference(2019, 'Q3(a)'), paperReference(2023, 'Q2(a)'), paperReference(2025, 'Q3(a)')]
	},
	{
		id: 'dynamic-programming',
		track: 3,
		title: 'Dynamic programming',
		description: 'Count valid completions by recording the smallest state that determines the remaining choices.',
		objectives: ['State what a cached value counts', 'Define base cases before transitions', 'Carry the previous digit and upper-bound flag when needed'],
		sourceRefs: [paperReference(2017, 'Q3(a)'), paperReference(2020, 'Q3(a)'), paperReference(2024, 'Q3(a)'), paperReference(2026, 'Q3(a)')]
	},
	{
		id: 'greedy-ranking',
		track: 3,
		title: 'Ranking and ordered choices',
		description: 'Count the candidates under each prefix, then use those counts to find a rank or a particular candidate.',
		objectives: ['Count the valid completions of a prefix', 'Use lexicographic order to skip entire groups', 'Check the first, last and one-based ranks'],
		sourceRefs: [paperReference(2020, 'Q3(a)'), paperReference(2022, 'Q3(a)'), paperReference(2024, 'Q3(a)')]
	}
];

export const bioTracks = [
	{ number: 1, title: 'Short implementation' },
	{ number: 2, title: 'Simulation and modelling' },
	{ number: 3, title: 'Algorithmic problem solving' }
] as const;
