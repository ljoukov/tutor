import { additionalQuestions } from './additional-questions';
import { coreQuestions } from './core-questions';
import { representationQuestions } from './representation-questions';
import { units } from './units';

export { drills } from './drills';
export { paperReference, papers } from './papers';
export { studyDays } from './plan';
export { bioTracks, units } from './units';
export type * from './types';

export const questions = [...coreQuestions, ...representationQuestions, ...additionalQuestions];

export function findQuestion(id: string) {
	return questions.find((question) => question.id === id);
}

export function findUnit(id: string) {
	return units.find((unit) => unit.id === id);
}
