import { deflateRawSync, inflateRawSync } from 'node:zlib';
import type { DocumentReference, Transaction } from '@google-cloud/firestore';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { summariseProblemDay, type ProblemDaySummary, type ProblemSpanDay, type ProblemTimeResponse, type SecondRange } from '#lib/activity/problem-time.js';
import { getFirestore, learnerDocument } from './firestore.js';

export const activityBucketSeconds = 30 * 60;
const daySeconds = 86_400;
const maskSize = daySeconds / 8;
const engagedRank = 4; // reading, thinking, Ask, editing in the canonical activity bucket
const idleRank = 2;
const summaryFields = ['day', 'first', 'last', 'engagedSeconds', 'sessions', 'interruptions', 'interruptionSeconds'];

export function problemTimeResource(resource?: string | null): string | undefined {
	if (!resource || resource.length > 100) return;
	if (resource.startsWith('written:')) return findWrittenSubject(resource.slice(8)) ? resource : undefined;
	return findQuestion(resource.replace(/^practice:/, ''))?.id;
}

interface DayChange {
	resource: string;
	day: number;
	seconds: Map<number, number>; // 0 absent, 1 present only, 2 engaged
}
export type ProblemTimeChanges = Map<string, DayChange>;

export function changeProblemSecond(changes: ProblemTimeChanges, at: number, previous: string | undefined, wasEngaged: boolean, next: string | undefined, isEngaged: boolean) {
	if (previous === next && wasEngaged === isEngaged) return;
	const day = Math.floor(at / daySeconds);
	function set(resource: string, state: number) {
		const key = resource + '/' + day;
		let update = changes.get(key);
		if (!update) { update = { resource, day, seconds: new Map() }; changes.set(key, update); }
		update.seconds.set(at % daySeconds, state);
	}
	if (previous && previous !== next) set(previous, 0);
	if (next) set(next, isEngaged ? 2 : 1);
}

function bitmap(value?: Uint8Array): Buffer {
	return value ? inflateRawSync(value, {maxOutputLength: maskSize}) : Buffer.alloc(maskSize);
}
function setBit(mask: Buffer, offset: number, on: boolean) {
	const bit = 1 << (offset & 7);
	if (on) mask[offset >>> 3] |= bit;
	else mask[offset >>> 3] &= ~bit;
}
function spans(day: number, mask: Buffer): SecondRange[] {
	const ranges: SecondRange[] = [];
	const start = day * daySeconds;
	let open = -1;
	for (let byte = 0; byte < mask.length; byte++) {
		const bits = mask[byte];
		if (bits === 0 && open === -1) continue;
		if (bits === 255 && open !== -1) continue;
		for (let bit = 0; bit < 8; bit++) {
			const at = start + byte * 8 + bit;
			if (bits & (1 << bit)) { if (open === -1) open = at; }
			else if (open !== -1) { ranges.push([open, at]); open = -1; }
		}
	}
	if (open !== -1) ranges.push([open, start + daySeconds]);
	return ranges;
}
function dayDoc(learner: DocumentReference, resource: string, day: number) {
	return learner.collection('problemTimes').doc(resource).collection('days').doc(String(day));
}
function dayData(day: number, present: Buffer, engaged: Buffer) {
	const summary = summariseProblemDay({ day, present: spans(day, present), engaged: spans(day, engaged) });
	return summary ? { ...summary, present: deflateRawSync(present), engaged: deflateRawSync(engaged) } : null;
}

// Read alongside the source bucket transaction, then issue writes after all its reads.
export async function prepareProblemTimeWrites(tx: Transaction, learner: DocumentReference, changes: ProblemTimeChanges) {
	const updates = Array.from(changes.values());
	const docs = updates.length ? await tx.getAll(...updates.map((change) => dayDoc(learner, change.resource, change.day))) : [];
	return () => {
		for (const [i, update] of updates.entries()) {
			const doc = docs[i];
			const present = bitmap(doc.get('present')), engaged = bitmap(doc.get('engaged'));
			for (const [position, state] of update.seconds) {
				setBit(present, position, state !== 0);
				setBit(engaged, position, state === 2);
			}
			const data = dayData(update.day, present, engaged);
			if (data) tx.set(doc.ref, data);
			else if (doc.exists) tx.delete(doc.ref);
		}
	};
}

async function ensureTimeIndex(learner: DocumentReference, resource: string) {
	const marker = learner.collection('problemTimes').doc(resource);
	if ((await marker.get()).get('indexVersion') === 1) return;
	// Some earlier activity records contain exact engaged seconds in 30-minute buckets,
	// predating this view. Rebuild just the affected UTC dates once. Historic idle gaps
	// had no resource id and cannot be assigned to an exercise.
	const existing = await learner.collection('activityBuckets').where('resources', 'array-contains', resource).select().get();
	const partsPerDay = daySeconds / activityBucketSeconds;
	const days = new Set(existing.docs.map((doc) => Math.floor(Number(doc.id) / partsPerDay)));
	for (const day of days) {
		await learner.firestore.runTransaction(async (tx) => {
			const buckets = await tx.getAll(...Array.from({length: partsPerDay}, (_, i) => learner.collection('activityBuckets').doc(String(day * partsPerDay + i))));
			const present = bitmap(), engaged = bitmap();
			for (const doc of buckets) {
				const data = doc.data();
				if (!data?.resourceSlots || !Array.isArray(data.resources)) continue;
				const slot = data.resources.indexOf(resource) + 1;
				if (!slot) continue;
				const slots = Buffer.from(data.resourceSlots), modes = Buffer.from(data.seconds);
				const offset = (Number(doc.id) % partsPerDay) * activityBucketSeconds;
				for (let i = 0; i < activityBucketSeconds; i++) {
					if (slots.readUInt16LE(i * 2) !== slot) continue;
					const rank = modes.readUInt16LE(i * 2) & 7;
					if (rank === idleRank || rank >= engagedRank) setBit(present, offset + i, true);
					if (rank >= engagedRank) setBit(engaged, offset + i, true);
				}
			}
			const data = dayData(day, present, engaged);
			const ref = dayDoc(learner, resource, day);
			if (data) tx.set(ref, data); else tx.delete(ref);
		});
	}
	await marker.set({indexVersion: 1}, {merge: true});
}

export async function readProblemTime(uid: string, resource: string, detailDays: number[]): Promise<ProblemTimeResponse> {
	const db = getFirestore();
	const learner = learnerDocument(db, uid);
	await ensureTimeIndex(learner, resource);
	return db.runTransaction(async (tx) => {
		const summaries = await tx.get(learner.collection('problemTimes').doc(resource).collection('days').select(...summaryFields));
		const days = summaries.docs.map((doc) => doc.data() as ProblemDaySummary).sort((a, b) => a.day - b.day);
		const docs = detailDays.length ? await tx.getAll(...detailDays.map((day) => dayDoc(learner, resource, day))) : [];
		const detail: ProblemSpanDay[] = docs.map((doc) => {
			const day = Number(doc.id);
			return { day, present: spans(day, bitmap(doc.get('present'))), engaged: spans(day, bitmap(doc.get('engaged'))) };
		});
		return { days, detail };
	}, {readOnly: true});
}
