import type { RoundTechnique } from '#lib/curriculum/round-one/index.js';
import { techniques } from '#lib/curriculum/techniques/index.js';
import { contests } from '#lib/curriculum/techniques/codeforces.js';
import { reservedExercise } from '#lib/papers/reserve.js';
import type { Track } from '#lib/curriculum/types.js';

const guides = new Map(techniques.map(guide => [guide.id, guide]));

// Apply the same exclusions to the search index and to the expanded guide.
// Even a search result for a reserved year would give away the relevant method.
export function materialFor(item: RoundTechnique, reserved: ReadonlySet<number>) {
	const visible = (id: string) => !reservedExercise(id, reserved);
	const parts = item.parts.flatMap(key => {
		const track = Number(key[0]) as Track;
		const year = Number(key.slice(2, 6));
		const part = key.slice(6);
		return reserved.has(year) ? [] : [{
			year, track, part, id: year + '-q' + track + part, label: year + ' Q' + track + '(' + part + ')'
		}];
	});
	const source = item.guide && guides.get(item.guide);
	const guide = source && source.papers.some(([year]) => !reserved.has(year)) ? source : undefined;
	return {
		parts, guide, practice: item.practice.filter(visible), steps: item.steps.filter(visible),
		contests: contests.filter(link => link.technique === item.guide)
	};
}
