import { questions } from '#lib/curriculum/index.js';
import { papers } from '#lib/curriculum/papers.js';
import type { ProgressMap } from '#lib/progress/model.js';

// Start with contrasting recent papers whose close variants overlap relatively
// little with beginner lessons. Already attempted source families stay open.
const preferred = [2021, 2018, 2015, 2011, 2014];
const priority = [...new Set([...preferred, ...papers.map(({ year }) => year).reverse()])];

// These foundations cite papers for further reading. They neither adapt
// the original rules nor disclose the key step in the corresponding task.
const foundations = new Set(['numbered-dial', 'tray-slide-distance', 'ribbon-rank', 'ribbon-at-position',
	'follow-the-notes', 'ribbon-block', 'quarter-turn-log', 'courier-returns', 'queue-in-ticks',
	'counter-queue', 'open-neighbours', 'next-room-layer', 'fewest-corridors', 'cube-trail',
	'three-key-counter', 'two-stamps', 'tray-neighbours', 'lc-733-flood-fill', 'lc-841-keys-and-rooms']);
const sourceYears = new Map(questions.filter(({ id }) => !foundations.has(id)).map(({ id, sourceRefs }) =>
	[id, [...new Set(sourceRefs.flatMap(ref => ref.year ? [ref.year] : []))]]
));

export function exerciseYears(id: string): number[] {
	const written = /^(?:paper-)?(\d{4})-q[1-3][a-f]$/.exec(id);
	return written ? [Number(written[1])] : sourceYears.get(id) ?? [];
}

export function reservedExercise(id: string, reserved: ReadonlySet<number>) {
	return exerciseYears(id).some(year => reserved.has(year));
}

export function reserveFromIds(ids: string[], opened: readonly number[] = []) {
	const seen = new Set(ids.flatMap(exerciseYears));
	// Releasing a paper is deliberate. Do not silently replace it with a paper
	// whose methods may already have appeared while browsing the archive.
	return new Set(priority.filter(year => !seen.has(year)).slice(0, 2).filter(year => !opened.includes(year)));
}

export function reservedYears(progress: ProgressMap | undefined, opened: readonly number[] = []) {
	// A prior attempt can change which years are protected. Do not briefly
	// reveal a fallback year before the learner's history arrives.
	return progress ? reserveFromIds(Object.keys(progress), opened) : new Set(priority);
}

export function practiceLinks<T extends { id: string }>(items: readonly T[], reserved: ReadonlySet<number>) {
	return items.filter(({ id }) => !reservedExercise(id, reserved));
}
