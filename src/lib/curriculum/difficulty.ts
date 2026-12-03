import { trackOneRatings } from './difficulty-ratings/track-one';
import { trackTwoRatings } from './difficulty-ratings/track-two';
import { trackThreeRatings } from './difficulty-ratings/track-three';
import { writtenRatings } from './difficulty-ratings/written';

export const difficulties = ['Easy', 'Medium', 'Hard'] as const;
export type Difficulty = (typeof difficulties)[number];

function indexRatings(...groups: Readonly<Record<Difficulty, readonly string[]>>[]) {
	const index = new Map<string, Difficulty>();
	for (const group of groups) {
		for (const difficulty of difficulties) {
			for (const id of group[difficulty]) {
				if (index.has(id)) throw new Error(`Duplicate difficulty rating for ${id}`);
				index.set(id, difficulty);
			}
		}
	}
	return index;
}

const coding = indexRatings(trackOneRatings, trackTwoRatings, trackThreeRatings);
const written = indexRatings(writtenRatings);

export function codingDifficulty(id: string) {
	return coding.get(id);
}

export function writtenDifficulty(id: string) {
	return written.get(id);
}
