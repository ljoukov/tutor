export interface SolutionQuality {
	gems: 1 | 2 | 3;
	attemptId: string;
}

export type QualityStatus =
	| { status: 'pending' | 'unavailable' }
	| { status: 'rated'; gems: SolutionQuality['gems']; earned?: number };

export const qualityMilestones = [
	{ id: 'first-gem', title: 'First Quality Gem', target: 'Earn 1 gem', reached: (total: number) => total >= 1 },
	{ id: 'perfect-cut', title: 'Perfect Cut', target: 'Earn 3 on one solution', reached: (_total: number, scores: number[]) => scores.includes(3) },
	{ id: 'ten-gems', title: 'Gem Collection', target: 'Earn 10 gems', reached: (total: number) => total >= 10 }
] as const;

export type GemArtwork = SolutionQuality['gems'] | (typeof qualityMilestones)[number]['id'];
