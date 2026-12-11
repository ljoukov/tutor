import { trackOneRatings } from './difficulty-ratings/track-one';
import { trackTwoRatings } from './difficulty-ratings/track-two';
import { trackThreeRatings } from './difficulty-ratings/track-three';
import { writtenRatings } from './difficulty-ratings/written';
import { paperWrittenRatings } from './difficulty-ratings/paper-written';

export const difficulties = ['Easy', 'Medium', 'Hard'] as const;
export type Difficulty = (typeof difficulties)[number];

export interface ProblemRating {
	difficulty: Difficulty;
	reason: string;
	score: number;
	source: 'codeforces' | 'bio' | 'written';
}

export type ProblemRatingLabel = Omit<ProblemRating, 'reason'>;

type RatingEntry = readonly [score: number, reason: string, source?: 'codeforces'];
type RatingGroup = Readonly<Record<Difficulty, Readonly<Record<string, RatingEntry>>>>;

function indexRatings(source: 'bio' | 'written', ...groups: RatingGroup[]) {
	const index = new Map<string, ProblemRating>();
	for (const group of groups) {
		for (const difficulty of difficulties) {
			for (const [id, [score, reason, published]] of Object.entries(group[difficulty])) {
				if (index.has(id)) throw new Error(`Duplicate difficulty rating for ${id}`);
				index.set(id, { difficulty, reason, score, source: published ?? source });
			}
		}
	}
	return index;
}

const coding = indexRatings('bio', trackOneRatings, trackTwoRatings, trackThreeRatings);
const written = indexRatings('written', writtenRatings);
const paperWritten = new Map<string, ProblemRating>(Object.entries(paperWrittenRatings).map(([id, [score, reason]]) => [
	'paper-' + id, { difficulty: score <= 1000 ? 'Easy' : score <= 1400 ? 'Medium' : 'Hard', score, reason, source: 'written' }
]));

export function codingDifficulty(id: string) {
	return coding.get(id)?.difficulty;
}

export function writtenDifficulty(id: string) {
	return writtenDifficultyRating(id)?.difficulty;
}

export function codingDifficultyRating(id: string) {
	return coding.get(id);
}

export function writtenDifficultyRating(id: string) {
	return written.get(id) ?? paperWritten.get(id);
}
