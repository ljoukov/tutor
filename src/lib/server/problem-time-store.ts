import { deflateRawSync, inflateRawSync } from 'node:zlib';
import type { DocumentReference, Transaction } from '@google-cloud/firestore';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { clipProblemDay, screenBreak, summariseProblemDay, type ProblemDaySummary, type ProblemSpanDay, type ProblemTimeResponse, type SecondRange } from '#lib/activity/problem-time.js';
import { earliestSolve, type PracticeAttempt, type QuestionProgress } from '#lib/progress/model.js';
import { getFirestore, learnerDocument } from './firestore.js';

export const activityBucketSeconds = 30 * 60;
export const evaluationExcludedFlag = 0x8000;
const daySeconds = 86_400;
const maskSize = daySeconds / 8;
const engagedRank = 4; // reading, thinking, Ask, editing in the canonical activity bucket
const idleRank = 2;
const summaryFields = ['day', 'first', 'last', 'engagedSeconds', 'sessions', 'interruptions', 'interruptionSeconds', 'endedByBreak'];

export function problemTimeResource(resource?: string | null): string | undefined {
	if (!resource || resource.length > 100) return;
	if (resource.startsWith('written:')) return findWrittenSubject(resource.slice(8)) ? resource : undefined;
	return findQuestion(resource.replace(/^practice:/, ''))?.id;
}

interface DayChange {
	resource: string;
	day: number;
	seconds: Map<number, number>; // 0 absent, 1 present only, 2 engaged
	breaks?: Set<number>;
	formulations?: Map<string, FormulationObservation>;
}
interface FormulationObservation {
	pointer: string;
	/** Observed bounds in absolute, half-open UTC seconds. */
	first: number;
	last: number;
}
export type ProblemTimeChanges = Map<string, DayChange>;

function dayChange(changes: ProblemTimeChanges, resource: string, day: number) {
	const key = resource + '/' + day;
	let update = changes.get(key);
	if (!update) { update = { resource, day, seconds: new Map() }; changes.set(key, update); }
	return update;
}

export function changeProblemSecond(changes: ProblemTimeChanges, at: number, previous: string | undefined, wasEngaged: boolean, next: string | undefined, isEngaged: boolean) {
	if (previous === next && wasEngaged === isEngaged) return;
	const day = Math.floor(at / daySeconds);
	const set = (resource: string, state: number) => dayChange(changes, resource, day).seconds.set(at % daySeconds, state);
	if (previous && previous !== next) set(previous, 0);
	if (next) set(next, isEngaged ? 2 : 1);
}

export function interruptProblem(changes: ProblemTimeChanges, resource: string, at: number) {
	const {day,end} = screenBreak(at);
	const update = dayChange(changes,resource,day);
	update.breaks ??= new Set();
	update.breaks.add(end);
}

function addFormulation(versions: Map<string, FormulationObservation>, { pointer, first, last }: FormulationObservation) {
	const previous = versions.get(pointer);
	versions.set(pointer, { pointer, first: Math.min(first, previous?.first ?? first), last: Math.max(last, previous?.last ?? last) });
}

export function observeProblemFormulation(changes: ProblemTimeChanges, resource: string, pointer: string, first: number, last: number) {
	for (let start = first; start < last;) {
		const day = Math.floor(start / daySeconds);
		const end = Math.min(last, (day + 1) * daySeconds);
		const update = dayChange(changes, resource, day);
		update.formulations ??= new Map();
		addFormulation(update.formulations, { pointer, first: start, last: end });
		start = end;
	}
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

export function recordedProblemSpan(day: number, present?: Uint8Array, engaged?: Uint8Array, breaks?: number[]): ProblemSpanDay {
	return { day, present: spans(day, bitmap(present)), engaged: spans(day, bitmap(engaged)), ...(breaks?.length && {breaks}) };
}

function dayDoc(learner: DocumentReference, resource: string, day: number) {
	return learner.collection('problemTimes').doc(resource).collection('days').doc(String(day));
}
function dayData(day: number, present: Buffer, engaged: Buffer, breaks: number[] = []) {
	const summary = summariseProblemDay({ day, present: spans(day, present), engaged: spans(day, engaged), breaks });
	// A queued break can arrive before its corresponding seconds. Preserve the
	// marker without manufacturing a visit or charging time for the blocked page.
	if (!summary) return breaks.length ? {day,breaks} : null;
	return { ...summary, present: deflateRawSync(present), engaged: deflateRawSync(engaged), ...(breaks.length && {breaks}) };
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
			const breaks = [...new Set<number>([...(doc.get('breaks') ?? []),...(update.breaks ?? [])])].sort((a,b) => a-b);
			const data = dayData(update.day, present, engaged, breaks);
			if (data) {
				const old = (doc.get('formulations') ?? []) as FormulationObservation[];
				const versions = new Map(old.map((record) => [record.pointer, record]));
				for (const observation of update.formulations?.values() ?? []) addFormulation(versions, observation);
				const formulations = [...versions.values()].sort((a, b) => a.first - b.first || a.pointer.localeCompare(b.pointer));
				tx.set(doc.ref, { ...data, ...(formulations.length && { formulations }) });
			}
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
					const value = modes.readUInt16LE(i * 2);
					const rank = value & 7;
					if (rank === idleRank || rank >= engagedRank) setBit(present, offset + i, true);
					if (rank >= engagedRank && !(value & evaluationExcludedFlag)) setBit(engaged, offset + i, true);
				}
			}
			const ref = dayDoc(learner, resource, day);
			const previous = await tx.get(ref);
			const data = dayData(day, present, engaged, previous.get('breaks'));
			if (data) tx.set(ref, { ...data, ...(previous.get('formulations') && {formulations:previous.get('formulations')}) }); else tx.delete(ref);
		});
	}
	await marker.set({indexVersion: 1}, {merge: true});
}

async function codingCompletion(tx: Transaction, learner: DocumentReference, resource: string) {
	if (resource.startsWith('written:')) return;
	const doc = await tx.get(learner.collection('questions').doc(resource));
	const progress = doc.data() as QuestionProgress | undefined;
	if (!progress?.solved) return;
	if (progress.firstSolved) return { at: Date.parse(progress.firstSolved.recordedAt) };
	const history = await tx.get(learner.collection('attempts').where('questionId', '==', resource).where('passed', '==', true));
	let first = earliestSolve(progress.best, progress.latest);
	for (const receipt of history.docs) first = earliestSolve(first, receipt.data() as PracticeAttempt);
	if (first) return { at: Date.parse(first.recordedAt), repair: { doc, first } };
}

export async function readProblemTime(uid: string, resource: string, detailDays: number[]): Promise<ProblemTimeResponse> {
	const db = getFirestore();
	const learner = learnerDocument(db, uid);
	await ensureTimeIndex(learner, resource);
	const { result, repair } = await db.runTransaction(async (tx) => {
		const completion = await codingCompletion(tx, learner, resource);
		// Each activity second belongs to the interval containing its UTC midpoint.
		const end = completion ? Math.ceil((completion.at - 500) / 1000) : Infinity;
		const boundary = Math.floor(end / daySeconds);
		const collection = learner.collection('problemTimes').doc(resource).collection('days');
		const summaries = await tx.get((completion ? collection.where('day', '<=', boundary) : collection).select(...summaryFields));
		const requested = new Set(detailDays);
		if (completion) requested.add(boundary);
		const refs = [...requested].filter(day => day <= boundary).map(day => dayDoc(learner, resource, day));
		const docs = refs.length ? await tx.getAll(...refs) : [];
		const clipped = new Map<number, ProblemSpanDay>();
		for (const doc of docs) {
			const day = Number(doc.id);
			const exact = recordedProblemSpan(day, doc.get('present'), doc.get('engaged'), doc.get('breaks'));
			clipped.set(day, day === boundary && completion ? clipProblemDay(exact, completion.at) : exact);
		}
		const days = summaries.docs.flatMap(doc => {
			const summary = doc.data() as ProblemDaySummary;
			if (summary.first === undefined) return [];
			if (summary.day !== boundary) return [summary];
			const last = summariseProblemDay(clipped.get(boundary)!);
			return last ? [last] : [];
		}).sort((a,b) => a.day - b.day);
		const detail = [...requested].map(day => clipped.get(day) ?? { day, present: [], engaged: [] });
		const result = { days, detail, ...(completion && { finishedAt: completion.at }) };
		return { result, repair: completion?.repair };
	}, {readOnly: true});
	// Cache the recovered receipt on an unchanged legacy summary. A concurrent submission
	// updates firstSolved in its own transaction, and the next read will use that value.
	if (repair) {
		try {
			await repair.doc.ref.update({ firstSolved: repair.first }, { lastUpdateTime: repair.doc.updateTime! });
		} catch (error) {
			if ((error as { code?: number }).code !== 9 && (error as { code?: number }).code !== 5) throw error;
		}
	}
	return result;
}
