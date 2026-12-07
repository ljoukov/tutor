import { findQuestion } from '#lib/curriculum/index.js';
import { getFirestore, learnerDocument } from './firestore.js';

const dayMs = 86_400_000;
const outcomes = ['passed', 'wrong-answer', 'syntax-error', 'runtime-error', 'timeout', 'stopped', 'runner-error'] as const;

type Outcomes = Record<string, number>;
interface ActivitySummary {
	questionId: string;
	runs: Outcomes;
	submissions: Outcomes;
	activeSeconds: number;
}

function addOutcomes(target: Outcomes, source?: Outcomes) {
	for (const name of outcomes) {
		const count = source?.[name];
		if (typeof count === 'number' && Number.isSafeInteger(count) && count > 0) {
			target[name] = (target[name] ?? 0) + count;
		}
	}
}

export async function recommendationActivity(account: string, offsetMinutes = 0, now = Date.now()) {
	const db = getFirestore();
	const days = learnerDocument(db, account).collection('activityDays');
	const local = now + offsetMinutes * 60_000;
	const dates = Array.from({ length: 28 }, (_, age) => age).map((age) => new Date(local - age * dayMs).toISOString().slice(0, 10));
	const records = await db.getAll(...dates.map((date) => days.doc(date)));
	const activity = new Map<string, ActivitySummary>();
	for (const record of records) {
		const resources = record.get('resources') as Record<string, {
			engagedSeconds?: number; runOutcomes?: Outcomes; submitOutcomes?: Outcomes;
		}> | undefined;
		for (const [questionId, summary] of Object.entries(resources ?? {})) {
			if (!findQuestion(questionId)) continue;
			const item = activity.get(questionId) ?? { questionId, runs: {}, submissions: {}, activeSeconds: 0 };
			addOutcomes(item.runs, summary.runOutcomes);
			addOutcomes(item.submissions, summary.submitOutcomes);
			const seconds = summary.engagedSeconds;
			if (typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds > 0) {
				item.activeSeconds += seconds;
			}
			if (item.activeSeconds || Object.keys(item.runs).length || Object.keys(item.submissions).length) activity.set(questionId, item);
		}
	}
	return [...activity.values()];
}
