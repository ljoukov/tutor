import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('supervisor reports join device-local days and prior attempts without exposing student text', {
  skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a loopback emulator.'
}, async (t) => {
  assert.match(emulator, /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/);
  process.env.SUPERVISOR_APP = '1';
  process.env.GCP_PROJECT_ID = 'demo-bio-threads';
  process.env.FIRESTORE_DATABASE_ID = 'supervisor-reports-test';
  const server = await createServer({ mode:'test', logLevel:'error', server:{middlewareMode:true} });
  t.after(() => server.close());
  const { getFirestore, learnerDocument } = await server.ssrLoadModule('/src/lib/server/firestore.ts');
  const { supervisorRoster, supervisorReport } = await server.ssrLoadModule('/src/lib/server/supervisor-reports.ts');
  const { calculateActivity } = await server.ssrLoadModule('/src/lib/progress/activity.ts');
  const { addAttempt } = await server.ssrLoadModule('/src/lib/progress/model.ts');
  const { activeSeconds, onPageSeconds } = await server.ssrLoadModule('/src/lib/supervisor/report.ts');
  const db = getFirestore();
  const student = { uid:randomUUID(), name:'Sample student', email:'sample@example.test', lastOffsetMinutes:120 };
  const other = { uid:randomUUID(), name:'New account', email:'empty@example.test' };
  const bonus = { uid:randomUUID(), name:'Account with a bonus', lastOffsetMinutes:120 };
  const ref = learnerDocument(db,student.uid);
  const recordedAt = '2026-05-04T23:10:00.000Z';
  const date = '2026-05-05';
  const now = Date.parse(recordedAt);
  const batch = db.batch();
  batch.set(ref,{identity:student,streakCredits:{'2026-05-04':{reason:'Runner unavailable'},'2026-02-30':{reason:'Invalid fixture'}}});
  batch.set(learnerDocument(db,other.uid),{identity:other});
  const bonusRef = learnerDocument(db,bonus.uid);
  batch.set(bonusRef,{identity:bonus});
  batch.set(ref.collection('activityDays').doc(date),{
    date, seconds:{editing:120,thinking:60,evaluating:12,idle:18,away:40}, counts:{run:3,askTurn:1,interruption:1}, operations:21,
    runCases:5, failedRunCases:2, inserted:32, deleted:7, lastOffsetMinutes:120,
    resources:{'practice:longest-run':{engagedSeconds:120,counts:{run:3},cases:5,failedCases:2},
      'written:foundation-run-trace':{engagedSeconds:60,counts:{interruption:1}}}
  });
  batch.set(ref.collection('activityDays').doc('2026-05-04'),{
    date:'2026-05-04',seconds:{reading:50,idle:10},counts:{},resources:{}
  });
  batch.set(ref.collection('activityEvents').doc('reason'),{
    kind:'returnReason',id:'reason',at:now,localDate:date,offsetMinutes:120,outcome:'reference',resource:'practice:longest-run'
  });
  batch.set(ref.collection('activityEvents').doc('pause'),{
    kind:'interruption',id:'pause',at:now-2000,localDate:date,offsetMinutes:120,outcome:'split',resource:'written:foundation-run-trace'
  });
  batch.set(ref.collection('activityEvents').doc('response'),{
    kind:'answerEdit',id:'response',at:now,localDate:date,offsetMinutes:120,operations:2,resource:'paper-2024'
  });
  const original={attemptId:'first',questionId:'longest-run',passed:true,passedCases:4,totalCases:4,
    recordedAt,utcOffsetMinutes:120};
  batch.set(ref.collection('attempts').doc('first'),original);
  const later={...original,attemptId:'repeat',recordedAt:'2026-05-06T14:00:00.000Z'};
  batch.set(ref.collection('attempts').doc('repeat'),later);
  const askScope = (learner, scope) => learner.collection('askScopes').doc(Buffer.from(scope).toString('base64url'));
  const exerciseThread = askScope(ref, 'exercise/longest-run').collection('threads').doc('thread');
  const generalThread = askScope(ref, 'general').collection('threads').doc('thread');
  const otherThread = askScope(learnerDocument(db, other.uid), 'general').collection('threads').doc('thread');
  const nearMidnight = Date.parse('2026-05-05T23:55:00Z');
  for (const thread of [exerciseThread, generalThread, otherThread]) batch.set(thread, { updatedAt: nearMidnight });
  batch.set(exerciseThread.collection('turns').doc('after-midnight-local'), {
    createdAt: nearMidnight, request:{ utcOffsetMinutes:120, text:'Private exercise text', runOutput:'Private run diagnostic' }, status:'answered'
  });
  batch.set(exerciseThread.collection('turns').doc('still-previous-day'), {
    createdAt: nearMidnight, request:{ utcOffsetMinutes:0, text:'Private different day' }, status:'answered'
  });
  batch.set(generalThread.collection('turns').doc('old-turn-without-offset'), {
    createdAt: nearMidnight, request:{ text:'Private general text' }, status:'failed'
  });
  batch.set(otherThread.collection('turns').doc('unrelated'), { createdAt: nearMidnight, request: { utcOffsetMinutes:120 } });
  // Records from before firstSolved was introduced must use the actual first accepted attempt.
  batch.set(ref.collection('questions').doc('longest-run'),{solved:true,best:later});
  const bonusSolves = [
    { ...original, attemptId:'a', questionId:'two-baskets' },
    { ...original, attemptId:'b', questionId:'bank-market-day', recordedAt:'2026-05-05T00:10:00.000Z' },
    { ...original, attemptId:'c', questionId:'cut-and-deal', recordedAt:'2026-05-05T01:20:00.000Z' }
  ];
  for (const attempt of bonusSolves) batch.set(bonusRef.collection('attempts').doc(attempt.attemptId), attempt);
  batch.set(bonusRef.collection('attempts').doc('repeat'), { ...bonusSolves[0], attemptId:'repeat', recordedAt:later.recordedAt });
  await batch.commit();

  const roster=await supervisorRoster(now);
  const row=roster.find((s) => s.uid===student.uid);
  assert.equal(row.activeSeconds,230);
  assert.equal(row.dailyStreak,2);
  assert.equal(row.weeklyStreak,1);
  assert.deepEqual(row.tracks.map(({ number, covered, total }) => [number, covered, total]),
    [[1,0,12],[2,0,13],[3,0,12]], 'A solved stepping stone gives no direct topic credit');
  assert.equal(row.solved,1);
  assert.equal(row.points,1);
  assert.equal(roster.find((s) => s.uid===other.uid).activeSeconds,null);
  assert.equal(roster.find((s) => s.uid===other.uid).points,0);
  const expectedXp = calculateActivity(Object.fromEntries(bonusSolves.map((attempt) =>
    [attempt.questionId, addAttempt(undefined, attempt)])), date).points;
  assert.equal(expectedXp,4);
  assert.equal(roster.find((s) => s.uid===bonus.uid).points,expectedXp);
  assert.equal((await (await supervisorReport(bonus.uid, '2026-05-04', 7, now)).report).points,expectedXp);
  const detail=await supervisorReport(student.uid,null,7,now);
  assert.equal(detail.student.uid, student.uid);
  assert.equal(detail.today, date);
  assert.ok(detail.report instanceof Promise);
  const result=await detail.report;
  assert.equal(result.date,date);
  assert.equal(result.points,row.points);
  assert.equal(result.streaks.dailyStreak,row.dailyStreak);
  assert.deepEqual(result.streaks.week[0],{date:'2026-05-04',solved:0,practised:false,credited:true});
  assert.equal(result.day.solved,1);
  assert.equal(result.day.accepted,1);
  assert.equal(result.lifetime.accepted,2);
  assert.equal(result.lifetime.solved,1);
  assert.equal(result.day.runCases,5);
  assert.equal(result.day.failedRunCases,2);
  assert.equal(result.day.seconds.evaluating,12);
  assert.equal(result.period.seconds.evaluating,12);
  assert.equal(result.lifetime.seconds.evaluating,12);
  assert.equal(activeSeconds(result.day),180);
  assert.equal(onPageSeconds(result.day),210);
  assert.equal(result.day.edits,21);
  assert.deepEqual(result.exercises.map((q) => [q.id,q.seconds,q.failedCases]),[['longest-run',120,2],['foundation-run-trace',60,0]]);
  assert.deepEqual(result.exercises[0].rating, { score:900, source:'bio', difficulty:'Easy' });
  const { render } = await server.ssrLoadModule('svelte/server');
  const { default: ExerciseActivity } = await server.ssrLoadModule('/src/lib/supervisor/report/ExerciseActivity.svelte');
  const exercise = render(ExerciseActivity, { props: { exercises: result.exercises, tracked: true, uid: student.uid, date } }).body;
  for (const section of [exercise.split('<table')[0], exercise.split('<tbody')[1]]) {
    assert.match(section, /href="\/student\/[^/]+\/problem\/longest-run\?date=2026-05-05"/);
    assert.match(section, /data-difficulty="Easy"/);
    assert.match(section, /data-rating="900"/);
  }
  assert.equal(result.timeline.find((e) => e.id==='reason').detail,'Checked a reference');
  const pause = result.timeline.find((e) => e.id==='pause');
  assert.equal(pause.label,'Session paused');
  assert.equal(pause.detail,'Window smaller than screen');
  assert.equal(pause.problemId,'foundation-run-trace');
  assert.equal(pause.kind,'interruption');
  const answer = result.timeline.find((e) => e.id==='response');
  assert.equal(answer.label,'Edited an answer');
  assert.equal(answer.subject,'2024 paper');
  assert.equal(answer.detail,'2 edits');
  assert.ok(result.timeline.some(({ id }) => id === 'ask-still-previous-day'), 'tracked dates also show their saved questions');
  assert.equal(result.trend.length,7);
  const gap = await (await supervisorReport(student.uid,'2026-05-06',7,now)).report;
  assert.equal(gap.day.trackedDays,0);
  assert.equal(gap.day.counts.run,0);
  assert.deepEqual(gap.trend.flatMap(day => day.firstSolves.map(problem => [day.date, problem.id, problem.event, problem.rating.score])),
    [['2026-05-05', 'longest-run', 'saved-first', 900]], 'link only the first acceptance on the student’s local day');
  const { default: ActivityTrend } = await server.ssrLoadModule('/src/lib/supervisor/report/ActivityTrend.svelte');
  const trend = render(ActivityTrend, { props: { report:gap } }).body;
  assert.match(trend, /Highest first-solve rating/);
  assert.match(trend, /\/problem\/longest-run\?event=saved-first&amp;date=2026-05-05/);
  assert.match(trend, /data-rating="900"/);
  assert.deepEqual(gap.timeline.map(({ id, problemId, offset }) => [id, problemId, offset]), [
    ['saved-repeat', 'longest-run', 120], ['ask-after-midnight-local', 'longest-run', 120], ['ask-old-turn-without-offset', 'general-ask', 120]
  ]);
  assert.doesNotMatch(JSON.stringify(gap.timeline), /Private|unrelated/);
  const { default: EventTimeline } = await server.ssrLoadModule('/src/lib/supervisor/report/EventTimeline.svelte');
  const timelineMarkup = render(EventTimeline, { props:{ events:gap.timeline, uid:student.uid, date:gap.date, tracked:false } }).body;
  assert.match(timelineMarkup, /Run and edit history is unavailable for/);
  assert.match(timelineMarkup, /\/problem\/longest-run\?event=ask-after-midnight-local/);
  assert.equal(gap.timeline.find(({ id }) => id === 'saved-repeat')?.rating?.score, 900);
  assert.match(timelineMarkup, /data-rating="900"/);
  assert.match(timelineMarkup, /\/ask\?event=ask-old-turn-without-offset/);
  const delayed = db.batch();
  delayed.set(ref.collection('activityDays').doc(gap.date), {
    date:gap.date, counts:{ run:1, askTurn:1 }, lastOffsetMinutes:120
  });
  delayed.set(ref.collection('activityEvents').doc('delayed-run'), {
    id:'delayed-run', kind:'run', outcome:'wrong-answer', at:nearMidnight - 1000,
    localDate:gap.date, offsetMinutes:120, resource:'practice:longest-run'
  });
  delayed.set(ref.collection('activityEvents').doc('delayed-question'), {
    id:'delayed-question', kind:'askTurn', at:nearMidnight, localDate:gap.date, offsetMinutes:120, resource:'practice:longest-run'
  });
  delayed.set(ref.collection('activityEvents').doc('question-without-saved-turn'), {
    id:'question-without-saved-turn', kind:'askTurn', at:Date.parse('2026-05-04T12:00:00Z'),
    localDate:'2026-05-04', offsetMinutes:120, resource:'practice:longest-run'
  });
  await delayed.commit();
  const merged = await (await supervisorReport(student.uid,gap.date,7,now)).report;
  assert.equal(merged.day.trackedDays,1);
  assert.equal(merged.day.counts.run,1);
  assert.equal(merged.day.counts.askTurn,1);
  assert.deepEqual(merged.timeline.filter(({ label }) => label === 'Asked a question'),
    gap.timeline.filter(({ label }) => label === 'Asked a question'));
  assert.equal(merged.timeline.find(({ id }) => id === 'delayed-run').label,'Ran code');
  const old=await (await supervisorReport(student.uid,'2026-05-04',28,now)).report;
  assert.equal(old.timeline.find(({ id }) => id === 'question-without-saved-turn').label,'Asked a question');
  assert.equal(old.day.trackedDays,1);
  assert.equal(old.streaks.dailyStreak,1);
  assert.equal(old.streaks.week[0].credited,true);
  assert.equal(old.streaks.week[1].practised,false);
  assert.equal(old.day.solved,0);
  assert.equal(old.points,row.points);
  assert.equal(old.trend.length,28);
  assert.deepEqual(old.trend.flatMap(day => day.firstSolves), []);
  assert.equal(await supervisorReport('unknown-'+randomUUID(),date,7,now),null);
});
