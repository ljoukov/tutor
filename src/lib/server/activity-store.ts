import { z } from 'zod';
import type { DocumentReference } from '@google-cloud/firestore';
import type { Learner } from '#lib/auth/types.js';
import { activityKinds, activityModes, activityOutcomes, screenInterruptions, type ActivityBatch, type ActivityEvent, type ActivityMode } from '#lib/activity/types.js';
import { editSnapshotLimit } from '#lib/activity/work-snapshot.js';
import { findQuestion, papers } from '#lib/curriculum/index.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import { courseLessons } from '#lib/curriculum/topics.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from './firestore.js';
import { activityBucketSeconds, changeProblemSecond, evaluationExcludedFlag, interruptProblem, observeProblemFormulation, prepareProblemTimeWrites, problemTimeResource, type ProblemTimeChanges } from './problem-time-store.js';
import { prepareProblemSnapshots, problemSnapshotPattern } from './problem-snapshots.js';

const second = 1000;
const bucketSeconds = activityBucketSeconds;
const timeLimit = 8_640_000_000_000_000;
const maxOffset = 14 * 60;
const maxBatch = 100;
const modePriority: Record<ActivityMode, number> = { away: 1, idle: 2, break: 3, reading: 4, thinking: 5, ask: 6, editing: 7 };
const waitingPriority = (modePriority.break + modePriority.reading) / 2;
const modeByRank = Object.fromEntries(Object.entries(modePriority).map(([mode, rank]) => [rank, mode])) as Record<number, ActivityMode>;
const allowedPages = new Set(['home', 'practice', 'curriculum', 'papers', 'progress']);
const yearIds = new Set(papers.map((paper) => String(paper.year)));

// Offline queues can still contain topic codes from before the Round One split.
const topicIds = new Set([...roundTopics, ...courseLessons].map(topic => topic.id));

function knownResource(value: string) {
	const [prefix, id, extra] = value.split(':');
	if (extra !== undefined) return false;
	if (id !== undefined) {
		if (prefix === 'practice') return Boolean(findQuestion(id));
		if (prefix === 'written') return Boolean(findWrittenSubject(id));
		if (prefix === 'topic') return topicIds.has(id);
		return prefix === 'paper' && yearIds.has(id);
	}
	return allowedPages.has(value) || Boolean(findQuestion(value)) || Boolean(findWrittenSubject(value))
		|| topicIds.has(value) || (value.startsWith('paper-') && yearIds.has(value.slice(6)));
}

const resource = z.string().max(100).refine(knownResource).optional();
const timestamp = z.number().int().min(946684800000).max(timeLimit - 86400000);
const common = { id: z.uuid(), localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), offsetMinutes: z.int().min(-maxOffset).max(maxOffset), resource,
	problemSnapshot: z.string().regex(problemSnapshotPattern).optional() };
const sliceSchema = z.strictObject({ ...common, from: timestamp, to: timestamp, mode: z.enum(activityModes), evaluating:z.literal(true).optional() });
const delta = z.int().nonnegative().max(1_000_000).optional();
const cases = z.int().nonnegative().max(500).optional();
const eventSchema = z.strictObject({ ...common, at: timestamp, kind: z.enum(activityKinds), outcome: z.enum(activityOutcomes).optional(), inserted: delta, deleted: delta, operations: delta, cases, failedCases: cases, attemptId: z.uuid().optional(), runOutput: z.string().min(1).max(5000).optional(), snapshot: z.strictObject({ text: z.string().max(editSnapshotLimit), truncated: z.literal(true).optional() }).optional() });
const batchSchema = z.strictObject({ slices: z.array(sliceSchema).max(maxBatch), events: z.array(eventSchema).max(maxBatch) });
const runOutcomes = new Set(['passed', 'wrong-answer', 'syntax-error', 'runtime-error', 'timeout', 'stopped', 'runner-error']);
const reasonOutcomes = new Set(['thinking', 'reference', 'break', 'other', 'distracted', 'paper']);
const screenOutcomes = new Set<string>(screenInterruptions);

function dayAt(at: number, offset: number) {
	return new Date(at + offset * 60_000).toISOString().slice(0, 10);
}

export function parseActivityBatch(body: unknown, now = Date.now()): ActivityBatch | null {
	const result = batchSchema.safeParse(body);
	if (!result.success) return null;
	const { slices, events } = result.data;
	const size = slices.length + events.length;
	if (!size || size > maxBatch || new Set([...slices, ...events].map((item) => item.id)).size !== size) return null;
	const latest = now + 60_000;
	for (const slice of slices) {
		if (slice.to <= slice.from || slice.to - slice.from > 30_000 || slice.to > latest || dayAt(slice.from, slice.offsetMinutes) !== slice.localDate) return null;
		if (slice.evaluating && (!exerciseFor(slice.resource) || slice.mode === 'away' || slice.mode === 'break')) return null;
	}
	for (const event of events) {
		if (event.at > latest || dayAt(event.at, event.offsetMinutes) !== event.localDate) return null;
		if (event.kind !== 'edit' && event.kind !== 'answerEdit' && (event.inserted !== undefined || event.deleted !== undefined || event.operations !== undefined)) return null;
		if (event.attemptId && (event.kind !== 'submit' || !exerciseFor(event.resource))) return null;
		if (event.snapshot) {
			const written = (event.kind === 'answerEdit' || event.kind === 'run') && event.resource?.startsWith('written:');
			const coding = (event.kind === 'edit' || event.kind === 'run' || event.kind === 'submit') && exerciseFor(event.resource);
			if (!written && !coding) return null;
		}
		if (event.runOutput !== undefined && ((event.kind !== 'run' && event.kind !== 'submit') ||
			!event.outcome || event.outcome === 'passed' || !runOutcomes.has(event.outcome))) return null;
		if (event.cases !== undefined || event.failedCases !== undefined) {
			if (event.kind !== 'run' && event.kind !== 'submit') return null;
			if (event.cases === undefined || event.failedCases === undefined || event.failedCases > event.cases) return null;
		}
		if (event.outcome !== undefined) {
			const valid = event.kind === 'returnReason' ? reasonOutcomes.has(event.outcome) :
				event.kind === 'interruption' ? screenOutcomes.has(event.outcome) &&
					(problemTimeResource(event.resource) || /^paper-\d{4}$/.test(event.resource ?? '')) :
				(event.kind === 'run' || event.kind === 'submit') && runOutcomes.has(event.outcome);
			if (!valid) return null;
		}
	}
	return result.data;
}

export interface ActivityIdentity extends Learner {
	uid: string;
	firstSeenAt: number;
	lastSeenAt: number;
	lastActivityAt?: number;
	lastOffsetMinutes?: number;
}

type Counts = Record<string, number>;
const caseKeys = ['cases', 'failedCases', 'runCases', 'failedRunCases', 'submitCases', 'failedSubmitCases'] as const;
type CaseCounts = Record<typeof caseKeys[number], number>;
const emptyCases: CaseCounts = { cases: 0, failedCases: 0, runCases: 0, failedRunCases: 0, submitCases: 0, failedSubmitCases: 0 };
export interface ActivityResource extends CaseCounts {
	engagedSeconds: number;
	seconds: Counts;
	counts: Counts;
	runOutcomes: Counts;
	submitOutcomes: Counts;
}
export interface ActivityDay extends CaseCounts {
	date: string;
	seconds: Counts;
	counts: Counts;
	outcomes: Counts;
	runOutcomes: Counts;
	submitOutcomes: Counts;
	resources: Record<string, ActivityResource>;
	operations: number;
	inserted: number;
	deleted: number;
	lastAt: number;
	lastOffsetMinutes: number;
	updatedAt: number;
}

function newDay(date: string): ActivityDay {
	return { ...emptyCases, date, seconds: {}, counts: {}, outcomes: {}, runOutcomes: {}, submitOutcomes: {}, resources: {}, operations: 0, inserted: 0, deleted: 0, lastAt: 0, lastOffsetMinutes: 0, updatedAt: 0 };
}

function increment(counts: Counts, key: string, value = 1) {
	counts[key] = (counts[key] ?? 0) + value;
}
function exerciseFor(resource?: string) {
	if (!resource) return;
	return findQuestion(resource.replace(/^practice:/, ''))?.id;
}
function forResource(resources: Record<string, ActivityResource>, id: string) {
	return resources[id] ??= { ...emptyCases, engagedSeconds: 0, seconds: {}, counts: {}, runOutcomes: {}, submitOutcomes: {} };
}
function registerSeconds(day: ActivityDay, mode: ActivityMode | 'evaluating', id: string | undefined, seconds: number) {
	increment(day.seconds, mode, seconds);
	if (id && (mode === 'evaluating' || modePriority[mode] >= modePriority.reading)) {
		const item = forResource(day.resources, id);
		if (mode !== 'evaluating') item.engagedSeconds += seconds;
		increment(item.seconds, mode, seconds);
	}
}
function markTime(day: ActivityDay, at: number, offset: number) {
	if (at >= day.lastAt) { day.lastAt = at; day.lastOffsetMinutes = offset; }
}
function addCases(record: CaseCounts, event: ActivityEvent) {
	if (event.cases === undefined || event.failedCases === undefined) return;
	record.cases += event.cases;
	record.failedCases += event.failedCases;
	record[event.kind === 'run' ? 'runCases' : 'submitCases'] += event.cases;
	record[event.kind === 'run' ? 'failedRunCases' : 'failedSubmitCases'] += event.failedCases;
}
function addEvent(day: ActivityDay, event: ActivityEvent) {
	increment(day.counts, event.kind);
	const exercise = exerciseFor(event.resource);
	const item = exercise && forResource(day.resources, exercise);
	addCases(day, event);
	if (item) { increment(item.counts, event.kind); addCases(item, event); }
	if (event.outcome) {
		increment(day.outcomes, event.outcome);
		if (event.kind === 'run' || event.kind === 'submit') {
			const group = event.kind === 'run' ? 'runOutcomes' : 'submitOutcomes';
			increment(day[group], event.outcome);
			if (item) increment(item[group], event.outcome);
		}
	}
	day.inserted += event.inserted ?? 0;
	day.deleted += event.deleted ?? 0;
	day.operations += event.operations ?? (event.kind === 'edit' || event.kind === 'answerEdit' ? 1 : 0);
	markTime(day, event.at, event.offsetMinutes);
}

function mergeDay(original: ActivityDay | undefined, change: ActivityDay, now: number) {
	const day = { ...newDay(change.date), ...original, updatedAt: now };
	for (const group of ['seconds', 'counts', 'outcomes', 'runOutcomes', 'submitOutcomes'] as const) {
		day[group] = { ...day[group] };
		for (const [key, amount] of Object.entries(change[group])) increment(day[group], key, amount);
	}
	day.resources = { ...day.resources };
	for (const key of caseKeys) day[key] += change[key];
	for (const [id, delta] of Object.entries(change.resources)) {
		const record = forResource(day.resources, id);
		record.engagedSeconds += delta.engagedSeconds;
		for (const key of caseKeys) record[key] = (record[key] ?? 0) + delta[key];
		for (const key of ['seconds', 'counts', 'runOutcomes', 'submitOutcomes'] as const) {
			for (const [label, amount] of Object.entries(delta[key])) increment(record[key], label, amount);
		}
	}
	day.inserted += change.inserted;
	day.deleted += change.deleted;
	day.operations += change.operations;
	markTime(day, change.lastAt, change.lastOffsetMinutes);
	return day;
}

function identityFor(user: Learner, old: ActivityIdentity | undefined, now: number): ActivityIdentity {
	return { ...old, id: user.id, uid: user.id, name: user.name, email: user.email, firstSeenAt: old?.firstSeenAt ?? now, lastSeenAt: Math.max(old?.lastSeenAt ?? 0, now) };
}

const registered = new Map<string, { name: string; email: string; at: number }>();
export async function registerActivityLearner(user: Learner) {
	if (!isFirestoreConfigured()) return;
	const now = Date.now();
	const cached = registered.get(user.id);
	if (cached?.name === user.name && cached.email === user.email && now - cached.at < 15 * 60_000) return;
	const db = getFirestore();
	const ref = learnerDocument(db, user.id);
	await db.runTransaction(async (tx) => {
		const learner = await tx.get(ref);
		const identity = identityFor(user, learner.get('identity'), now);
		tx.set(ref, { identity }, { merge: true });
	});
	if (registered.size >= 256) registered.delete(registered.keys().next().value!);
	registered.set(user.id, { name: user.name, email: user.email, at: now });
}

// Sample the centre of each UTC second. Adjacent reports divide time consistently even
// when a switch happens mid-second. Higher priority foreground observations win overlaps.
function secondsIn(from: number, to: number) {
	const first = Math.ceil((from - second / 2) / second);
	const end = Math.ceil((to - second / 2) / second);
	return { first, end };
}
const bucketFor = (epochSecond: number) => Math.floor(epochSecond / bucketSeconds);
interface TimeBucket {
	seconds: Buffer;
	resourceSlots?: Buffer;
	resources: string[];
}

export async function writeActivity(user: Learner, batch: ActivityBatch) {
	// Each slice can displace up to thirty other problems' second allocations.
	// Bound a transaction below Firestore's write limit even for fragmented uploads.
	if (batch.slices.length > 8) {
		for (let i = 0; i < batch.slices.length; i += 8) {
			await writeActivity(user, { slices: batch.slices.slice(i, i + 8), events: i === 0 ? batch.events : [] });
		}
		return;
	}
	const db = getFirestore();
	const learner = learnerDocument(db, user.id);
	const now = Date.now();
	const receipt = (id: string) => learner.collection('activityReceipts').doc(id);
	const eventRef = (id: string) => learner.collection('activityEvents').doc(id);
	const bucketRef = (key: number) => learner.collection('activityBuckets').doc(String(key));
	const dayRef = (date: string) => learner.collection('activityDays').doc(date);

	await db.runTransaction(async (tx) => {
		const records: DocumentReference[] = [learner, ...batch.slices.map(({ id }) => receipt(id)), ...batch.events.map(({ id }) => eventRef(id))];
		const [learnerDoc, ...existing] = await tx.getAll(...records);
		const seen = new Set(existing.filter((doc) => doc.exists).map((doc) => doc.ref.path));
		const slices = batch.slices.filter(({ id }) => !seen.has(receipt(id).path));
		const events = batch.events.filter(({ id }) => !seen.has(eventRef(id).path));
		if (!slices.length && !events.length) return;

		const bucketIds = new Set<number>();
		for (const slice of slices) {
			const { first, end } = secondsIn(slice.from, slice.to);
			for (let i = first; i < end; i++) bucketIds.add(bucketFor(i));
		}
		const buckets = new Map<number, TimeBucket>();
		if (bucketIds.size) {
			const snapshots = await tx.getAll(...Array.from(bucketIds, bucketRef));
			for (const doc of snapshots) {
				const saved = doc.data();
				buckets.set(Number(doc.id), {
					seconds: saved ? Buffer.from(saved.seconds) : Buffer.alloc(bucketSeconds * 2),
					resourceSlots: saved?.resourceSlots ? Buffer.from(saved.resourceSlots) : undefined,
					resources: saved?.resources ?? []
				});
			}
		}
		const changes = new Map<string, ActivityDay>();
		function change(date: string) {
			if (!changes.has(date)) changes.set(date, newDay(date));
			return changes.get(date)!;
		}
		const dirty = new Set<number>();
		const problemChanges: ProblemTimeChanges = new Map();
		const observed = (record: Pick<ActivityEvent, 'resource' | 'problemSnapshot'>) => ({
			id: record.resource?.replace(/^(?:practice|written):/u, '') ?? '', pointer: record.problemSnapshot
		});
		const problemForms = await prepareProblemSnapshots(tx, db, [...events, ...slices.filter(({ problemSnapshot }) => problemSnapshot)].map(observed));
		for (const slice of slices) {
			const { first, end } = secondsIn(slice.from, slice.to);
			// Waiting bridges a student's foreground session without charging active time. Use an
			// unused bit for its supervisor label, preserving the existing bucket format and ranks.
			const rank = slice.evaluating ? modePriority.idle : modePriority[slice.mode];
			const priority = slice.evaluating ? waitingPriority : rank;
			const resource = rank >= modePriority.reading || rank === modePriority.idle ? problemTimeResource(slice.resource) : undefined;
			const pointer = slice.problemSnapshot && problemForms.pointerFor(observed(slice));
			if (resource && pointer) observeProblemFormulation(problemChanges, resource, pointer, first, end);
			for (let i = first; i < end; i++) {
				const key = bucketFor(i);
				const bucket = buckets.get(key)!;
				const at = i * second + second / 2;
				const pos = (i % bucketSeconds) * 2;
				const old = bucket.seconds.readUInt16LE(pos);
				const oldRank = old & 7;
				const oldWaiting = Boolean(old & evaluationExcludedFlag);
				const oldPriority = oldWaiting ? waitingPriority : oldRank;
				const oldOffset = ((old & ~evaluationExcludedFlag) >>> 3) - maxOffset;
				const oldSlot = bucket.resourceSlots?.readUInt16LE(pos) ?? 0;
				const oldResource = bucket.resources[oldSlot - 1];
				// Equal-priority observations use a stable offset and exercise ordering.
				// Consequently a repeated upload, even from another device, cannot inflate time.
				if (oldPriority > priority) continue;
				if (oldPriority === priority && (oldOffset > slice.offsetMinutes ||
					(oldOffset === slice.offsetMinutes && (!resource || (oldResource && oldResource <= resource))))) continue;
				changeProblemSecond(problemChanges, i, oldResource, oldRank >= modePriority.reading && !oldWaiting, resource, rank >= modePriority.reading);
				if (oldRank) registerSeconds(change(dayAt(at, oldOffset)), oldWaiting ? 'evaluating' : modeByRank[oldRank], oldResource, -1);
				const day = change(dayAt(at, slice.offsetMinutes));
				registerSeconds(day, slice.evaluating ? 'evaluating' : slice.mode, resource, 1);
				markTime(day, at, slice.offsetMinutes);
				bucket.seconds.writeUInt16LE(((slice.offsetMinutes + maxOffset) << 3) | rank | (slice.evaluating ? evaluationExcludedFlag : 0), pos);
				if (resource) {
					bucket.resourceSlots ??= Buffer.alloc(bucketSeconds * 2);
					let slot = bucket.resources.indexOf(resource) + 1;
					if (!slot) slot = bucket.resources.push(resource);
					bucket.resourceSlots.writeUInt16LE(slot, pos);
				} else {
					bucket.resourceSlots?.writeUInt16LE(0, pos);
				}
				dirty.add(key);
			}
		}
		for (const event of events) {
			addEvent(change(event.localDate), event);
			if (event.kind === 'interruption' && event.outcome) {
				const problem = problemTimeResource(event.resource);
				if (problem) interruptProblem(problemChanges,problem,event.at);
			}
		}
		const days = changes.size ? await tx.getAll(...Array.from(changes.keys(), dayRef)) : [];
		const writeProblemDays = await prepareProblemTimeWrites(tx, learner, problemChanges);
		const identity = identityFor(user, learnerDoc.get('identity'), now);
		for (const slice of slices) tx.create(receipt(slice.id), { at: slice.to });
		for (const event of events) {
			const problemSnapshot = problemForms.pointerFor(observed(event));
			const { problemSnapshot: _supplied, ...facts } = event;
			tx.create(eventRef(event.id), { ...facts, ...(problemSnapshot && { problemSnapshot }) });
		}
		problemForms.write();
		for (const key of dirty) {
			const bucket = buckets.get(key)!;
			tx.set(bucketRef(key), bucket.resourceSlots ? bucket : { seconds: bucket.seconds });
		}
		writeProblemDays();
		for (const doc of days) {
			const next = mergeDay(doc.data() as ActivityDay | undefined, changes.get(doc.id)!, now);
			tx.set(doc.ref, next);
			if (next.lastAt > (identity.lastActivityAt ?? 0)) { identity.lastActivityAt = next.lastAt; identity.lastOffsetMinutes = next.lastOffsetMinutes; }
		}
		tx.set(learner, { identity }, { merge: true });
	});
}
