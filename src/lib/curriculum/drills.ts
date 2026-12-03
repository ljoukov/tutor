import catalogue from './drill-catalogue.json';
import type { PracticeDrill, Track } from './types';

const unitsByTopic: Record<string, string> = {
	'Digits & carry': 'strings-digits',
	'String rules': 'strings-digits',
	'Repeat & combine': 'strings-digits',
	'Number codes': 'integer-arithmetic',
	'Exact arithmetic': 'integer-arithmetic',
	'Counts & decisions': 'integer-arithmetic',
	'Rule-by-rule updates': 'state-simulation',
	'Arrays & queues': 'state-simulation',
	'Stacks & parsing': 'parsing',
	'Grid moves & shapes': 'grid-graphs',
	'Board checks & regions': 'grid-graphs',
	'Graphs & queues': 'grid-graphs',
	'Shortest paths': 'grid-graphs',
	'Tiny enumeration': 'enumeration-search',
	'Counting': 'dynamic-programming',
	'Digits & constraints': 'dynamic-programming',
	'Dynamic programming (DP)': 'dynamic-programming'
};

const tracks = [1, 2, 3] as const satisfies readonly Track[];

export const drills: PracticeDrill[] = tracks.flatMap((track) =>
	catalogue[track - 1].map(({ id, topic, title, slug, difficulty, check }) => ({
		id,
		track,
		unitId: unitsByTopic[topic],
		topic,
		title,
		url: `https://leetcode.com/problems/${slug}/`,
		difficulty: difficulty as PracticeDrill['difficulty'],
		check
	}))
);
