import { randomUUID } from 'node:crypto';
import { getFirestore, learnerDocument } from './firestore.js';

const globalActiveLimit = 4;
const learnerDailyLimit = 75;
const globalDailyLimit = 300;
const leaseDuration = 180_000;

interface Lease {
	id: string;
	account: string;
	until: number;
}

export class PythonAdmissionError extends Error {
	constructor(readonly code: 'busy' | 'rate_limited', message: string) {
		super(message);
	}
}

export async function reservePythonRun(account: string) {
	const db = getFirestore();
	const globalUsage = db.collection('tutorRuntime').doc('daytonaPython');
	const learnerUsage = learnerDocument(db, account).collection('pythonRuntime').doc('usage');
	const leaseId = randomUUID();

	await db.runTransaction(async (tx) => {
		const [global, learner] = await tx.getAll(globalUsage, learnerUsage);
		const now = Date.now();
		const today = new Date(now).toISOString().slice(0, 10);
		const active = ((global.get('active') ?? []) as Lease[]).filter((entry) => entry.until > now);
		if (active.some((entry) => entry.account === account)) {
			throw new PythonAdmissionError('busy', 'You already have a cloud run in progress.');
		}
		if (active.length >= globalActiveLimit) {
			throw new PythonAdmissionError('busy', 'Cloud Python is busy. Try again shortly.');
		}
		const learnerRuns = learner.get('day') === today ? Number(learner.get('runs')) : 0;
		const globalRuns = global.get('day') === today ? Number(global.get('runs')) : 0;
		if (learnerRuns >= learnerDailyLimit || globalRuns >= globalDailyLimit) {
			throw new PythonAdmissionError('rate_limited', 'The daily limit for cloud runs has been reached.');
		}
		tx.set(globalUsage, { day: today, runs: globalRuns + 1, active: [...active, { id: leaseId, account, until: now + leaseDuration }] });
		tx.set(learnerUsage, { day: today, runs: learnerRuns + 1 });
	});

	return () => db.runTransaction(async (tx) => {
		const snapshot = await tx.get(globalUsage);
		const active = (snapshot.get('active') ?? []) as Lease[];
		if (active.some((entry) => entry.id === leaseId)) {
			tx.update(globalUsage, { active: active.filter((entry) => entry.id !== leaseId) });
		}
	});
}
