export interface SolutionQuality {
	gems: 1 | 2 | 3;
	attemptId: string;
}

export type QualityStatus =
	| { status: 'pending' | 'unavailable' }
	| { status: 'rated'; gems: SolutionQuality['gems']; earned?: number };

export const qualityMilestones = [
	{ id: 'first-gem', title: 'First Quality Gem', gems: 1 },
	{ id: 'perfect-cut', title: 'Perfect Cut', perfectSolutions: 1 },
	{ id: 'ten-gems', title: 'Gem Collection', gems: 10 },
	{ id: 'five-perfect', title: 'Star Cut', perfectSolutions: 5 },
	{ id: '25-gems', title: 'Sapphire Shield', gems: 25 },
	{ id: '50-gems', title: 'Amber Crown', gems: 50 },
	{ id: 'fifteen-perfect', title: 'Diamond Laureate', perfectSolutions: 15 },
	{ id: '100-gems', title: 'Moonlit Crown', gems: 100 },
	{ id: '200-gems', title: 'Sunstone Crown', gems: 200 }
] as const;

export type GemArtwork = SolutionQuality['gems'] | (typeof qualityMilestones)[number]['id'];
