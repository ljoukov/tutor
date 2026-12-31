import type { ProgressOverview } from './overview.js';
import { qualityMilestones, type GemArtwork } from './quality.js';
import type { SolveGroup } from './solve-milestones.js';
import type { Trophy, TrophyId } from './trophies.js';

type Artwork = { kind: 'trophy'; art: TrophyId }
	| { kind: 'badge'; art: SolveGroup['kind'] }
	| { kind: 'gem'; art: GemArtwork };

export type Award = Omit<Trophy, 'art'> & Artwork;
export type Collection = { name: string; levels: Award[] };
export type Category = 'trophies' | 'solve-badges' | 'quality-gems';

function shelf(id: Category, name: string, label: string, groups: Collection[], total?: number) {
	const awards = groups.flatMap(g => g.levels);
	const earned = awards.filter(a => a.earned);
	const latest = earned.filter(a => a.receipt).sort((a, b) =>
		Date.parse(b.receipt!.at) - Date.parse(a.receipt!.at))[0] ?? earned.at(-1);
	// Compare only the first outstanding step of each collection.
	const next = groups.flatMap(g => g.levels.filter(a => !a.earned).slice(0, 1))
		.sort((a, b) => b.current / b.target - a.current / a.target)[0];
	return {
		id, name, label, groups, awards, next, earned: earned.length, count: total ?? earned.length,
		featured: latest ?? next ?? awards[0]
	};
}

export function awardShelves(trophies: Trophy[], milestones: SolveGroup[], quality: ProgressOverview['quality']) {
	const sets = new Map<TrophyId, Collection>();
	for (const trophy of trophies) {
		const group = sets.get(trophy.art) ?? { name: trophy.title, levels: [] as Award[] };
		group.levels.push({ ...trophy, kind: 'trophy' });
		sets.set(trophy.art, group);
	}
	const badges = milestones.map(({ kind, count, title, badges }) => ({
		name: title,
		levels: badges.map((b): Award => ({
			kind: 'badge', art: kind, level: b.tier, id: kind + '-' + b.tier,
			title: b.title, description: b.description, target: b.target, current: Math.min(count, b.target),
			earned: !!b.earnedAt,
			receipt: b.earnedAt && b.questionId ? { at: b.earnedAt, attemptId: b.attemptId, id: b.questionId } : undefined
		}))
	}));
	const perfect = quality.rated.filter(q => q.gems === 3).length;
	const gems = qualityMilestones.map((item): Collection => {
		const target = 'gems' in item ? item.gems : item.perfectSolutions;
		const current = Math.min('gems' in item ? quality.gems : perfect, target);
		const description = 'gems' in item
			? target === 1 ? 'Earn your first gem' : 'Earn ' + target + ' gems'
			: target === 1 ? 'Earn three gems on one solution' : 'Earn three gems on ' + target + ' solutions';
		return { name: item.title, levels: [{
			kind: 'gem', art: item.id, level: 1, id: item.id, title: item.title,
			description, earned: current === target, current, target
		}] };
	});
	return [
		shelf('trophies', 'Trophies', 'Achievements', [...sets.values()]),
		shelf('solve-badges', 'Badges', 'Solve badges', badges),
		shelf('quality-gems', 'Gems', 'Quality Gems', gems, quality.gems)
	];
}

export function highest(group: Collection) {
	return group.levels.findLast(a => a.earned) ?? group.levels[0];
}
