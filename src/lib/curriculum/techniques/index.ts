import { q1 } from './q1';
import { q2 } from './q2';
import { q3 } from './q3';
import type { Track } from '../types';
import type { Technique } from './types';
import type { ProgressMap } from '../../progress/model';

function byQuestion(track: Track, entries: Technique[]) {
	return entries.map(entry => ({
		...entry, track,
		exercises: [...(entry.foundations ?? []), ...entry.practice],
		// The most recent occurrence determines placement even for a recurring method.
		papers: [...entry.papers].sort(([a], [b]) => b - a)
	}));
}

export const techniques = [...byQuestion(1, q1), ...byQuestion(2, q2), ...byQuestion(3, q3)]
	.sort((a, b) => b.papers[0][0] - a.papers[0][0] || a.track - b.track);

export function techniqueProgress(progress: ProgressMap, track: Track) {
	const topics = techniques.filter(item => item.track === track);
	// One exercise can support several methods. Count each exercise only once within a track.
	const ids = [...new Set(topics.flatMap(item => item.exercises))];
	return {
		total: ids.length, solved: ids.filter(id => progress[id]?.solved).length,
		methods: topics.map(({ id, title, practice, foundations = [] }) => ({
			id, title, total: practice.length, solved: practice.filter(key => progress[key]?.solved).length,
			steps: foundations.length, stepsSolved: foundations.filter(key => progress[key]?.solved).length
		}))
	};
}
