import { createHash, randomUUID } from 'node:crypto';
import type { DocumentReference, DocumentSnapshot, Query, QueryDocumentSnapshot } from '@google-cloud/firestore';
import { problemSessionGapSeconds } from '#lib/activity/problem-time.js';
import type { ActivityEvent } from '#lib/activity/types.js';
import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import type { AnalysisSource } from '#lib/progress/session-analysis.js';
import type { TextCompletion } from '#lib/progress/text-completion.js';
import type { AskStoredTurn } from '#lib/tutor/threads.js';
import { listProblems, publicProblem } from './ask-catalog.js';
import type { ActivityDay } from './activity-store.js';
import { problemSnapshotPattern, readProblemSnapshot } from './problem-snapshots.js';
import { recordedProblemSpan } from './problem-time-store.js';

const pageSize = 18;
const chunkSize = 8000;
const idPattern = /^[a-z0-9-]{1,180}$/u;
const activityLabel: Record<ActivityEvent['kind'], string> = {
  edit: 'Code edit', answerEdit: 'Answer edit', run: 'Code run', submit: 'Submission event',
  askOpen: 'Ask opened', askTurn: 'Ask message', interruption: 'Interruption', return: 'Return',
  breakStart: 'Break started', breakEnd: 'Break ended', returnReason: 'Reason given on return'
};

export interface SessionArchiveEntry {
  path: string;
  kind: 'directory' | 'file';
  label: string;
  at?: string;
  problemId?: string;
}

interface Page {
  entries: SessionArchiveEntry[];
  next?: Continuation;
}
type ArchiveList = { status: 'ok'; path: string; entries: SessionArchiveEntry[]; nextCursor: string | null }
  | { status: 'not-found' | 'invalid-cursor' | 'unavailable' };
type Continuation = () => Promise<Page>;
type ReadResult = { content: unknown; evidence?: AnalysisSource; work?: { field: 'text' | 'answer'; value?: string } };
type ArchiveNode = { list: Continuation } | { read: () => Promise<ReadResult | undefined> };

function serializeRecord({ content, evidence, work }: ReadResult) {
  const text = JSON.stringify(content, null, 2);
  // Offsets are in the formatted JSON, where quotes and line breaks have been escaped.
  let span: { start: number; end: number } | undefined;
  if (work?.value?.trim()) {
    const prefix = '"' + work.field + '": ';
    const encoded = JSON.stringify(work.value);
    const position = text.indexOf(prefix + encoded);
    if (position >= 0) {
      const start = position + prefix.length + 1;
      span = { start, end: start + encoded.length - 2 };
    }
  }
  return { text, evidence, span };
}

function date(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const timer = new Date(value);
  return Number.isFinite(timer.valueOf()) ? timer.toISOString() : undefined;
}

function problemId(resource: unknown) {
  if (typeof resource !== 'string') return undefined;
  const id = resource.replace(/^(?:practice|written):/u, '');
  return idPattern.test(id) ? id : undefined;
}

function source(problem: string | undefined, event: string, at: string | undefined, label: string): AnalysisSource | undefined {
  if (at) return { problemId: problem ?? null, event, at, label };
}

const opaque = (id: string) => createHash('sha256').update(id).digest('hex').slice(0, 24);

/** A learner-scoped read-only view. Paths and cursors resolve only to registered resources. */
export function createSessionArchive(learner: DocumentReference) {
  const nodes = new Map<string, ArchiveNode>();
  const cursors = new Map<string, { path: string; fetch: Continuation }>();
  const reads = new Map<string, Promise<ReturnType<typeof serializeRecord> | undefined>>();

  function directory(path: string, label: string, list: Continuation, details: Pick<SessionArchiveEntry, 'problemId' | 'at'> = {}): SessionArchiveEntry {
    nodes.set(path, { list });
    return { path, label, kind: 'directory', ...details };
  }

  function file(path: string, label: string, read: () => Promise<ReadResult | undefined>, details: Pick<SessionArchiveEntry, 'problemId' | 'at'> = {}): SessionArchiveEntry {
    nodes.set(path, { read });
    return { path, label, kind: 'file', ...details };
  }

  function queryPage(query: Query, map: (doc: QueryDocumentSnapshot) => SessionArchiveEntry, after?: DocumentSnapshot): Continuation {
    return async () => {
      const result = await (after ? query.startAfter(after) : query).limit(pageSize + 1).get();
      const rows = result.docs.slice(0, pageSize);
      return { entries: rows.map(map), ...(result.size > pageSize && { next: queryPage(query, map, rows.at(-1)) }) };
    };
  }

  function arrayPage<T>(rows: readonly T[], map: (row: T) => SessionArchiveEntry, offset = 0): Promise<Page> {
    return Promise.resolve({
      entries: rows.slice(offset, offset + pageSize).map(map),
      ...(offset + pageSize < rows.length && { next: () => arrayPage(rows, map, offset + pageSize) })
    });
  }

  function formulation(recordFile: string, id: string | undefined, pointer: string | undefined, version?: number) {
    if (!id) return undefined;
    const path = recordFile.replace(/\.json$/u, version ? `.problem-${version}.json` : '.problem.json');
    file(path, 'Problem formulation', async () => {
      const recorded = pointer ? await readProblemSnapshot(learner.firestore, pointer) : undefined;
      if (recorded?.id === id) return { content: { provenance: 'recorded', snapshot: pointer, problem: recorded } };
      const current = publicProblem(id);
      return { content: { provenance: current ? 'current-only' : 'unavailable',
        note: pointer ? 'Archived formulation unavailable.' : 'This record has no formulation snapshot.', problem: current } };
    }, { problemId: id });
    return path;
  }

  function activityDay(doc: QueryDocumentSnapshot): SessionArchiveEntry {
    const day = doc.id;
    const path = '/activity/' + day;
    const at = date(doc.get('lastAt'));
    return directory(path, 'Local activity · ' + day, async () => ({
      entries: [
        file(path + '/summary.json', 'Activity totals and outcomes', async () => {
          const record = await doc.ref.get();
          if (!record.exists) return;
          const { date, seconds, counts, outcomes, runOutcomes, submitOutcomes, resources,
            cases, failedCases, runCases, failedRunCases, submitCases, failedSubmitCases,
            operations, inserted, deleted, lastAt, lastOffsetMinutes } = record.data() as ActivityDay;
          return { content: { date, seconds, counts, outcomes, runOutcomes, submitOutcomes, resources,
            cases, failedCases, runCases, failedRunCases, submitCases, failedSubmitCases,
            operations, inserted, deleted, lastAt, lastOffsetMinutes } };
        }, { at }),
        directory(path + '/events', 'Recorded actions, edits and runs', async () => {
          // Read metadata only for the day index. The event body and its snapshot are fetched when opened.
          const { docs } = await learner.collection('activityEvents').where('localDate', '==', day)
            .select('at', 'kind', 'resource', 'outcome').get();
          docs.sort((a, b) => Number(a.get('at')) - Number(b.get('at')) || a.id.localeCompare(b.id));
          return arrayPage(docs, (event) => activityEvent(path + '/events', event));
        })
      ]
    }), { at });
  }

  function activityEvent(parent: string, doc: QueryDocumentSnapshot) {
    const id = problemId(doc.get('resource'));
    const at = date(doc.get('at'));
    const label = activityLabel[doc.get('kind') as ActivityEvent['kind']] ?? 'Activity event';
    const path = parent + '/' + opaque(doc.id) + '.json';
    const outcome = doc.get('outcome') as string | undefined;
    return file(path, outcome ? label + ' · ' + outcome : label, async () => {
      const entry = (await doc.ref.get()).data() as ActivityEvent | undefined;
      if (!entry) return;
      const { at, localDate, offsetMinutes, resource, kind, outcome, operations, inserted, deleted,
        cases, failedCases, snapshot, runOutput, attemptId, problemSnapshot } = entry;
      const receipt = attemptId && idPattern.test(attemptId) && kind === 'submit'
        ? codingSubmission(learner.collection('attempts').doc(attemptId), 'Submission receipt', date(at), id).path
        : undefined;
      return { content: { at: date(at), localDate, offsetMinutes, resource, kind, outcome, operations,
        inserted, deleted, cases, failedCases, snapshot, runOutput, receipt, problem: formulation(path, id, problemSnapshot) },
        evidence: source(id, entry.id || doc.id, date(at), label), work: { field: 'text', value: snapshot?.text } };
    }, { at, problemId: id });
  }

  function codingSubmission(ref: DocumentReference, label: string, at?: string, id?: string) {
    const path = '/submissions/' + opaque(ref.id) + '.json';
    return file(path, label, async () => {
      const entry = (await ref.get()).data() as PracticeAttempt | undefined;
      if (!entry) return;
      const { questionId, recordedAt, utcOffsetMinutes, passed, passedCases, totalCases, assessment, problemSnapshot } = entry;
      const submissionCode = (await learner.collection('submissionCode').doc(ref.id).get()).data() as WorkSnapshot | undefined;
      return { content: { questionId, recordedAt, utcOffsetMinutes, passed, passedCases, totalCases, assessment,
        submissionCode: submissionCode ?? null, problem: formulation(path, questionId, problemSnapshot) },
        evidence: source(questionId, 'saved-' + ref.id, date(recordedAt), passed ? 'Accepted submission' : 'Code submission'),
        work: { field: 'text', value: submissionCode?.text } };
    }, { at, problemId: id });
  }

  function writtenAttempt(parent: string, doc: QueryDocumentSnapshot) {
    const at = date(doc.get('recordedAt'));
    const id = doc.get('questionId') as string | undefined;
    const verdict = doc.get('grade.verdict') as string | undefined;
    const path = parent + '/' + opaque(doc.id) + '.json';
    return file(path, verdict ? 'Written answer · ' + verdict : 'Written answer', async () => {
      const entry = (await doc.ref.get()).data() as TextCompletion | undefined;
      if (!entry) return;
      const { questionId, recordedAt, utcOffsetMinutes, grade, answer, assessment, problemSnapshot } = entry;
      return { content: { questionId, recordedAt, utcOffsetMinutes, grade, answer, selfAssessment: assessment,
        problem: formulation(path, questionId, problemSnapshot) },
        evidence: source(questionId, 'written-' + entry.attemptId, date(recordedAt), 'Written answer'), work: { field: 'answer', value: answer } };
    }, { at, problemId: id });
  }

  function askScope({ id, ref }: { id: string; ref: DocumentReference }): SessionArchiveEntry | undefined {
    const scope = Buffer.from(id, 'base64url').toString('utf8');
    if (Buffer.from(scope).toString('base64url') !== id || !/^(?:general|(?:exercise|written)\/[a-z0-9-]{1,180})$/u.test(scope)) return;
    const idForProblem = scope.split('/')[1];
    const path = '/ask/' + scope.replace('/', '-');
    const title = idForProblem ? publicProblem(idForProblem)?.title ?? idForProblem : 'General Ask';
    const threads = ref.collection('threads').orderBy('updatedAt', 'desc').select('updatedAt', 'turnCount');
    return directory(path, title, queryPage(threads, (doc) => {
      const chat = path + '/' + opaque(doc.id);
      const turns = doc.ref.collection('turns').orderBy('sequence').select('sequence', 'createdAt', 'status');
      return directory(chat, 'Conversation · ' + doc.get('turnCount') + ' turns', queryPage(turns, (turn) => {
        const path = chat + '/' + opaque(turn.id) + '.json';
        return file(path, 'Turn ' + turn.get('sequence') + ' · ' + turn.get('status'), async () => {
          const saved = (await turn.ref.get()).data() as AskStoredTurn | undefined;
          if (!saved) return;
          const { action, text, code, runOutput, writtenAnswer, page, topic, year } = saved.request;
          const at = date(saved.createdAt);
          return { content: { sequence: saved.sequence, status: saved.status, askedAt: at, answeredAt: date(saved.answeredAt),
            action, question: text, caseLabel: saved.caseLabel, code, runOutput, writtenAnswer, page, topic, year,
            reply: saved.status === 'answered' ? saved.reply : null,
            reasoningSummary: saved.status === 'answered' ? saved.reasoning : undefined,
            problem: formulation(path, idForProblem, saved.problemSnapshot) },
            evidence: source(idForProblem, 'ask-' + turn.id, at, 'Ask conversation') };
        }, { at: date(turn.get('createdAt')), problemId: idForProblem });
      }), { at: date(doc.get('updatedAt')), problemId: idForProblem });
    }), { problemId: idForProblem });
  }

  async function problemSessions() {
    const resources = (await learner.collection('problemTimes').listDocuments())
      .sort((a, b) => a.id.localeCompare(b.id));
    return arrayPage(resources, (ref) => {
      const id = problemId(ref.id);
      const path = '/sessions/' + opaque(ref.id);
      const days = ref.collection('days').orderBy('day', 'desc').select('day');
      return directory(path, (id ? publicProblem(id)?.title ?? id : 'Problem') + ' · sessions', queryPage(days, (doc) => {
        const at = date(Number(doc.get('day')) * 86_400_000);
        const dayFile = path + '/' + doc.id + '.json';
        return file(dayFile, 'Recorded session spans · ' + (at?.slice(0, 10) ?? 'UTC day'), async () => {
          const saved = await doc.ref.get();
          if (!saved.exists) return;
          const day = Number(saved.get('day'));
          const savedFormulations = saved.get('formulations');
          const observations = Array.isArray(savedFormulations) ? savedFormulations : [];
          const formulations = observations.flatMap((entry, index) => {
            if (!entry || typeof entry.pointer !== 'string' || !problemSnapshotPattern.test(entry.pointer)) return [];
            const { first, last, pointer } = entry as { pointer: string; first: number; last: number };
            return Number.isSafeInteger(first) && Number.isSafeInteger(last) && first < last
              ? [{ first, last, problem: formulation(dayFile, id, pointer, index + 1) }] : [];
          });
          return { content: { problemId: id, dateUTC: at?.slice(0, 10), sessionGapSeconds: problemSessionGapSeconds,
            timeUnit: 'UTC epoch seconds, start inclusive and end exclusive',
            ...recordedProblemSpan(day, saved.get('present'), saved.get('engaged'), saved.get('breaks')),
            sessionCount: saved.get('sessions'), engagedSeconds: saved.get('engagedSeconds'),
            interruptions: saved.get('interruptions'), interruptionSeconds: saved.get('interruptionSeconds'),
            formulations: formulations.length ? formulations : undefined,
            formulationNote: formulations.length ? 'First and last observations bound each version; they do not establish continuous presence.' : undefined,
            problem: formulations.length ? undefined : formulation(dayFile, id, undefined) } };
        }, { at, problemId: id });
      }), { problemId: id });
    });
  }

  const catalogPage = (kind: 'python' | 'written', offset = 0): Continuation => async () => {
    const { problems, nextOffset } = listProblems('', kind, offset);
    return {
      entries: problems.map(({ id, title }) => file(`/problems/${kind}/${id}.json`, title, async () => ({
        content: { provenance: 'current', problem: publicProblem(id) }
      }), { problemId: id })),
      ...(nextOffset !== null && { next: catalogPage(kind, nextOffset) })
    };
  };

  directory('/', 'Session archive', async () => ({
    entries: [
      directory('/activity', 'Activity by local day', queryPage(learner.collection('activityDays')
        .orderBy('date', 'desc').select('date', 'lastAt'), activityDay)),
      directory('/sessions', 'Recorded per-problem session spans', problemSessions),
      directory('/submissions', 'Python submission receipts and code', queryPage(learner.collection('attempts')
        .orderBy('recordedAt', 'desc').select('recordedAt', 'questionId', 'passed'), (doc) =>
          codingSubmission(doc.ref, doc.get('passed') ? 'Accepted submission' : 'Code submission', date(doc.get('recordedAt')), doc.get('questionId')))),
      directory('/written', 'Written answers and grading', async () => ({
        entries: ([
          ['attempts', 'Written attempts', 'textAttempts'],
          ['legacy', 'Latest written records, including older self-assessments', 'textCompletions']
        ] as const).map(([segment, label, collection]) => {
          const path = '/written/' + segment;
          return directory(path, label, queryPage(learner.collection(collection)
            .orderBy('recordedAt', 'desc').select('recordedAt', 'questionId', 'grade.verdict'),
          (doc) => writtenAttempt(path, doc)));
        })
      })),
      directory('/ask', 'Ask conversations by problem', async () => {
        const scopes = (await learner.collection('askScopes').listDocuments())
          .flatMap((ref) => askScope({ id: ref.id, ref }) ?? []).sort((a, b) => a.label.localeCompare(b.label));
        return arrayPage(scopes, (entry) => entry);
      }),
      directory('/problems', 'Current public problem formulations', async () => ({
        entries: [
          directory('/problems/python', 'Python problems', catalogPage('python')),
          directory('/problems/written', 'Written problems', catalogPage('written'))
        ]
      }))
    ]
  }));

  return {
    async list({ path, cursor }: { path: string; cursor?: string | null }): Promise<ArchiveList> {
      const node = nodes.get(path);
      if (!node || !('list' in node)) return { status: 'not-found' as const };
      const continuation = cursor ? cursors.get(cursor) : undefined;
      if (cursor && continuation?.path !== path) return { status: 'invalid-cursor' as const };
      const page = await (continuation?.fetch ?? node.list)().catch(() => undefined);
      if (!page) return { status: 'unavailable' as const };
      const { entries, next } = page;
      const nextCursor = next ? randomUUID() : null;
      if (next && nextCursor) cursors.set(nextCursor, { path, fetch: next });
      return { status: 'ok' as const, path, entries, nextCursor };
    },
    async read({ path, offset = 0 }: { path: string; offset?: number }) {
      let node = nodes.get(path);
      // The public catalog is directly addressable by known ID. Private files still require a listing.
      if (!node) {
        const match = /^\/problems\/(python|written)\/([a-z0-9-]{1,180})\.json$/u.exec(path);
        const problem = match && publicProblem(match[2]);
        if (problem && problem.kind === match[1]) {
          file(path, problem.title, async () => ({ content: { provenance: 'current', problem } }), { problemId: problem.id });
          node = nodes.get(path);
        }
      }
      if (!node || !('read' in node)) return { status: 'not-found' as const };
      if (!Number.isSafeInteger(offset) || offset < 0) return { status: 'invalid-offset' as const };
      if (!reads.has(path)) reads.set(path, node.read().then((result) => result && serializeRecord(result)));
      const reading = reads.get(path)!;
      const result = await reading.catch(() => null);
      if (result === null) {
        if (reads.get(path) === reading) reads.delete(path);
        return { status: 'unavailable' as const };
      }
      if (!result) return { status: 'not-found' as const };
      if (offset > result.text.length) return { status: 'invalid-offset' as const };
      const text = result.text.slice(offset, offset + chunkSize);
      const nextOffset = offset + text.length < result.text.length ? offset + text.length : null;
      const work = !!result.span && offset < result.span.end && offset + text.length > result.span.start;
      return { status: 'ok' as const, path, text, nextOffset, evidence: result.evidence, work };
    }
  };
}

export type SessionArchive = ReturnType<typeof createSessionArchive>;
