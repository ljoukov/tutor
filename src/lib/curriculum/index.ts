import { additionalQuestions } from './additional-questions';
import { coreQuestions } from './core-questions';
import { foundationSteps } from './foundation-steps';
import { simulationSteps } from './simulation-steps';
import { searchSteps } from './search-steps';
import { countingSteps } from './counting-steps';
import { platformSteps } from './platform-steps';
import { training2011To2015 } from './coverage/early-exercises';
import { training2016To2021 } from './coverage/middle-exercises';
import { training2007To2010 } from './coverage/old-exercises';
import { ipscPractice } from './coverage/platform-drills.ipsc';
import { training2022To2026 } from './coverage/recent-exercises';
import { representationQuestions } from './representation-questions';
import { units } from './units';
import type { PracticeQuestion, Track } from './types';

export { getPaperCoverage, paperCoverage } from './coverage';
export { drills, findExternalDrill } from './coverage/related-drills';
export { paperReference, papers } from './papers';
export { studyDays } from './plan';
export { analysedProgrammingQuestions, getSkillEvidence, syllabusTactics } from './skill-evidence';
export { bioTracks, units } from './units';
export type * from './coverage-types';
export type * from './types';

export const questions = [
	...foundationSteps,
	...simulationSteps,
	...searchSteps,
	...countingSteps,
	...platformSteps,
	...coreQuestions,
	...representationQuestions,
	...additionalQuestions,
	...training2007To2010,
	...training2011To2015,
	...training2016To2021,
	...training2022To2026,
	...ipscPractice
];

export function findQuestion(id: string) {
	return questions.find((question) => question.id === id);
}

export function findUnit(id: string) {
	return units.find((unit) => unit.id === id);
}

export function questionTrack(question: PracticeQuestion): Track | undefined {
	for (const reference of question.sourceRefs) {
		const associated = /^Q([123])/.exec(reference.question ?? '');
		if (associated) return Number(associated[1]) as Track;
	}
	return findUnit(question.unitId)?.track;
}
