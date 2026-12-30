import type { DocumentReference, Transaction } from '@google-cloud/firestore';
import { findQuestion } from '#lib/curriculum/index.js';
import { canContinueCheck, type PracticeAttempt, type QuestionProgress } from '#lib/progress/model.js';
import { submissionCases } from '#lib/python/submission-cases.js';
import { learnerAskScope } from './ask-evidence.js';
import { checkSnapshotMatches } from './problem-snapshots.js';

/**
 * The browser knows about help used in this tab. The account may also have a
 * guided problem view, a saved practice draft or an Ask reply on another device.
 * Bound every lookup by the submission time so a delayed upload retains its credit.
 */
async function priorGuidance(tx: Transaction, learner: DocumentReference, attempt: PracticeAttempt) {
	const { questionId, problemSnapshot } = attempt;
	const at = Date.parse(attempt.recordedAt);
	const [days, drafts, threads] = await Promise.all([
		tx.get(learner.collection('problemTimes').doc(questionId).collection('days')
			.where('day', '<=', Math.floor(at / 86_400_000)).select('formulations', 'first')),
		tx.getAll(...['practice', 'check', 'transfer'].map(mode => learner.collection('pythonDrafts').doc(questionId + ':' + mode)),
			{ fieldMask: ['assisted', 'updatedAt', 'code'] }),
		tx.get(learnerAskScope(learner, 'exercise/' + questionId).collection('threads').select())
	]);
	for (const day of days.docs) {
		const forms: { pointer: string; first: number }[] = day.get('formulations') ?? [];
		if (forms.some(form => form.first * 1000 <= at && form.pointer !== problemSnapshot)) return true;
		if (!forms.length && day.get('first') * 1000 <= at) return undefined;
	}
	if (drafts.some((draft, i) => draft.exists && draft.get('updatedAt') <= at &&
		(draft.get('assisted') || i === 0 && draft.get('code')?.trim()))) return true;
	const replies = await Promise.all(threads.docs.map(thread => tx.get(thread.ref.collection('turns')
		.where('answeredAt', '<=', at).select('notice'))));
	return replies.some(page => page.docs.some(turn => !turn.get('notice')));
}

export async function verifyCheck(tx: Transaction, learner: DocumentReference, previous: QuestionProgress | undefined, attempt: PracticeAttempt): Promise<PracticeAttempt> {
	const { assessment, checkSession, ...ordinary } = attempt;
	if (assessment?.assistance !== 'none') return attempt;
	const question = findQuestion(attempt.questionId);
	// Keep the solve and its original timestamp even when we cannot verify a check.
	if (!checkSession || !question || submissionCases(question).length !== attempt.totalCases ||
		!checkSnapshotMatches(attempt.questionId, attempt.problemSnapshot)) return ordinary;
	const prior = previous && previous.latest.recordedAt <= attempt.recordedAt ? previous : undefined;
	const guidance = !canContinueCheck(prior, checkSession) || await priorGuidance(tx, learner, attempt);
	if (guidance === undefined) return ordinary;
	return guidance ? { ...attempt, assessment: { ...assessment, assistance: 'used' } } : attempt;
}
