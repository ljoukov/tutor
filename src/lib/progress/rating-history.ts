import { codingDifficultyRating, type ProblemRatingLabel } from '#lib/curriculum/difficulty.js';
import { findQuestion, questionTrack, type Track } from '#lib/curriculum/index.js';
import { localDay } from './activity.js';
import type { ProgressMap } from './model.js';
import { firstSolves } from './solve-milestones.js';

interface RatedSolve {
	id: string;
	title: string;
	track: Track;
	rating: ProblemRatingLabel;
	at: number;
	day: string;
}

// Use today's problem scale consistently across the series, including older
// submissions. A replay or a later independent check cannot add another point.
export function ratedSolves(progress: ProgressMap): RatedSolve[] {
	const solves: RatedSolve[] = [];
	for (const first of firstSolves(progress)) {
		const id = first.questionId;
		const question = findQuestion(id);
		if (!question) continue;
		const rating = codingDifficultyRating(id);
		const track = questionTrack(question);
		if (!track || !rating) continue;
		const at = Date.parse(first.recordedAt);
		const day = localDay(new Date(at), first.utcOffsetMinutes ?? 0);
		solves.push({ id, title: question.title, track, rating, at, day });
	}
	return solves;
}

export function ratingHistory(solves: RatedSolve[], track?: Track) {
	const rows = track ? solves.filter(row => row.track === track) : solves;
	const scores = rows.map(row => row.rating.score);
	const count = scores.length;
	const peak = count ? Math.max(...scores) : undefined;
	const average = (end: number) => {
		const group = scores.slice(Math.max(0, end - 5), end);
		return Math.round(group.reduce((a, b) => a + b, 0) / group.length);
	};
	const recent = count ? average(count) : undefined;
	const change = count >= 10 && recent !== undefined ? recent - average(count - 5) : undefined;
	// A minimum span keeps identical scores centred and small changes in proportion.
	const low = count ? Math.min(...scores) : 800;
	const high = peak ?? 1200;
	const step = Math.max(100, Math.ceil((high - low) / 400) * 100);
	const middle = Math.round((high + low) / 200) * 100;
	const ticks = [middle + step * 2, middle + step, middle, middle - step, middle - step * 2];
	const y = (score: number) => 100 * (ticks[0] - score) / (4 * step);
	const points = rows.map((row, index) => ({
		...row,
		x: count === 1 ? 50 : 100 * index / (count - 1),
		y: y(row.rating.score),
		averageY: index >= 4 ? y(average(index + 1)) : undefined
	}));
	return { points, ticks, recent, change, peak, count };
}
