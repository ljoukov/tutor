import type { DocumentReference, QuerySnapshot } from '@google-cloud/firestore';
import { getFirestore, learnerDocument } from './firestore.js';
import type { ActivityDay, ActivityIdentity } from './activity-store.js';
import { activityModes, activityKinds, type ActivityEvent, type ActivityKind, type ActivityOutcome } from '#lib/activity/types.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { courseLessons } from '#lib/curriculum/topics.js';
import { earliestSolve, type PracticeAttempt } from '#lib/progress/model.js';
import { activeSeconds, dayAt, moveDay, type ExerciseActivity, type RosterStudent, type StudentIdentity, type StudentReport, type TimelineEvent, type Totals } from '#lib/supervisor/report.js';

const blank = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
const testCounts = ['runCases', 'failedRunCases', 'submitCases', 'failedSubmitCases'] as const;
const empty = (): Totals => ({ seconds: { ...blank(activityModes), evaluating:0 }, counts: blank(activityKinds), edits: 0, inserted: 0, deleted: 0, submissions: 0, accepted: 0, solved: 0, trackedDays: 0, runOutcomes: {}, submitOutcomes: {}, ...blank(testCounts) });
const localDate = (attempt: PracticeAttempt) => dayAt(Date.parse(attempt.recordedAt), attempt.utcOffsetMinutes ?? 0);
const validUser = /^[\w-]{1,128}$/;

function identity(ref: DocumentReference, value?: Partial<ActivityIdentity>): StudentIdentity | null {
  if (!ref.id.startsWith('user-')) return null;
  const uid = Buffer.from(ref.id.slice(5), 'base64url').toString();
  if (!validUser.test(uid) || learnerDocument(getFirestore(), uid).id !== ref.id) return null;
  return { uid, name: value?.name || 'Earlier account', email: value?.email || null,
    lastSeenAt: value?.lastActivityAt ?? value?.lastSeenAt ?? null, offset: value?.lastOffsetMinutes ?? null };
}

function addMap(target: Record<string, number>, input: Record<string, number> | undefined) {
  for (const [key, n] of Object.entries(input ?? {})) target[key] = (target[key] ?? 0) + n;
}

function addDay(into: Totals, day: ActivityDay) {
  addMap(into.seconds, day.seconds); addMap(into.counts, day.counts);
  addMap(into.runOutcomes, day.runOutcomes); addMap(into.submitOutcomes, day.submitOutcomes);
  into.edits += day.operations ?? 0; into.inserted += day.inserted ?? 0; into.deleted += day.deleted ?? 0;
  for (const key of testCounts) into[key] += day[key] ?? 0;
  into.trackedDays++;
}

function sumInto(into: Totals, from: Totals) {
  addMap(into.seconds, from.seconds); addMap(into.counts, from.counts);
  addMap(into.runOutcomes, from.runOutcomes); addMap(into.submitOutcomes, from.submitOutcomes);
  for (const key of ['edits','inserted','deleted','submissions','accepted','solved','trackedDays', ...testCounts] as const) into[key] += from[key];
}

const eventLabels: Record<ActivityKind, string> = { edit:'Edited code', answerEdit:'Edited an answer', run:'Ran code', submit:'Submitted', askOpen:'Opened Ask', askTurn:'Asked a question', interruption:'Left BIO', return:'Returned to BIO', breakStart:'Started a break', breakEnd:'Ended a break', returnReason:'Reason for leaving' };
const outcomeLabels: Record<ActivityOutcome, string> = { passed:'Passed', 'wrong-answer':'Wrong answer', 'syntax-error':'Syntax error', 'runtime-error':'Runtime error', timeout:'Timed out', stopped:'Stopped', 'runner-error':'Runner error', reference:'Checked a reference', paper:'Worked on paper', thinking:'Thinking', distracted:'Distracted', other:'Other', break:'Took a break' };
const pageNames: Record<string, string> = { home:'Practice',practice:'Practice',progress:'Progress',papers:'Paper practice',curriculum:'Explore' };
function subject(resource?: string) {
  if (!resource) return null;
  const [prefix, id] = resource.split(':');
  if (prefix === 'paper' && id) return `${id} paper`;
  if (/^paper-\d{4}$/.test(resource)) return `${resource.slice(6)} paper`;
  const key = id ?? prefix;
  return findQuestion(key)?.title ?? findWrittenSubject(key)?.title ?? courseLessons.find((l) => l.id === key)?.title ?? pageNames[key] ?? null;
}
function timelineEvent(event: ActivityEvent): TimelineEvent {
  return { id:event.id, at:event.at, offset:event.offsetMinutes, label:eventLabels[event.kind], subject:subject(event.resource),
    detail:event.outcome ? outcomeLabels[event.outcome] : (event.kind === 'edit' || event.kind === 'answerEdit') && event.operations ? `${event.operations} edit${event.operations === 1 ? '' : 's'}` : null };
}

const attemptFields = ['attemptId','questionId','recordedAt','utcOffsetMinutes','passed','passedCases','totalCases'];

async function firstSolveDate(learner: DocumentReference, id: string, saved?: PracticeAttempt) {
  if (saved) return localDate(saved);
  // Older summaries lack firstSolved. A later best score can fall on a different date.
  const events = await learner.collection('attempts').where('questionId', '==', id).select(...attemptFields).get();
  const first = events.docs.reduce<PracticeAttempt | undefined>((best, event) =>
    earliestSolve(best, event.data() as PracticeAttempt), undefined);
  return first ? localDate(first) : null;
}

export async function supervisorRoster(requested: string | null, now = Date.now()) {
  const db = getFirestore();
  // Earlier versions created practice subcollections before recording a profile in the parent document.
  const refs = await db.collection('tutorLearners').listDocuments();
  const students: RosterStudent[] = [];
  for (let start = 0; start < refs.length; start += 24) {
    const batch = await db.getAll(...refs.slice(start, start + 24), {fieldMask:['identity']});
    const rows = await Promise.all(batch.map(async (doc) => {
      const student = identity(doc.ref, doc.get('identity'));
      if (!student) return null;
      if (student.offset === null) {
        const latest = await doc.ref.collection('attempts').orderBy('recordedAt','desc').limit(1).select('utcOffsetMinutes').get();
        student.offset = latest.docs[0]?.get('utcOffsetMinutes') ?? null;
      }
      const date = requested ?? dayAt(now, student.offset ?? 0);
      const min = new Date(Date.parse(date + 'T00:00:00Z') - 14 * 3_600_000).toISOString();
      const max = new Date(Date.parse(date + 'T00:00:00Z') + 38 * 3_600_000).toISOString();
      const [telemetry, submissions] = await Promise.all([
        doc.ref.collection('activityDays').doc(date).get(),
        doc.ref.collection('attempts').where('recordedAt','>=',min).where('recordedAt','<',max).select(...attemptFields).get()
      ]);
      const totals = empty(); if (telemetry.exists) addDay(totals, telemetry.data() as ActivityDay);
      const tries = submissions.docs.map((entry) => entry.data() as PracticeAttempt).filter((entry) => localDate(entry) === date);
      const accepted = [...new Set(tries.filter((entry) => entry.passed).map((entry) => entry.questionId))];
      const solved = accepted.length ? await db.getAll(
        ...accepted.map((id) => doc.ref.collection('questions').doc(id)), { fieldMask:['firstSolved'] }
      ) : [];
      const firstDates = await Promise.all(solved.map((row) => firstSolveDate(doc.ref, row.id, row.get('firstSolved'))));
      return { ...student, date, activeSeconds: activeSeconds(totals), tracked:telemetry.exists, submissions:tries.length,
        solved:firstDates.filter((first) => first === date).length };
    }));
    for (const row of rows) if (row) students.push(row);
  }
  return students.sort((a,b) => b.activeSeconds - a.activeSeconds || b.submissions - a.submissions || a.name.localeCompare(b.name) || a.uid.localeCompare(b.uid));
}

export async function supervisorReport(uid: string, requested: string | null, days: 7 | 28, now = Date.now()) {
  if (!validUser.test(uid)) return null;
  const db = getFirestore();
  const ref = learnerDocument(db, uid);
  const profileRead = db.getAll(ref, { fieldMask: ['identity'] });
  const activity = Promise.all([ref.collection('activityDays').get(), ref.collection('attempts').select(...attemptFields).get()]);
  // The aggregates can fail before the initial identity read is available.
  void activity.catch(() => {});
  const [profile] = await profileRead;
  if (!profile.exists) {
    const [records, submissions] = await activity;
    if (records.empty && submissions.empty && !(await ref.listCollections()).length) return null;
  }
  const student = identity(ref, profile.get('identity')); if (!student) return null;
  const report = activity.then(([records, submissions]) => buildReport(ref, student, requested, days, now, records, submissions));
  return { student, today: student.offset === null ? null : dayAt(now, student.offset), report };
}

async function buildReport(
  ref: DocumentReference, student: StudentIdentity, requested: string | null, days: 7 | 28, now: number,
  records: QuerySnapshot, submissions: QuerySnapshot
): Promise<StudentReport> {
  const attempts = submissions.docs.map((doc) => doc.data() as PracticeAttempt).sort((a,b) => a.recordedAt.localeCompare(b.recordedAt));
  const offset = student.offset ?? attempts.at(-1)?.utcOffsetMinutes ?? null;
  const today = dayAt(now, offset ?? 0), date = requested ?? today;
  const events = await ref.collection('activityEvents').where('localDate','==',date).select('id','at','offsetMinutes','kind','resource','outcome','operations').get();
  const byDate = new Map<string, Totals>();
  const byExercise = new Map<string, ExerciseActivity>();
  function forExercise(resource: string) {
    const id = resource.startsWith('practice:') ? resource.slice(9) : resource;
    const question = findQuestion(id);
    if (!question) return null;
    let row = byExercise.get(id);
    if (!row) {
      row = { id, title:question.title, seconds:0, runs:0, cases:0, failedCases:0, submissions:0, accepted:0 };
      byExercise.set(id,row);
    }
    return row;
  }
  function on(key: string) { let row=byDate.get(key); if (!row) { row=empty(); byDate.set(key,row); } return row; }
  let selectedOffset = offset;
  let firstRecordedDate: string | null = null;
  for (const record of records.docs) {
    const day = record.data() as ActivityDay; addDay(on(day.date),day);
    if (day.date === date) {
      selectedOffset = day.lastOffsetMinutes ?? offset;
      for (const [resource, details] of Object.entries(day.resources ?? {})) {
        const row = forExercise(resource);
        if (!row) continue;
        row.seconds += details.engagedSeconds ?? 0;
        row.runs += details.counts?.run ?? 0;
        row.cases += details.cases ?? 0;
        row.failedCases += details.failedCases ?? 0;
      }
    }
    if (!firstRecordedDate || day.date < firstRecordedDate) firstRecordedDate = day.date;
  }
  const solved = new Set<string>();
  const timeline = events.docs.map((entry) => timelineEvent(entry.data() as ActivityEvent));
  // Use saved submissions as the source for attempts and first solves, including pre-telemetry practice.
  for (const attempt of attempts) {
    const key = localDate(attempt), day = on(key);
    day.submissions++;
    if (attempt.passed) { day.accepted++; if (!solved.has(attempt.questionId)) { day.solved++; solved.add(attempt.questionId); } }
    if (key === date) {
      const row = forExercise(attempt.questionId);
      if (row) { row.submissions++; if (attempt.passed) row.accepted++; }
      timeline.push({id:'saved-'+attempt.attemptId, at:Date.parse(attempt.recordedAt), offset:attempt.utcOffsetMinutes ?? 0,
        label:attempt.passed ? 'Accepted submission' : 'Submitted', subject:subject(attempt.questionId), detail:`${attempt.passedCases}/${attempt.totalCases} tests passed`});
    }
  }
  // Client submit events and saved submissions describe the same action; keep the richer result when both exist.
  const saved = timeline.filter((item) => item.id.startsWith('saved-'));
  const deduped = timeline.filter((item) => item.id.startsWith('saved-') || item.label !== eventLabels.submit || !saved.some((record) => record.subject === item.subject && Math.abs(record.at-item.at)<10_000));
  const lifetime=empty(), period=empty(); for (const row of byDate.values()) sumInto(lifetime,row);
  const trend=Array.from({length:days},(_,i) => {
    const key=moveDay(date,i-days+1); const row=byDate.get(key) ?? empty(); sumInto(period,row);
    return {date:key, activeSeconds:activeSeconds(row), submissions:row.submissions, solved:row.solved, recorded:row.trackedDays>0};
  });
  return {student,date,today,offset:selectedOffset,day:byDate.get(date) ?? empty(),lifetime,period,days,trend,
    timeline:deduped.sort((a,b) => b.at-a.at || a.id.localeCompare(b.id)),firstRecordedDate,
    exercises:[...byExercise.values()].sort((a,b) => b.seconds-a.seconds || b.failedCases-a.failedCases || a.title.localeCompare(b.title))};
}
