import { findQuestion } from './index';
import { trackOneSteppingStones } from './stepping-stones/track-one';
import { trackTwoSteppingStones } from './stepping-stones/track-two';
import { trackThreeSteppingStones } from './stepping-stones/track-three';

export interface SteppingStone {
	id: string;
	title: string;
	href: string;
	reason: string;
}

type Prerequisite = readonly [id: string, reason: string];
type SteppingStoneGraph = ReadonlyMap<string, readonly Prerequisite[]>;

// Each link rehearses a specific part of its target. It is optional practice,
// independent of bank order, assessment eligibility and recorded progress.
export const steppingStoneLinks: SteppingStoneGraph = new Map<string, readonly Prerequisite[]>([
	...Object.entries(trackOneSteppingStones),
	...Object.entries(trackTwoSteppingStones),
	...Object.entries(trackThreeSteppingStones)
]);

export function steppingStonesForQuestion(id: string): SteppingStone[] {
	return (steppingStoneLinks.get(id) ?? []).flatMap(([sourceId, reason]) => {
		const question = findQuestion(sourceId);
		return question ? [{ id: sourceId, title: question.title, href: '/practice/' + encodeURIComponent(sourceId), reason }] : [];
	});
}
