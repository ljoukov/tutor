import type { Track } from './types';
import { foundationStepIds } from './foundation-steps';
import { simulationStepIds } from './simulation-steps';
import { searchStepIds } from './search-steps';
import { countingStepIds } from './counting-steps';
import { platformStepIds } from './platform-steps';

export const courseStages = [
	{ id: 'foundations', title: 'Foundations', description: 'Turn a precisely worded rule into a short, tested Python program.' },
	{ id: 'simulation', title: 'State and simulation', description: 'Choose a representation, trace one move and model repeated updates.' },
	{ id: 'search', title: 'Search and counting', description: 'Define states, avoid repeated work and count whole branches at once.' },
	{ id: 'exam', title: 'Mixed practice', description: 'Combine techniques independently and explain why the program works.' }
] as const;

export type CourseStage = typeof courseStages[number]['id'];

export interface Lesson {
	id: string;
	stage: CourseStage;
	title: string;
	focus: string;
	checkpoints: [string, string];
	steps: string[];
	exercises: string[];
	written: RegExp;
	track?: Track;
}

const applications: Omit<Lesson, 'steps'>[] = [
	{
		id: 'scan-input', stage: 'foundations', title: 'Input, output and one pass',
		focus: 'Read only the requested input and turn each item into an update to a small amount of state.',
		checkpoints: ['Track the current run and the best run as separate values.', 'Test one item, all identical items and the best result at the end.'],
		exercises: ['longest-run', 'look-and-say'], written: /run length|single.?pass|consecutive|odd.?one|suffix boundary/i, track: 1
	},
	{
		id: 'integer-rules', stage: 'foundations', title: 'Integer rules and rounding',
		focus: 'Use division, remainder, factors and integer ceilings to translate exact numerical rules.',
		checkpoints: ['Write down the difference between rounding each step and rounding only the final value.', 'Test exact multiples, a remainder of one and the smallest valid value.'],
		exercises: ['repayment-rounding', 'distinct-factor-summary', 'fraction-walk'], written: /divisib|rounding|remainder|prime|factor|fraction|gcd|ceiling/i, track: 1
	},
	{
		id: 'digits-and-symbols', stage: 'foundations', title: 'Digits, strings and representations',
		focus: 'Choose when to keep a value as text and when to convert it to an integer.',
		checkpoints: ['Separate a symbol’s position from its value and state whether positions start at zero or one.', 'Use carry boundaries and the first position in the next block as test cases.'],
		exercises: ['letter-recurrence', 'next-mirror', 'sequence-digit'], written: /carry|digits?|encod|palindrom|symbol|representation|inverse/i, track: 1
	},
	{
		id: 'simultaneous-updates', stage: 'foundations', title: 'Adjacent rules and update order',
		focus: 'Work with all overlapping pairs while keeping the old state available.',
		checkpoints: ['Draw a row of three values and label which pairs share the centre value.', 'Test the case where an in-place update would contaminate the next pair.'],
		exercises: ['adjacent-colours', 'position-sieve'], written: /overlap|simultane|adjacent|local rule/i, track: 1
	},
	{
		id: 'ordered-state', stage: 'simulation', title: 'Lists, queues and circular state',
		focus: 'Represent what changes each turn, including the active position and order of the remaining items.',
		checkpoints: ['Write a one-turn trace before choosing a list or queue.', 'Move past the end of a list, remove an item and test the last remaining item.'],
		exercises: ['deck-translator', 'badge-stacks', 'rail-switch-log', 'ipsc-last-in-queue'], written: /circular|wrap|queue|permutation cycle|stack order/i, track: 2
	},
	{
		id: 'rules-and-ties', stage: 'simulation', title: 'Turns, ties and state changes',
		focus: 'Translate a multi-step rule into separate state transitions with an explicit order.',
		checkpoints: ['Name what is read and what changes within each turn.', 'Prepare a tie case and trace what happens if no legal move remains.'],
		exercises: ['board-claims', 'maximum-slides', 'seeded-fleet', 'labelled-cube-walk'], written: /tie|turn order|state transition|ownership|orientation|legal move/i, track: 2
	},
	{
		id: 'grid-rules', stage: 'simulation', title: 'Grid updates, regions and boundaries',
		focus: 'Separate geometry, adjacency and effects such as scoring or gravity.',
		checkpoints: ['Choose a coordinate convention and test a corner before testing an interior piece.', 'Distinguish a shared edge from an edge bordering empty space.'],
		exercises: ['safe-regions', 'relief-cascade', 'triangular-tile-boundary'], written: /grid|region|gravity|tiles?|shared edge|boundar|perimeter/i, track: 2
	},
	{
		id: 'nested-input', stage: 'simulation', title: 'Parsing and nested structures',
		focus: 'Treat brackets and separators as structure, then carry depth or length through the parse.',
		checkpoints: ['Trace when a nested group opens and closes.', 'Test a one-element group, two sibling groups and the end of a deeply nested group.'],
		exercises: ['ipsc-left-to-right-calculator', 'nested-lookup'], written: /pars|delimit|bracket|nested|expand|token/i, track: 2
	},
	{
		id: 'repeat-state', stage: 'simulation', title: 'Cycles and event-driven simulation',
		focus: 'Identify the whole repeating state and jump between the events that can change it.',
		checkpoints: ['Keep the phase or next scheduled update in the state.', 'Compare two prefixes that look the same on screen but have different next events.'],
		exercises: ['repeating-pairs', 'dial-reunion', 'pipe-circuits'], written: /cycle|period|event|clock|termination/i, track: 2
	},
	{
		id: 'shortest-routes', stage: 'search', title: 'States, neighbours and shortest routes',
		focus: 'Turn a puzzle into an implicit graph and use breadth-first search for unit-cost moves.',
		checkpoints: ['Define a key that uniquely identifies a state and list only legal neighbours.', 'Mark states as visited when queued and give an example with two shortest routes.'],
		exercises: ['bag-of-letters-route', 'tray-transfers', 'ipsc-counting-shortest-sorts'], written: /shortest|breadth.first|reachab|path|neighbour|graph/i, track: 3
	},
	{
		id: 'enumerate', stage: 'search', title: 'Enumeration and symmetry',
		focus: 'Enumerate small cases systematically and choose a canonical representative when different paths produce the same answer.',
		checkpoints: ['Count two different ways to reach the same candidate.', 'State a condition that proves a partial candidate cannot become valid.'],
		exercises: ['equal-weight-kits', 'joined-tiles', 'shape-assembly', 'bounded-packs'], written: /enumerat|symmetr|deduplic|prun|candidate|construct/i, track: 3
	},
	{
		id: 'count', stage: 'search', title: 'Count without listing',
		focus: 'Replace an expanding search tree with reusable counts for the remaining choices.',
		checkpoints: ['Write the smallest state that preserves all constraints on future choices.', 'Compare a hand count, an exhaustive program and the cached recurrence on a tiny input.'],
		exercises: ['one-rise-numbers', 'symmetric-fragments', 'balanced-mirrors'], written: /memo|recurren|count|combinator|finite state/i, track: 3
	},
	{
		id: 'rank', stage: 'search', title: 'Greedy choices, rank and unrank',
		focus: 'Count whole prefix blocks to decide which choice contains the requested position.',
		checkpoints: ['Choose an explicit ordering and define the first allowed rank.', 'Test a rank at the end of one block and one immediately after it.'],
		exercises: ['ordered-subsets', 'word-rank', 'multiset-lineup', 'first-parking-list'], written: /greedy|rank|lexicograph|prefix|ordering/i, track: 3
	},
	{
		id: 'bounded-counts', stage: 'search', title: 'Bounded counts and digit DP',
		focus: 'Count constrained sequences under a length or numeric bound without enumerating them.',
		checkpoints: ['Track whether a chosen prefix still equals the bound.', 'Test leading zeros, equal bounds and the smallest prefix that frees later choices.'],
		exercises: ['no-rising-triple', 'limited-run-rank', 'single-drop-rank'], written: /smallest valid number above|unrank numbers from transition counts|consecutive ranked numbers with a digit-distance/i, track: 3
	},
	{
		id: 'event-and-constraints', stage: 'search', title: 'Event search and forced choices',
		focus: 'Combine exact arithmetic and state search when time or modular constraints force the next step.',
		checkpoints: ['Update all tied events before comparing states.', 'Reduce repeated operations to remainders and distinguish guessed values from forced values.'],
		exercises: ['clock-intervals', 'duet-scheduler', 'tri-state-panel'], written: /clock|event|forced|modulo|eliminat|congruence/i, track: 3
	},
	{
		id: 'mixed-one', stage: 'exam', title: 'Mixed practice · Read, model, search',
		focus: 'Try a Q1 implementation, a Q2 simulation and a Q3 search under one shared time limit. Leave time to attempt a text problem independently, even if a program is unfinished.',
		checkpoints: ['Get a small case working and record which cases pass at the full limits.', 'Write an answer with enough reasoning for someone else to check it.'],
		exercises: ['sequence-digit', 'ring-draft', 'shelf-cycle-distance'], written: /invariant|termination|construct|reachab|legal move/i
	},
	{
		id: 'mixed-two', stage: 'exam', title: 'Mixed practice · Test the limits',
		focus: 'Test harder boundaries, state transitions and counting. When you want to check your pacing, use Paper practice to sit an unseen three-hour paper without Ask. Record both coding and written marks using that paper’s scheme.',
		checkpoints: ['Keep a working version for small cases and test the full limits before calling it complete.', 'Attempt written parts on their own and check which marks your reasoning earns.'],
		exercises: ['base-multiplier-catalogue', 'safe-transfer', 'parking-preference-rank'], written: /complexity|large|maximum|upper bound|worst case|counterexample/i
	},
	{
		id: 'written-reasoning', stage: 'exam', title: 'Explain, construct and disprove',
		focus: 'Practise the written marks that a correct program alone cannot earn.',
		checkpoints: ['Give a concrete construction or counterexample and show every required property.', 'State the invariant or stopping condition and explain why it survives one step.'],
		exercises: [], written: /proof|reason|invariant|construct|counterexample|impossib|justify|show/i
	}
];

const stepsByTopic = { ...foundationStepIds, ...simulationStepIds, ...searchStepIds, ...countingStepIds };

export const courseLessons: Lesson[] = applications.map((lesson) => {
	const steps = (stepsByTopic[lesson.id] ?? []).flatMap((id) => [id, ...(platformStepIds[id] ?? [])]);
	return { ...lesson, steps, exercises: [...steps, ...lesson.exercises] };
});
