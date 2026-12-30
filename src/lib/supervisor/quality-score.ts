import { aspects, type QualityReview } from './code-quality.js';

/** The lowest assessed level determines the score. Optional polish is still clear. */
export function qualityScore(review: QualityReview): 1 | 2 | 3 {
	const ratings = aspects.map(({ key }) => review[key]);
	return ratings.includes('concern') ? 1 : ratings.includes('refine') ? 2 : 3;
}
