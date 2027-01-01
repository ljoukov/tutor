import { randomUUID } from 'node:crypto';
import type { DocumentReference, DocumentSnapshot, Query, QueryDocumentSnapshot, Timestamp } from '@google-cloud/firestore';
import { codingLibrary, searchTerms } from '#lib/curriculum/exercise-library.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import { writtenActions } from '#lib/curriculum/round-one/written-practice.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject, writtenSubjects } from '#lib/curriculum/written.js';
import { reservedExercise } from '#lib/papers/reserve.js';
import type { ProgressMap } from '#lib/progress/model.js';
import { askCodeLimit } from '#lib/tutor/protocol.js';
import { learnerAskScope } from './ask-evidence.js';
import { readWrittenResults } from './written-results.js';

const draftScopes = ['practice', 'check', 'transfer'];
const pageSize = 18;
const eventLimit = 500;
const attemptLimit = 120;
const recentLimit = 240;
const metadata = ['resource', 'at', 'kind', 'attemptId', 'outcome', 'operations', 'inserted', 'deleted', 'cases', 'failedCases'];
const iso = (at: number) => new Date(at).toISOString();
// Expand the existing bank search terms with the methods each exercise tests.
// A task's story may never use the usual name for that structure or algorithm.
const concepts = new Map(codingLibrary.map(({ question, search }) => [question.id, search]));
const techniqueTerms = new Map<string, string>();
const aliases: Record<string, string> = {
	'2.12a': 'stack nesting parsing',
	'3.02a': 'breadth first search bfs graph',
	'3.02c': 'bfs predecessor path reconstruction',
	'3.05a': 'dynamic programming dp memoisation memoization'
};
for (const topic of roundTopics) {
	for (const method of topic.techniques) {
		const terms = [topic.title, method.title, aliases[method.id]].join(' ');
		techniqueTerms.set(method.id, terms);
		for (const id of method.practice) concepts.set(id, [concepts.get(id), terms].join(' '));
	}
}
for (const { id } of writtenSubjects()) {
	concepts.set(id, writtenActions(id).map(key => techniqueTerms.get(key)).join(' '));
}
for (const id of ['service-loads', 'reporting-lines', 'signal-forks', 'branch-sensors']) {
	const extra = id === 'service-loads' || id === 'reporting-lines'
		? 'postorder traversal sum totals' : 'dynamic programming dp counting';
	concepts.set(id, [concepts.get(id), 'trees subtrees branches rooted hierarchy parents children bottom up', extra].join(' '));
}

function blindDraft(doc: DocumentSnapshot) {
	const [, mode] = doc.id.split(':');
	return doc.exists && (mode === 'check' || mode === 'transfer') && doc.get('assisted') !== true;
}

function problem(id: string) {
	const coding = findQuestion(id);
	const item = coding ?? findWrittenSubject(id);
	if (!item) return;
	return { id, title: item.title, skill: item.skill, kind: coding ? 'python' : 'written' };
}

interface Work {
	id: string;
	kind: string;
	title: string;
	skill: string;
	at: string;
	solved?: boolean;
	attempts?: number;
	hasDraft?: true;
	latestActivity?: string;
}

// Never fetch draft bodies to build an index. Written work without a submission
// has no server-side draft, but may have a recently recorded edit or run.
export async function workIndex(learner: DocumentReference, uid: string, progress: ProgressMap, reserved: Set<number>, currentId?: string) {
	const [drafts, writing, activity] = await Promise.all([
		learner.collection('pythonDrafts').select('updatedAt', 'assisted').get(),
		readWrittenResults(uid),
		learner.collection('activityEvents').orderBy('at', 'desc').limit(recentLimit).select('resource', 'at', 'kind').get()
	]);
	const hidden = new Set(drafts.docs.filter(blindDraft).map(doc => doc.id.split(':')[0])
		.filter(id => id !== currentId && !progress[id]?.solved));
	const items = new Map<string, Work>();
	function add(id: string, at: string, fields: Partial<Work>) {
		if (!id || hidden.has(id) || reservedExercise(id, reserved)) return;
		const item = problem(id);
		if (!item) return;
		const prior = items.get(id);
		items.set(id, { ...item, ...prior, ...fields, at: prior && prior.at > at ? prior.at : at });
	}
	for (const [id, row] of Object.entries(progress)) {
		add(id, row.latest.recordedAt, { solved: row.solved, attempts: row.attempts });
	}
	for (const row of writing ?? []) add(row.id, row.at, { solved: row.verdict === 'correct' });
	for (const doc of drafts.docs) {
		const [id, scope] = doc.id.split(':');
		if (draftScopes.includes(scope)) add(id, iso(doc.get('updatedAt')), { hasDraft: true });
	}
	for (const doc of activity.docs) {
		const id = doc.get('resource')?.replace(/^(practice|written):/u, '');
		const kind = doc.get('kind');
		if (!id || items.get(id)?.latestActivity || !['edit','answerEdit','run','submit','askTurn'].includes(kind)) continue;
		add(id, iso(doc.get('at')), { latestActivity: kind });
	}
	return { items: [...items.values()].sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id)),
		recentActivityLimited: activity.size === recentLimit, writtenUnavailable: !writing };
}

export function matchingWork(index: Awaited<ReturnType<typeof workIndex>>, query: string, kind: string, offset: number) {
	const words = searchTerms(query);
	const rows = index.items.filter(item => {
		const text = searchTerms([item.title, item.id, item.skill, concepts.get(item.id)].join(' ')).join(' ');
		return (kind === 'all' || kind === item.kind) && words.every(word => text.includes(word));
	});
	const page = rows.slice(offset, offset + pageSize);
	return { status: page.length ? 'ok' : 'not-found', problems: page.map(({ skill, ...item }) => item.solved ? { ...item, skill } : item),
		nextOffset: offset + pageSize < rows.length ? offset + pageSize : null,
		recentActivityLimited: index.recentActivityLimited, writtenUnavailable: index.writtenUnavailable };
}

type Entry = {
	at: string;
	kind: string;
	attemptId?: string;
	outcome?: string;
	passedCases?: number;
	totalCases?: number;
	operations?: number;
	inserted?: number;
	deleted?: number;
	revisionId?: string;
};
type Revision = { ref: DocumentReference; version?: Timestamp; source: 'draft' | 'snapshot' | 'ask' | 'written' };

// A resource filter plus timestamp ordering would require a composite index.
// Page the matching projections by document ID and keep the newest timestamps
// across all pages. UUID order says nothing about when a learner did the work.
async function newest(source: Query, field: 'at' | 'recordedAt', limit: number) {
	const docs: QueryDocumentSnapshot[] = [];
	const at = (doc: QueryDocumentSnapshot) => field === 'at' ? doc.get(field) : Date.parse(doc.get(field));
	let partial = false;
	const query = source.limit(limit + 1);
	let page = await query.get();
	for (;;) {
		docs.push(...page.docs);
		docs.sort((a, b) => at(b) - at(a) || b.id.localeCompare(a.id));
		if (docs.length > limit) {
			partial = true;
			docs.length = limit;
		}
		if (page.size <= limit) return { docs, partial };
		page = await query.startAfter(page.docs[page.size - 1]).get();
	}
}

// Fetch timestamps and outcomes only. Random, per-turn handles bind drill-downs
// to records already seen in this learner's problem. No model input is a path.
export async function trajectory(learner: DocumentReference, id: string, currentId?: string) {
	const item = problem(id);
	if (!item) return;
	const coding = item.kind === 'python';
	const resource = coding ? id : 'written:' + id;
	const [progress, ...drafts] = coding ? await learner.firestore.getAll(
		learner.collection('questions').doc(id),
		...draftScopes.map(mode => learner.collection('pythonDrafts').doc(id + ':' + mode)),
		{ fieldMask: ['updatedAt', 'assisted', 'solved'] }) : [];
	if (id !== currentId && !progress?.get('solved') && drafts.some(blindDraft)) return;
	const scope = learnerAskScope(learner, (coding ? 'exercise/' : 'written/') + id);
	const [events, attempts, latest, days, threads] = await Promise.all([
		newest(learner.collection('activityEvents').where('resource', 'in', [id, coding ? 'practice:' + id : resource])
			.select(...metadata), 'at', eventLimit),
		newest(learner.collection(coding ? 'attempts' : 'textAttempts').where('questionId', '==', id)
			.select('recordedAt', 'passed', 'passedCases', 'totalCases', 'grade.verdict'), 'recordedAt', attemptLimit),
		coding ? undefined : learner.firestore.getAll(learner.collection('textCompletions').doc(id),
			{ fieldMask: ['attemptId', 'recordedAt', 'grade.verdict'] }).then(([record]) => record),
		learner.collection('problemTimes').doc(resource).collection('days').orderBy('day','desc').select('engagedSeconds').limit(91).get(),
		scope.collection('threads').orderBy('updatedAt', 'desc').select().limit(5).get()
	]);
	const replies = await Promise.all(threads.docs.slice(0,4).map(thread => thread.ref.collection('turns')
		.orderBy('sequence', 'desc').select('status', 'notice', 'createdAt').limit(17).get()));
	const entries: Entry[] = [];
	const revisions = new Map<string, Revision>();
	function handle(doc: DocumentSnapshot, source: Revision['source']) {
		const key = randomUUID();
		revisions.set(key, { ref: doc.ref, version: doc.updateTime, source });
		return key;
	}
	const submissions = new Map<string, Entry>();
	for (const doc of attempts.docs) {
		const entry: Entry = { at: doc.get('recordedAt'), kind: 'submission', attemptId: doc.id,
			outcome: coding ? (doc.get('passed') ? 'accepted' : 'failed') : doc.get('grade.verdict') ?? 'unmarked',
			passedCases: doc.get('passedCases'), totalCases: doc.get('totalCases') };
		entries.push(entry);
		submissions.set(doc.id, entry);
	}
	if (latest?.exists && !submissions.has(latest.get('attemptId'))) {
		entries.push({ at: latest.get('recordedAt'), kind: 'submission', outcome: latest.get('grade.verdict') ?? 'unmarked',
			revisionId: handle(latest, 'written') });
	}
	for (const doc of events.docs) {
		const kind = doc.get('kind');
		if (!['edit', 'answerEdit', 'run', 'submit'].includes(kind)) continue;
		const at = doc.get('at');
		const outcome = doc.get('outcome');
		const totalCases = doc.get('cases'), failed = doc.get('failedCases');
		if (kind === 'submit') {
			const receipt = doc.get('attemptId') ? submissions.get(doc.get('attemptId')) :
				!['stopped','runner-error'].includes(outcome) && [...submissions.values()].find(row => Math.abs(Date.parse(row.at) - at) < 1500);
			if (receipt) {
				if (outcome && receipt.outcome === 'failed') receipt.outcome = outcome;
				continue;
			}
		}
		entries.push({ at: iso(at), kind, outcome, totalCases, passedCases: failed == null ? undefined : totalCases - failed,
			operations: doc.get('operations'), inserted: doc.get('inserted'), deleted: doc.get('deleted'),
			revisionId: handle(doc, 'snapshot') });
	}
	for (const doc of drafts) {
		if (doc.exists) entries.push({ at: iso(doc.get('updatedAt')), kind: 'draft', revisionId: handle(doc, 'draft') });
	}
	for (const rows of replies) {
		for (const doc of rows.docs.slice(0,16)) {
			if (doc.get('status') !== 'answered' || doc.get('notice')) continue;
			entries.push({ at: iso(doc.get('createdAt')), kind: 'ask', revisionId: handle(doc, 'ask') });
		}
	}
	entries.sort((a,b) => a.at.localeCompare(b.at));
	const activeSeconds = days.empty ? undefined : days.docs.slice(0,90).reduce((sum, day) => sum + (day.get('engagedSeconds') ?? 0), 0);
	const partial = events.partial || attempts.partial || days.size > 90 ||
		threads.size > 4 || replies.some(page => page.size > 16);
	const recorded = {
		firstAt: entries[0]?.at, lastAt: entries.at(-1)?.at,
		edits: entries.filter(row => row.kind === 'edit' || row.kind === 'answerEdit').length,
		runs: entries.filter(row => row.kind === 'run').length,
		submissions: entries.filter(row => row.kind === 'submission').length,
		firstSuccessAt: entries.find(row => row.kind === 'submission' && ['accepted','correct'].includes(row.outcome ?? ''))?.at,
		exchanges: entries.filter(row => row.kind === 'ask').length
	};
	const activeSecondsScope = days.empty ? undefined :
		'Includes work after acceptance. Covers up to the 90 most recent days with recorded activity.';
	return { entries, revisions, partial, activeSeconds, activeSecondsScope, recorded, problemId: id, title: item.title, kind: item.kind };
}

type Timeline = Awaited<ReturnType<typeof trajectory>>;

export function trajectoryPage(timeline: Timeline, offset: number) {
	if (!timeline) return { status: 'not-found' };
	const { entries, revisions: _, ...summary } = timeline;
	const end = Math.max(0, entries.length - offset);
	const events = entries.slice(Math.max(0, end - pageSize), end);
	return { status: events.length || (!offset && summary.activeSeconds) ? 'ok' : 'not-found',
		...summary, events, nextOffset: end > pageSize ? offset + pageSize : null };
}

export async function readRevision(timeline: Timeline, key: string) {
	const record = timeline?.revisions.get(key);
	const missing = { status: 'not-found' };
	if (!record || !timeline) return missing;
	const { source, ref } = record;
	const fields = { draft: ['code'], snapshot: ['snapshot.text','snapshot.truncated'],
		written: ['answer'], ask: ['request.text','reply','notice','status'] }[source];
	const [doc] = await ref.firestore.getAll(ref, { fieldMask: fields });
	// A draft may have been replaced during the turn. Never attach newer work
	// to the timestamp that described the old version.
	if (!doc.exists || !record.version || !doc.updateTime?.isEqual(record.version)) return missing;
	if (source === 'ask') {
		if (doc.get('status') !== 'answered' || doc.get('notice')) return missing;
		const question = doc.get('request.text') || 'Asked for a hint';
		const reply = doc.get('reply');
		if (typeof question !== 'string' || typeof reply !== 'string') return missing;
		return { status: 'ok', problemId: timeline.problemId, source, question: question.slice(0, 1200),
			reply: reply.slice(0, 3000), truncated: question.length > 1200 || reply.length > 3000 };
	}
	const text = doc.get(source === 'snapshot' ? 'snapshot.text' : source === 'draft' ? 'code' : 'answer');
	if (typeof text !== 'string' || !text.trim()) return missing;
	return { status: 'ok', problemId: timeline.problemId, source, work: text.slice(0, askCodeLimit),
		truncated: text.length > askCodeLimit || doc.get('snapshot.truncated') === true };
}
