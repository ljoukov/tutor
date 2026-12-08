import { FieldPath, type Query } from '@google-cloud/firestore';
import type { FeedbackTheme, StudentFeedback } from '#lib/feedback/model.js';
import { feedbackItems, feedbackSummaryStatus, feedbackThemes } from './feedback-store.js';
import { getFirestore, learnerDocument } from './firestore.js';

const pageSize = 30;

export async function readStudentFeedback(learnerId: string) {
	const items = feedbackItems(getFirestore()).where('learnerId', '==', learnerId);
	const records = await items.get();
	return records.docs.map((doc) => doc.data() as StudentFeedback).sort((a, b) => b.at - a.at);
}

export async function readFeedbackDashboard(page: number, theme: string | null) {
	const db = getFirestore();
	const items = feedbackItems(db);
	const pending = items.where('themeId', '==', null);
	// Theme detail lists the complete set of source reports, with pagination.
	const selected: Query = theme ? items.where('themeId', '==', theme) : pending;
	const [status, themes, count, matched] = await Promise.all([
		feedbackSummaryStatus(db).get(), feedbackThemes(db).orderBy('updatedAt', 'desc').get(),
		pending.count().get(), theme ? selected.count().get() : null
	]);
	const total = (matched ?? count).data().count;
	const pages = Math.max(1, Math.ceil(total / pageSize));
	const index = Math.min(page, pages - 1);
	const reports = await selected.orderBy(FieldPath.documentId(), 'desc').offset(index * pageSize).limit(pageSize).get();
	const rows = reports.docs.map((doc) => doc.data() as StudentFeedback).sort((a, b) => b.at - a.at);
	const uids = [...new Set(rows.map(({ learnerId }) => learnerId))];
	const profiles = uids.length ? await db.getAll(...uids.map((uid) => learnerDocument(db, uid)), { fieldMask: ['identity.name'] }) : [];
	const names = new Map(uids.map((uid, index) => [uid, profiles[index].get('identity.name') as string | undefined]));
	return {
		pending: count.data().count, running: (status.get('until') ?? 0) > Date.now(),
		failed: status.get('failed') === true, startedAt: Number(status.get('startedAt') ?? 0), completedAt: (status.get('completedAt') as number | undefined) ?? null,
		themes: themes.docs.map((doc) => doc.data() as FeedbackTheme),
		reports: rows.map((row) => ({ ...row, name: names.get(row.learnerId) ?? 'Student' })),
		page: index, pages
	};
}
