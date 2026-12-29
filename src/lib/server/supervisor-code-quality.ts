import { earliestSolve, type ProgressMap } from '#lib/progress/model.js';
import type { QualityEntry, QualityReview } from '#lib/supervisor/code-quality.js';
import { dayAt } from '#lib/supervisor/report.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { reportProblem } from './report-problem.js';

export async function supervisorCodeQuality(uid: string, progressRead: Promise<ProgressMap | null>): Promise<QualityEntry[] | null> {
	const [progress, records] = await Promise.all([
		progressRead, learnerDocument(getFirestore(), uid).collection('codeQuality').get()
	]);
	if (!progress) return null;
	const byAttempt = new Map(records.docs.map((doc) => [doc.id, doc]));
	return Object.entries(progress).flatMap(([id, record]) => {
		const problem = reportProblem(id);
		const first = earliestSolve(record.firstSolved, record.best, record.latest);
		if (!problem || !record.solved || !first) return [];
		const { attemptId, recordedAt: solved, utcOffsetMinutes } = first;
		const row = byAttempt.get(attemptId);
		const review = row?.get('review') as QualityReview | undefined;
		return [{
			problem, attemptId, solved, date: dayAt(Date.parse(solved), utcOffsetMinutes),
			...(review && { review }),
			...(row?.get('noCode') && { noCode: true }),
			...(!review && record.bestQuality?.attemptId === attemptId && { previousScore: record.bestQuality.gems })
		}];
	}).sort((a, b) => b.solved.localeCompare(a.solved) || b.attemptId.localeCompare(a.attemptId));
}
