import q1 from './q1.json';
import q2 from './q2.json';
import q3 from './q3.json';
import type { Track } from '../types.js';

// Attempts belong to the learner. Each competition maps that history onto its own curriculum.
export const curriculumVersion = 'bio-round-one/2026.1';

export interface RoundTechnique {
	id: string;
	title: string;
	criterion: string;
	guide?: string;
	/** Official part references, e.g. 3-2021c. A reference is not a mark or a pass. */
	parts: string[];
	/** Direct applications. Checks are the subset with discriminating test cases. */
	practice: string[];
	checks: string[];
	/** Preparatory exercises never confer independent credit for the target. */
	steps: string[];
}

export interface RoundTopic {
	id: string;
	track: Track;
	title: string;
	aim: string;
	recent: number;
	prerequisites: string[];
	techniques: RoundTechnique[];
}

function forTrack(track: Track, topics: Omit<RoundTopic, 'track'>[]): RoundTopic[] {
	return topics.map(topic => ({ ...topic, track }));
}

export const roundTopics = [...forTrack(1, q1), ...forTrack(2, q2), ...forTrack(3, q3)];
const checks = new Set(roundTopics.flatMap(topic => topic.techniques.flatMap(item => item.checks)));

export function isRoundCheck(id: string) {
	return checks.has(id);
}
