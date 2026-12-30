import type { DocumentReference, QuerySnapshot } from '@google-cloud/firestore';
import { getFirestore, learnerDocument } from './firestore.js';
import { readAskTimelineDay } from './ask-evidence.js';
import type { ActivityDay, ActivityIdentity } from './activity-store.js';
import { activityModes, activityKinds, type ActivityEvent, type ActivityKind, type ActivityOutcome } from '#lib/activity/types.js';
import { reportProblem } from './report-problem.js';
import { courseLessons } from '#lib/curriculum/topics.js';
import { roundTopics } from '#lib/curriculum/round-one/index.js';
import { addAttempt, earliestSolve, type PracticeAttempt, type ProgressMap } from '#lib/progress/model.js';
import { calculateStreaks, calculateXp, streakCreditDates } from '#lib/progress/activity.js';
import type { WrittenResult } from '#lib/progress/text-completion.js';
import { readWrittenResults } from './written-results.js';
import { progressOverview } from '#lib/progress/overview.js';
import { activeSeconds, dayAt, moveDay, type ExerciseActivity, type RosterStudent, type StudentIdentity, type StudentReport, type TimelineEvent, type Totals, type TrendDay } from '#lib/supervisor/report.js';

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

export const eventLabels: Record<ActivityKind, string> = { edit:'Edited code', answerEdit:'Edited an answer', run:'Ran code', submit:'Submitted', askOpen:'Opened Ask', askTurn:'Asked a question', interruption:'Left BIO', return:'Returned to BIO', breakStart:'Started a break', breakEnd:'Ended a break', returnReason:'Student’s reason' };
export const outcomeLabels: Record<ActivityOutcome, string> = { passed:'Passed', 'wrong-answer':'Wrong answer', 'syntax-error':'Syntax error', 'runtime-error':'Runtime error', timeout:'Timed out', stopped:'Stopped', 'runner-error':'Runner error', reference:'Checked a reference', paper:'Worked on paper', thinking:'Thinking', distracted:'Distracted', other:'Other', break:'Took a break',
  exit:'Exited full screen', split:'Window smaller than screen', hidden:'Page hidden', blur:'Window lost focus' };
const pageNames: Record<string, string> = { home:'Practice',practice:'Practice',progress:'Progress',papers:'Paper practice',curriculum:'Explore' };
function timelineSubject(resource?: string): Pick<TimelineEvent, 'subject' | 'problemId' | 'rating' | 'topic'> {
  if (!resource) return { subject: null };
  const [prefix, id] = resource.split(':');
  if (prefix === 'paper' && id) return { subject: `${id} paper` };
  if (/^paper-\d{4}$/.test(resource)) return { subject: `${resource.slice(6)} paper` };
  const key = id ?? prefix;
  const linked = resource === key || resource === `practice:${key}` || resource === `written:${key}`;
  const problem = reportProblem(key);
  if (problem) {
    if (!linked) return { subject: problem.title };
    return { subject: problem.title, problemId: key, topic: problem.topic, rating: problem.rating };
  }
  return { subject: roundTopics.find((topic) => topic.id === key)?.title ?? courseLessons.find((lesson) => lesson.id === key)?.title ?? pageNames[key] ?? null };
}

function timelineEvent(event: ActivityEvent): TimelineEvent {
  const label = event.kind === 'interruption' && event.outcome ? 'Session paused' : eventLabels[event.kind];
  return { id:event.id, at:event.at, offset:event.offsetMinutes, label, ...timelineSubject(event.resource), kind:event.kind,
    attemptId:event.attemptId, outcome:event.outcome,
    detail:event.outcome ? outcomeLabels[event.outcome] : (event.kind === 'edit' || event.kind === 'answerEdit') && event.operations ? `${event.operations} edit${event.operations === 1 ? '' : 's'}` : null };
}

const attemptFields = ['attemptId','questionId','recordedAt','utcOffsetMinutes','passed','passedCases','totalCases'];

function firstSolves(attempts: Iterable<PracticeAttempt>) {
  const solved = new Map<string, PracticeAttempt>();
  for (const attempt of attempts) {
    if (attempt.passed) solved.set(attempt.questionId, earliestSolve(solved.get(attempt.questionId), attempt)!);
  }
  return solved;
}

function solvesByDate(first: Iterable<PracticeAttempt>) {
  const dates = new Map<string, number>();
  for (const attempt of first) {
    const date = localDate(attempt);
    dates.set(date, (dates.get(date) ?? 0) + 1);
  }
  return dates;
}

// Keep the full task bank, grading cases and answer keys off the report page.
export function supervisorProgress(records: ProgressMap, opened: readonly number[] = [], writing: readonly WrittenResult[] = []) {
  const overview = progressOverview(records, new Date(), opened, writing);
  const problemIds = new Set<string>();
  for (const track of overview.tracks) {
    for (const topic of track.skills) {
      for (const technique of topic.techniques) {
        if (technique.written) problemIds.add(technique.written.id);
        if (technique.nextCheck) problemIds.add(technique.nextCheck);
        for (const item of technique.evidence) problemIds.add(item.id);
      }
    }
  }
  return {
    ...overview,
    problems: Object.fromEntries([...problemIds].map((id) => [id, reportProblem(id)])),
    criteria: Object.fromEntries(roundTopics.flatMap(({ techniques }) => techniques.map(({ id, criterion, checks }) =>
      [id, { criterion, hasCheck: checks.length > 0 }] as const)))
  };
}

export type SupervisorProgress = ReturnType<typeof supervisorProgress>;

export async function supervisorRoster(now = Date.now()) {
  const db = getFirestore();
  // Earlier versions created practice subcollections before recording a profile in the parent document.
  const refs = await db.collection('tutorLearners').listDocuments();
  const students: RosterStudent[] = [];
  for (let start = 0; start < refs.length; start += 24) {
    const batch = await db.getAll(...refs.slice(start, start + 24), { fieldMask: ['identity', 'streakCredits'] });
    const rows = await Promise.all(batch.map(async (doc) => {
      const student = identity(doc.ref, doc.get('identity'));
      if (!student) return null;
      const [telemetry, accepted, writing, latest] = await Promise.all([
        doc.ref.collection('activityDays').select('seconds').get(),
        doc.ref.collection('attempts').where('passed', '==', true).select(...attemptFields).get(),
        readWrittenResults(student.uid),
        student.offset === null ? doc.ref.collection('attempts').orderBy('recordedAt','desc').limit(1).select('utcOffsetMinutes').get() : null
      ]);
      student.offset ??= latest?.docs[0]?.get('utcOffsetMinutes') ?? null;
      const totals = empty();
      for (const record of telemetry.docs) addMap(totals.seconds, record.get('seconds'));
      const first = firstSolves(accepted.docs.map((entry) => entry.data() as PracticeAttempt));
      const dates = solvesByDate(first.values());
      // The roster only displays topics practised. The report uses full check and transfer evidence.
      const progress = Object.fromEntries([...first].map(([id, attempt]) => [id, addAttempt(undefined, attempt)]));
      const { solved, tracks } = progressOverview(progress, new Date(now), [], writing ?? []);
      const { dailyStreak, weeklyStreak } = calculateStreaks(
        dates, dayAt(now, student.offset ?? 0), streakCreditDates(doc.get('streakCredits'))
      );
      return { ...student, activeSeconds: telemetry.empty ? null : activeSeconds(totals), solved, points: calculateXp(dates).points, dailyStreak, weeklyStreak,
        tracks: tracks.map(({ number, covered, skills }) => ({ number, covered, total: skills.length })) };
    }));
    for (const row of rows) if (row) students.push(row);
  }
  return students.sort((a,b) => (b.activeSeconds ?? 0) - (a.activeSeconds ?? 0) || b.solved - a.solved ||
    a.name.localeCompare(b.name) || a.uid.localeCompare(b.uid));
}

export async function supervisorStudent(uid: string) {
  if (!validUser.test(uid)) return null;
  const db = getFirestore();
  const ref = learnerDocument(db, uid);
  const [profile] = await db.getAll(ref, { fieldMask: ['identity', 'streakCredits'] });
  if (!profile.exists && !(await ref.listCollections()).length) return null;
  const student = identity(ref, profile.get('identity'));
  return student ? { ref, student, credits: streakCreditDates(profile.get('streakCredits')) } : null;
}

export async function supervisorReport(uid: string, requested: string | null, days: 7 | 28, now = Date.now()) {
  const profile = await supervisorStudent(uid);
  if (!profile) return null;
  const { ref, student, credits } = profile;
  const activity = Promise.all([ref.collection('activityDays').get(), ref.collection('attempts').select(...attemptFields).get()]);
  const report = activity.then(([records, submissions]) => buildReport(ref, student, requested, days, now, records, submissions, credits));
  return { student, today: student.offset === null ? null : dayAt(now, student.offset), report };
}

async function buildReport(
  ref: DocumentReference, student: StudentIdentity, requested: string | null, days: 7 | 28, now: number,
  records: QuerySnapshot, submissions: QuerySnapshot, credits: string[]
): Promise<StudentReport> {
  const attempts = submissions.docs.map((doc) => doc.data() as PracticeAttempt).sort((a,b) => a.recordedAt.localeCompare(b.recordedAt));
  const offset = student.offset ?? attempts.at(-1)?.utcOffsetMinutes ?? null;
  const today = dayAt(now, offset ?? 0), date = requested ?? today;
  const selectedDay = records.docs.find((record) => record.id === date);
  const selectedOffset = (selectedDay?.data() as ActivityDay | undefined)?.lastOffsetMinutes ?? offset;
  const [events, written, askTurns] = await Promise.all([
    ref.collection('activityEvents').where('localDate','==',date).select('id','at','offsetMinutes','kind','resource','outcome','operations','attemptId').get(),
    ref.collection('textAttempts').select('attemptId', 'questionId', 'recordedAt', 'utcOffsetMinutes', 'grade.verdict').get(),
    readAskTimelineDay(ref, date, selectedOffset ?? 0).catch(() => [])
  ]);
  const byDate = new Map<string, Totals>();
  const byExercise = new Map<string, ExerciseActivity>();
  function forExercise(resource: string) {
    const id = resource.replace(/^(?:practice|written):/, '');
    let row = byExercise.get(id);
    if (!row) {
      const problem = reportProblem(id);
      if (!problem) return null;
      row = { ...problem, seconds:0, runs:0, cases:0, failedCases:0, submissions:0, accepted:0 };
      byExercise.set(id,row);
    }
    return row;
  }
  function on(key: string) { let row=byDate.get(key); if (!row) { row=empty(); byDate.set(key,row); } return row; }
  let firstRecordedDate: string | null = null;
  for (const record of records.docs) {
    const day = record.data() as ActivityDay; addDay(on(day.date),day);
    if (day.date === date) {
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
  const first = firstSolves(attempts);
  const dates = solvesByDate(first.values());
  for (const [day, count] of dates) on(day).solved = count;
  const periodStart = moveDay(date, 1 - days);
  const solvedByDay = new Map<string, TrendDay['firstSolves']>();
  for (const [id, attempt] of first) {
    const day = localDate(attempt);
    if (day < periodStart || day > date) continue;
    const problem = reportProblem(id);
    if (!problem) continue;
    const solved = solvedByDay.get(day) ?? [];
    solved.push({ ...problem, event: 'saved-' + attempt.attemptId });
    solvedByDay.set(day, solved);
  }
  // Saved turns supply stable replay links even when browser events arrive later.
  // Browser question rows remain available when there are no saved turns to show.
  const timeline = events.docs.map((entry) => timelineEvent(entry.data() as ActivityEvent))
    .filter(({ kind }) => askTurns.length === 0 || kind !== 'askTurn');
  for (const { id, at, offset, scope } of askTurns) {
    const resource = scope.startsWith('exercise/') ? scope.slice('exercise/'.length) : scope.replace(/^written\//u, 'written:');
    const subject = scope === 'general' ? { subject:'General Ask', problemId:'general-ask' } : timelineSubject(resource);
    timeline.push({ id:'ask-' + id, at, offset, label:eventLabels.askTurn, ...subject, detail:'Saved Ask conversation' });
  }
  for (const doc of written.docs) {
    const at = Date.parse(doc.get('recordedAt'));
    const offset = (doc.get('utcOffsetMinutes') as number | undefined) ?? 0;
    if (dayAt(at, offset) !== date) continue;
    const problemId = doc.get('questionId') as string;
    const verdict = doc.get('grade.verdict') as string | undefined;
    timeline.push({ id:'written-' + doc.id, at, offset, label:'Checked answer', ...timelineSubject(problemId), problemId,
      detail:verdict ? verdict[0].toUpperCase() + verdict.slice(1) : 'Answer recorded' });
  }
  // Use saved submissions as the source for attempts and first solves, including pre-telemetry practice.
  for (const attempt of attempts) {
    const key = localDate(attempt), day = on(key);
    day.submissions++;
    if (attempt.passed) day.accepted++;
    if (key === date) {
      const row = forExercise(attempt.questionId);
      if (row) { row.submissions++; if (attempt.passed) row.accepted++; }
      timeline.push({id:'saved-'+attempt.attemptId, at:Date.parse(attempt.recordedAt), offset:attempt.utcOffsetMinutes ?? 0,
        label:attempt.passed ? 'Accepted submission' : 'Submitted', ...timelineSubject(attempt.questionId), problemId:attempt.questionId, attemptId:attempt.attemptId, detail:`${attempt.passedCases}/${attempt.totalCases} tests passed`});
    }
  }
  // Client submit events and saved submissions describe the same action; keep the richer result when both exist.
  const saved = timeline.filter((item) => item.id.startsWith('saved-'));
  const deduped = timeline.filter((item) => item.kind !== 'submit' || !saved.some((record) =>
    item.attemptId ? item.attemptId === record.attemptId :
      item.outcome !== 'stopped' && item.outcome !== 'runner-error' && record.problemId === item.problemId && Math.abs(record.at - item.at) < 1500));
  const lifetime=empty(), period=empty(); for (const row of byDate.values()) sumInto(lifetime,row);
  const trend=Array.from({length:days},(_,i) => {
    const key=moveDay(date,i-days+1); const row=byDate.get(key) ?? empty(); sumInto(period,row);
    return {date:key, activeSeconds:activeSeconds(row), submissions:row.submissions, solved:row.solved, recorded:row.trackedDays>0,
      firstSolves: solvedByDay.get(key) ?? []};
  });
  return {student,points:calculateXp(dates).points,date,today,offset:selectedOffset,day:byDate.get(date) ?? empty(),lifetime,period,days,trend,
    streaks:calculateStreaks(dates, date, credits),
    timeline:deduped.sort((a,b) => b.at-a.at || a.id.localeCompare(b.id)),firstRecordedDate,
    exercises:[...byExercise.values()].sort((a,b) => b.seconds-a.seconds || b.failedCases-a.failedCases || a.title.localeCompare(b.title))};
}
