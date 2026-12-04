import { FieldPath, type Query } from '@google-cloud/firestore';
import { error } from '@sveltejs/kit';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import type { TextCompletion, TextGrade } from '#lib/progress/text-completion.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import type { PageServerLoad } from './$types';

const pageSize = 25;
type CodingResult = Pick<PracticeAttempt, 'questionId' | 'recordedAt' | 'passed' |
	'passedCases' | 'totalCases' | 'utcOffsetMinutes'>;
type WrittenResult = Pick<TextCompletion, 'questionId' | 'recordedAt' | 'utcOffsetMinutes'> & {
	grade?: Pick<TextGrade, 'verdict'>;
};
type HistoryAttempt =
	| (CodingResult & { attemptId: string; kind: 'code' })
	| (Omit<WrittenResult, 'grade'> & {
		attemptId: string;
		kind: 'text';
		title: string;
		available: boolean;
		verdict: TextGrade['verdict'] | 'reviewed';
	});
type Cursor = { recordedAt: string; id: string; kind: HistoryAttempt['kind'] };

function parseCursor(value: string | null): Cursor | null {
	if (!value) return null;
	const [recordedAt, id, kind = 'code', extra] = value.split('~');
	if (extra !== undefined || (kind !== 'code' && kind !== 'text') || !id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;
	const timestamp = Date.parse(recordedAt);
	return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === recordedAt ? { recordedAt, id, kind } : null;
}

function readPage(query: Query, kind: HistoryAttempt['kind'], cursor: Cursor | null) {
	const sorted = query.orderBy('recordedAt', 'desc').orderBy(FieldPath.documentId(), 'desc');
	if (!cursor) return sorted.limit(pageSize + 1).get();
	// Coding sorts before written when both keys tie. Include a written tie at a coding boundary.
	const start = kind === 'text' && cursor.kind === 'code' ? sorted.startAt(cursor.recordedAt, cursor.id)
		: sorted.startAfter(cursor.recordedAt, cursor.id);
	return start.limit(pageSize + 1).get();
}

function descending(first: string, second: string) {
	return first === second ? 0 : first > second ? -1 : 1;
}

const unavailable = { attempts: null, older: null };

async function readHistory(learnerId: string, cursor: Cursor | null) {
	try {
		const learner = learnerDocument(getFirestore(), learnerId);
		const [coding, written] = await Promise.all([
			readPage(learner.collection('attempts').select('questionId', 'recordedAt', 'passed',
				'passedCases', 'totalCases', 'utcOffsetMinutes'), 'code', cursor),
			readPage(learner.collection('textAttempts').select('questionId', 'recordedAt',
				'grade.verdict', 'utcOffsetMinutes'), 'text', cursor)
		]);
		const rows: HistoryAttempt[] = [
			...coding.docs.map((doc) => ({ ...doc.data() as CodingResult, attemptId: doc.id, kind: 'code' as const })),
			...written.docs.map<HistoryAttempt>((doc) => {
				const { questionId, recordedAt, utcOffsetMinutes, grade } = doc.data() as WrittenResult;
				const subject = findWrittenSubject(questionId);
				return { questionId, recordedAt, utcOffsetMinutes, attemptId: doc.id, kind: 'text' as const,
					title: subject?.title.slice(0, 140) ?? 'Past text problem', available: Boolean(subject),
					verdict: grade?.verdict ?? 'reviewed' };
			})
		];
		rows.sort((first, second) => descending(first.recordedAt, second.recordedAt) ||
			descending(first.attemptId, second.attemptId) || descending(second.kind, first.kind));
		const attempts = rows.slice(0, pageSize);
		const last = attempts.at(-1);
		return {
			attempts,
			older: rows.length > pageSize && last ? `${last.recordedAt}~${last.attemptId}~${last.kind}` : null
		};
	} catch {
		return unavailable;
	}
}

export const load: PageServerLoad = ({ locals, url }) => {
	if (!locals.user) error(401, 'Sign in to see your submission history.');
	const cursor = parseCursor(url.searchParams.get('before'));
	return {
		beyondLatest: Boolean(cursor),
		history: isFirestoreConfigured() ? readHistory(locals.user.id, cursor) : unavailable
	};
};
