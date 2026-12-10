import { findQuestion, questions } from './index';
import { courseLessons } from './topics';
import type { AdaptiveExercise, PracticeQuestion, Track } from './types';

export type { AdaptiveExercise } from './types';
export type ExerciseRole = AdaptiveExercise['role'];

export interface Skill {
	id: string;
	title: string;
	track: Track;
	check: readonly string[];
	prerequisites: readonly string[];
	applications: readonly string[];
	transfer: readonly string[];
}

type ContextualExercise = readonly [id: string, context: string];
type SkillDefinition = Pick<Skill, 'id' | 'title' | 'track'> & {
	check: readonly ContextualExercise[];
	prerequisites: readonly ContextualExercise[];
	applications: readonly ContextualExercise[];
	transfer: readonly ContextualExercise[];
};

// The teaching path uses these fixed choices. A problem added to the bank can
// supply more evidence for a skill without creating a new progress milestone.
const definitions: readonly SkillDefinition[] = [
	{
		id: 'scan-input', title: 'Read and scan input', track: 1,
		check: [['next-ticket', 'ticket-counter'], ['vote-cards', 'voting-rows']],
		prerequisites: [['display-reading', 'meter-reading'], ['two-baskets', 'basket-counts']],
		applications: [['longest-run', 'letter-runs'], ['score-after-each-round', 'running-scores']],
		transfer: [['look-and-say', 'group-encoding']]
	},
	{
		id: 'integer-rules', title: 'Exact arithmetic', track: 1,
		check: [['packing-trays', 'tray-capacity']],
		prerequisites: [['two-even-piles', 'even-decompositions']],
		applications: [['square-flooring', 'floor-tiles'], ['repayment-rounding', 'loan-balances']],
		transfer: [['tile-address', 'tile-coordinates'], ['distinct-factor-summary', 'factor-counts']]
	},
	{
		id: 'digits-and-symbols', title: 'Digits and representations', track: 1,
		check: [['counter-wheels', 'counter-carry'], ['shortened-labels', 'word-abbreviations']],
		prerequisites: [['read-the-label', 'digit-positions']],
		applications: [['sequence-digit', 'numeric-positions'], ['letter-recurrence', 'alphabet-codes']],
		transfer: [['base-multiplier-catalogue', 'base-digit-multisets'], ['next-mirror', 'mirror-numbers'], ['roman-run-counts', 'roman-rewrites']]
	},
	{
		id: 'simultaneous-updates', title: 'Overlapping rules', track: 1,
		check: [['gaps-between-readings', 'sensor-readings']],
		prerequisites: [['stone-removals', 'colour-runs']],
		applications: [['adjacent-colours', 'colour-reductions'], ['last-two-digits', 'digit-reductions']],
		transfer: [['position-sieve', 'survivor-positions'], ['one-ink-tick', 'ink-grid']]
	},
	{
		id: 'ordered-state', title: 'Queues and circular state', track: 2,
		check: [['counter-queue', 'service-line']],
		prerequisites: [['numbered-dial', 'dial-positions']],
		applications: [['cut-and-deal', 'rotating-deck'], ['rail-switch-log', 'rail-switches']],
		transfer: [['ring-draft', 'circular-draft'], ['badge-stacks', 'stack-merges'], ['tree-rotors', 'coded-tree-walk']]
	},
	{
		id: 'rules-and-ties', title: 'Turns and tie-breaks', track: 2,
		check: [['shortest-checkout', 'checkout-ties']],
		prerequisites: [['quarter-turn-log', 'heading-updates']],
		applications: [['board-claims', 'board-ownership'], ['maximum-slides', 'successive-slides']],
		transfer: [['labelled-cube-walk', 'cube-orientation'], ['river-claims', 'territory-selection']]
	},
	{
		id: 'grid-rules', title: 'Grid updates and regions', track: 2,
		check: [['open-neighbours', 'grid-edges']],
		prerequisites: [['courier-returns', 'coordinate-updates']],
		applications: [['safe-regions', 'occupied-regions'], ['drop-a-column', 'column-gravity']],
		transfer: [['triangular-tile-boundary', 'triangular-boundaries'], ['shape-cavities', 'enclosed-regions'], ['hex-edge-rounds', 'shared-hexagon-edges']]
	},
	{
		id: 'nested-input', title: 'Parsing nested input', track: 2,
		check: [['partner-bracket', 'matching-brackets']],
		prerequisites: [['deepest-brackets', 'depth-counting'], ['ipsc-left-to-right-calculator', 'arithmetic-tokens']],
		applications: [['lc-394-decode-string', 'repeat-markup']],
		transfer: [['nested-lookup', 'indexed-group-lookup']]
	},
	{
		id: 'repeat-state', title: 'Cycles and repeated state', track: 2,
		check: [['two-step-dial', 'alternating-dial']],
		prerequisites: [['follow-the-notes', 'follow-a-pointer']],
		applications: [['repeating-route', 'repeating-commands'], ['dial-reunion', 'paired-dials']],
		transfer: [['shuffle-and-split', 'permutation-shuffles'], ['pipe-circuits', 'pipe-connectivity']]
	},
	{
		id: 'shortest-routes', title: 'Shortest paths', track: 3,
		check: [['nearest-marked-station', 'closest-marked-station'], ['fewest-corridors', 'corridor-graph'], ['tray-slide-distance', 'sliding-tiles']],
		prerequisites: [['next-room-layer', 'corridor-graph'], ['tray-neighbours', 'sliding-tiles']],
		applications: [['cf-520b-two-buttons', 'numeric-transformations'], ['tray-transfers', 'stack-transfers']],
		transfer: [
			['bag-of-letters-route', 'letter-multisets'], ['bracket-swaps', 'conditional-adjacent-swaps'], ['jump-corridor', 'power-of-two-routes'],
			['sealed-jugs', 'jug-volumes'], ['shelf-cycle-distance', 'shelf-reordering']
		]
	},
	{
		id: 'enumerate', title: 'Enumeration and symmetry', track: 3,
		check: [['stamp-value-pairs', 'stamp-pairs']],
		prerequisites: [['two-stamps', 'stamp-pairs']],
		applications: [['lc-90-subsets-ii', 'multiset-selections'], ['bead-rings', 'ring-rotations']],
		transfer: [['shape-assembly', 'tile-poses'], ['joined-tiles', 'tile-poses'], ['equal-weight-kits', 'equal-weight-groups']]
	},
	{
		id: 'count', title: 'Counting without listing', track: 3,
		check: [['closed-landing', 'obstructed-jumps']],
		prerequisites: [['stepping-stones-small', 'small-jumps'], ['lc-70-climbing-stairs', 'small-jumps']],
		applications: [['three-blue-flags', 'constrained-letters'], ['lc-494-target-sum', 'signed-sums']],
		transfer: [['pattern-in-trail', 'string-subsequences'], ['bounded-packs', 'bounded-allocations'], ['rewritten-prefix-counts', 'rewrite-prefixes'], ['separated-picks', 'ordered-selections']]
	},
	{
		id: 'rank', title: 'Rank and unrank', track: 3,
		check: [['ribbon-rank', 'ribbon-ordering']],
		prerequisites: [['ribbon-block', 'ribbon-ordering']],
		applications: [['ribbon-at-position', 'ribbon-ordering'], ['ordered-subsets', 'subset-ordering']],
		transfer: [['word-rank', 'weighted-words'], ['parking-preference-rank', 'parking-preferences'], ['rank-composition', 'integer-compositions']]
	},
	{
		id: 'bounded-counts', title: 'Counting under a bound', track: 3,
		check: [['bank-count-badge-drops', 'alphabetical-badge-drops'], ['lc-902-digit-set', 'allowed-digits']],
		prerequisites: [['three-key-counter', 'keypad-codes']],
		applications: [['neighbouring-digits', 'neighbour-restrictions'], ['seven-window', 'digit-occurrences']],
		transfer: [['no-rising-triple', 'monotone-subsequences'], ['single-drop-rank', 'single-transition-numbers'], ['one-rise-numbers', 'single-transition-numbers']]
	},
	{
		id: 'event-and-constraints', title: 'Events and forced choices', track: 3,
		check: [['bell-events', 'periodic-events']],
		prerequisites: [['cf-633a-ebony-and-ivory', 'integer-constraints']],
		applications: [['ring-lights', 'forced-lamp-presses'], ['clock-intervals', 'countdown-clocks']],
		transfer: [['duet-scheduler', 'variable-speed-jobs'], ['tri-state-panel', 'modular-grid']]
	}
];

function ids(exercises: readonly ContextualExercise[]) {
	return exercises.map(([id]) => id);
}

export const skills: readonly Skill[] = definitions.map(({ check, prerequisites, applications, transfer, ...info }) => ({
	...info, check: ids(check), prerequisites: ids(prerequisites), applications: ids(applications), transfer: ids(transfer)
}));

const bySkill = new Map(skills.map((skill) => [skill.id, skill]));
const byTopic = new Map(courseLessons.map((lesson) => [lesson.id, lesson]));
const placement = new Map<string, AdaptiveExercise>();

for (const definition of definitions) {
	const groups = [
		['check', definition.check],
		['prerequisite', definition.prerequisites],
		['application', definition.applications],
		['transfer', definition.transfer]
	] as const;
	for (const [role, exercises] of groups) {
		for (const [id, context] of exercises) {
			if (!placement.has(id)) placement.set(id, { skillId: definition.id, role, context });
		}
	}
}

for (const lesson of courseLessons) {
	if (!bySkill.has(lesson.id)) continue;
	for (const id of lesson.exercises) {
		if (!placement.has(id)) {
			const role = lesson.steps.includes(id) ? 'prerequisite' : 'application';
			placement.set(id, { skillId: lesson.id, role, context: id });
		}
	}
}

export function skillById(id: string) {
	return bySkill.get(id);
}

export function adaptiveExercise(questionId: string): AdaptiveExercise | undefined {
	return placement.get(questionId) ?? findQuestion(questionId)?.adaptive;
}

export function exercisesForSkill(skillId: string, role?: ExerciseRole): PracticeQuestion[] {
	const curated = [...placement].flatMap(([id, item]) => {
		if (item.skillId !== skillId || (role && item.role !== role)) return [];
		const question = findQuestion(id);
		return question ? [question] : [];
	});
	const bank = questions.filter(({ adaptive }) => adaptive?.skillId === skillId && (!role || adaptive.role === role));
	return [...curated, ...bank];
}

export function guidedExercises(topic: string): readonly string[] {
	const skill = skillById(topic);
	if (!skill) return byTopic.get(topic)?.exercises ?? [];
	return [skill.check[0], skill.prerequisites[0], skill.applications[0]];
}
