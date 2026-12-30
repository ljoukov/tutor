import { createHash } from 'node:crypto';
import type { Firestore, Transaction } from '@google-cloud/firestore';
import { waitUntil } from '@vercel/functions';
import { validCheckMode } from '#lib/curriculum/check-mode.js';
import type { AssessmentMode } from '#lib/progress/model.js';
import { publicProblem } from './ask-catalog.js';
import { getFirestore, isFirestoreConfigured } from './firestore.js';

const collectionName = 'tutorProblemSnapshots';
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
type PublicProblem = NonNullable<ReturnType<typeof publicProblem>>;
export const problemSnapshotPattern = /^[a-f0-9]{64}$/u;

export interface ObservedProblem {
	id: string;
	pointer?: string;
	assessment?: AssessmentMode | null;
}

const key = ({ id, pointer, assessment }: ObservedProblem) => JSON.stringify([id, pointer, assessment]);
const scheduled = new Set<string>();

function screenFormulation({ id, assessment }: ObservedProblem) {
	const problem = publicProblem(id);
	if (!problem) return;
	// The check/transfer screen shows the task and examples without naming the technique.
	const visible = problem.kind === 'python' && assessment ? {
		...problem, skill: '', examples: problem.examples.map(({ input, output }) => ({ input, output }))
	} : problem;
	return JSON.stringify(visible);
}

function parseArchive(formulation: unknown, pointer: string): PublicProblem | undefined {
	if (typeof formulation !== 'string' || digest(formulation) !== pointer) return;
	try { return JSON.parse(formulation) as PublicProblem; }
	catch { return; }
}

export function checkSnapshotMatches(id: string, pointer: string | undefined) {
	const formulation = screenFormulation({ id, assessment: 'check' });
	return !!formulation && digest(formulation) === pointer;
}

/** Schedule a public screen version for archival without delaying the learner's page. */
export function captureProblemScreen(observation: ObservedProblem) {
	const formulation = screenFormulation(observation);
	if (!formulation || !isFirestoreConfigured()) return;
	const pointer = digest(formulation);
	if (!scheduled.has(pointer)) {
		scheduled.add(pointer);
		const save = async () => {
			try {
				const db = getFirestore();
				const ref = db.collection(collectionName).doc(pointer);
				await db.runTransaction(async (tx) => {
					if (!(await tx.get(ref)).exists) tx.create(ref, { formulation });
				});
			} catch {
				scheduled.delete(pointer);
				console.warn('Problem formulation archive unavailable.');
			}
		};
		waitUntil(save());
	}
	return pointer;
}

/** Validate render-time pointers and stage missing versions alongside their evidence. */
export async function prepareProblemSnapshots(tx: Transaction, db: Firestore, observations: Iterable<ObservedProblem>) {
	const pointers = new Map<string, string>();
	const forms = new Map<string, string>();
	const historical = new Map<string, ObservedProblem>();
	for (const observation of observations) {
		const { id, pointer } = observation;
		if (!id || !pointer || !problemSnapshotPattern.test(pointer)) continue;
		const observationKey = key(observation);
		if (pointers.has(observationKey) || historical.has(observationKey)) continue;
		let formulation = screenFormulation(observation);
		if (formulation && digest(formulation) !== pointer && !observation.assessment) {
			// Activity and Ask can arrive before the assessment screen's background snapshot write.
			if (validCheckMode(id, 'check') || validCheckMode(id, 'transfer')) {
				formulation = screenFormulation({ id, assessment: 'check' });
			}
		}
		if (formulation && digest(formulation) === pointer) {
			pointers.set(observationKey, pointer);
			forms.set(pointer, formulation);
		} else {
			historical.set(observationKey, observation);
		}
	}
	const distinct = new Set([...forms.keys(), ...[...historical.values()].map(({ pointer }) => pointer!)]);
	const documents = [...distinct].map((pointer) => db.collection(collectionName).doc(pointer));
	const records = documents.length ? await tx.getAll(...documents) : [];
	const byId = new Map(records.map((record) => [record.id, record]));
	for (const [id, observation] of historical) {
		const pointer = observation.pointer!;
		const saved = forms.get(pointer) ?? byId.get(pointer)?.get('formulation');
		if (parseArchive(saved, pointer)?.id === observation.id) pointers.set(id, pointer);
	}
	return {
		pointerFor: (observation: ObservedProblem) => pointers.get(key(observation)),
		write() {
			for (const { ref, id, exists } of records) {
				const formulation = forms.get(id);
				if (!exists && formulation) tx.create(ref, { formulation });
			}
		}
	};
}

/** A missing pointer is expected for evidence recorded before formulation snapshots. */
export async function readProblemSnapshot(db: Firestore, pointer?: string): Promise<PublicProblem | undefined> {
	if (!pointer || !problemSnapshotPattern.test(pointer)) return;
	const snapshot = await db.collection(collectionName).doc(pointer).get();
	return parseArchive(snapshot.get('formulation'), pointer);
}
