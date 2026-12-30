import { q1 } from './q1';
import { q2 } from './q2';
import { q3 } from './q3';
import type { Track } from '../types';
import type { Technique } from './types';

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
