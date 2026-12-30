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
import codeforcesGradingCases from './coverage/codeforces-grading-cases.json';
import leetcodeGradingCases from './coverage/leetcode-grading-cases.json';
import { training2022To2026 } from './coverage/recent-exercises';
import { representationQuestions } from './representation-questions';
import { q1Bank } from './bank/q1';
import { q2StateBank } from './bank/q2-state';
import { q2StructuresBank } from './bank/q2-structures';
import { q3SearchBank } from './bank/q3-search';
import { q3CombineBank } from './bank/q3-combine';
import { ratedPractice } from './bank/rated-practice';
import { techniqueSteps } from './techniques/steps';
import { practice1 } from './techniques/practice1';
import { practice2 } from './techniques/practice2';
import { pilots } from './round-one/pilots';
import { practice3 } from './techniques/practice3';
import { units } from './units';
import type { PaperReference, PracticeQuestion, Track } from './types';

export { drills, findExternalDrill } from './coverage/related-drills';
export { paperReference, papers } from './papers';
export { studyDays } from './plan';
export { analysedProgrammingQuestions, getSkillEvidence, syllabusTactics } from './skill-evidence';
export { bioTracks, units } from './units';
export type * from './coverage-types';
export type * from './types';

const supplementalTests: Record<string, PracticeQuestion['tests']> = {
	...codeforcesGradingCases,
	...leetcodeGradingCases
};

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
	...ipscPractice,
	...q1Bank,
	...q2StateBank,
	...q2StructuresBank,
	...q3SearchBank,
	...q3CombineBank,
	...ratedPractice,
	...practice1,
	...practice2,
	...practice3,
	...techniqueSteps,
	...pilots
].map((question) => {
	const tests = supplementalTests[question.id];
	if (!tests) return question;
	const credit: PaperReference = Object.hasOwn(codeforcesGradingCases, question.id)
		? { label: 'Test data · Open R1', url: '/licenses/codeforces-grading-cases.txt' }
		: { label: 'Test data · NeuLab', url: '/licenses/leetcode-grading-cases.txt' };
	return { ...question, tests: [...question.tests, ...tests], sourceRefs: [...question.sourceRefs, credit] };
});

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
