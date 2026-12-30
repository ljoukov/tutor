import { questionTrack } from './index.js';
import { isRoundCheck } from './round-one/index.js';
import { adaptiveExercise } from './skills.js';
import type { PracticeQuestion } from './types.js';
import type { AssessmentMode } from '#lib/progress/model.js';

/** Older checks retain their own draft keys, even if they now count only as practice. */
export function validCheckMode(id: string, mode: unknown): mode is AssessmentMode {
	return (mode === 'check' || mode === 'transfer') && (isRoundCheck(id) || adaptiveExercise(id)?.role === mode);
}

export function checkLabel(id: string, mode: AssessmentMode) {
	if (!isRoundCheck(id)) return mode === 'check' ? 'Warm-up' : 'Mixed practice';
	return mode === 'check' ? 'Quick check' : 'Mixed check';
}

export function blindTitle(question: PracticeQuestion) {
	if (!isRoundCheck(question.id) && adaptiveExercise(question.id)?.role === 'check') return question.title;
	const track = questionTrack(question);
	return track ? 'Question ' + track : 'Round One';
}
