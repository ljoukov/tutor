import type { DocumentReference, DocumentSnapshot } from '@google-cloud/firestore';
import type { PythonDraft, PythonDraftHistory, PythonDraftResponse, PythonDraftScope, PythonDraftWrite } from '#lib/python/draft.js';
import { getFirestore, learnerDocument } from './firestore.js';

interface StoredDraft extends Omit<PythonDraft, 'history'> {
	historyJson: string | null;
	assisted: boolean;
}

function draftRef(learner: DocumentReference, { questionId, assessment }: PythonDraftScope) {
	return learner.collection('pythonDrafts').doc(`${questionId}:${assessment ?? 'practice'}`);
}

function hadAssistance(record: StoredDraft | undefined, practice?: DocumentSnapshot) {
	const code = practice?.get('code');
	return record?.assisted === true || practice?.get('assisted') === true || (typeof code === 'string' && !!code.trim());
}

function view(record: StoredDraft | undefined, practice?: DocumentSnapshot): PythonDraftResponse {
	const assisted = hadAssistance(record, practice);
	if (!record) return { draft: null, assisted };
	const { code, revision, updatedAt, historyJson } = record;
	const history = historyJson ? JSON.parse(historyJson) as PythonDraftHistory : null;
	return { draft: { code, revision, updatedAt, history }, assisted };
}

export async function readPythonDraft(account: string, scope: PythonDraftScope) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const ref = draftRef(learner, scope);
	const refs = scope.assessment ? [ref, draftRef(learner, { ...scope, assessment: null })] : [ref];
	const [record, practice] = await db.getAll(...refs);
	return view(record.data() as StoredDraft | undefined, practice);
}

export async function writePythonDraft(account: string, write: PythonDraftWrite, historyJson: string | null) {
	const db = getFirestore();
	const learner = learnerDocument(db, account);
	const ref = draftRef(learner, write);
	const refs = write.assessment ? [ref, draftRef(learner, { ...write, assessment: null })] : [ref];
	return db.runTransaction(async (transaction) => {
		const [record, practice] = await transaction.getAll(...refs);
		const previous = record.data() as StoredDraft | undefined;
		if (previous?.revision === write.revision) return { conflict: false, ...view(previous, practice) };
		if ((previous?.revision ?? null) !== write.baseRevision) return { conflict: true, ...view(previous, practice) };

		const next: StoredDraft = {
			code: write.code, historyJson, revision: write.revision, updatedAt: Date.now(),
			assisted: write.assisted || hadAssistance(previous, practice)
		};
		transaction.set(ref, next);
		return { conflict: false, ...view(next) };
	});
}
