import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
test('problem time stays exact after late cross-day updates, retries, legacy allocation and signed account changes', {
  skip: !emulator && 'Start a local Firestore emulator.', timeout: 90_000
}, async t => {
  assert.match(emulator,/^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-problem-time';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true,hmr:false}});
  t.after(() => vite.close());
  const store = await vite.ssrLoadModule('/src/lib/server/activity-store.ts');
  const timer = await vite.ssrLoadModule('/src/lib/server/problem-time-store.ts');
  const { sumProblemDays, secondsToFirstSolve } = await vite.ssrLoadModule('/src/lib/activity/problem-time.ts');
  const {getFirestore,learnerDocument} = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const api = await vite.ssrLoadModule('/src/routes/api/activity/problem/+server.ts');
  const user = { id:randomUUID(),name:'Isolated test',email:'timer@example.test' };
  const other = {...user,id:randomUUID()};
  const base = Date.parse('2026-05-01T23:59:48Z')/1000;
  const day = Math.floor(base/86_400);
  const days = [day,day+1];
  const problem = 'longest-run';
  const written = 'written:foundation-run-trace';
  const slice = (start,end,mode='reading',resource=problem) => ({id:randomUUID(),from:(base+start)*1000,to:(base+end)*1000,localDate:new Date((base+start)*1000).toISOString().slice(0,10),offsetMinutes:0,mode,resource});
  const save = (...slices) => store.writeActivity(user,{slices,events:[]});
  const read = (q=problem) => timer.readProblemTime(user.id,q,days);
  assert.deepEqual((await read()).days,[]);
  const mid = slice(12,20);
  await Promise.all([save(mid,slice(620,630,'editing')),save(slice(0,8)),save(mid)]);
  const result = await read();
  assert.deepEqual(sumProblemDays(result.days),{engagedSeconds:26,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(result.detail,[{day,present:[[base,base+8]],engaged:[[base,base+8]]},{day:day+1,present:[[base+12,base+20],[base+620,base+630]],engaged:[[base+12,base+20],[base+620,base+630]]}]);
  // A late idle observation joins the time on each side of midnight without adding engaged time.
  await save(slice(8,12,'idle'));
  assert.deepEqual(sumProblemDays((await read()).days),{engagedSeconds:26,sessions:2,interruptions:0,interruptionSeconds:0});
  // Later cross-device evidence moves four previously engaged seconds to a different question.
  await save(slice(2,6,'editing',written));
  assert.deepEqual(sumProblemDays((await read()).days),{engagedSeconds:22,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(sumProblemDays((await read(written)).days),{engagedSeconds:4,sessions:1,interruptions:0,interruptionSeconds:0});
  // Open-ended absence contributes neither a session nor interruption seconds.
  await save(slice(635,660,'away'),slice(660,670,'break'));
  assert.equal(sumProblemDays((await read()).days).interruptionSeconds,4);
  // Recovery for installations with attributed UTC buckets from before the timing view.
  const ref = learnerDocument(getFirestore(),user.id).collection('problemTimes').doc(problem);
  await Promise.all([ref.delete(), ...days.map(d => ref.collection('days').doc(String(d)).delete())]);
  const recovered = await read();
  assert.deepEqual(sumProblemDays(recovered.days),{engagedSeconds:22,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(recovered.detail[0].present,[[base,base+2],[base+6,base+12]]);
  const get = (signed,query,account=signed?.id) => {
    const url = new URL('https://bio.test/api/activity/problem?'+query);
    return api.GET({locals:{user:signed},url,request:new Request(url,{headers:{'x-bio-progress-account':account??''}})});
  };
  assert.equal((await get(null,'questionId=longest-run')).status,401);
  assert.equal((await get(user,'questionId=longest-run',other.id)).status,409);
  assert.equal((await get(user,'questionId=invalid')).status,404);
  assert.equal((await get(user,'questionId=longest-run&day=not-a-date')).status,400);
  assert.equal((await get(user,'questionId=longest-run'+('&day=5'.repeat(9)))).status,400);
  const otherValue=await (await get(other,'questionId=longest-run&day='+day)).json();
  assert.deepEqual(otherValue,{days:[],detail:[{day,present:[],engaged:[]}]});
  const output=await get(user,'questionId=written%3Afoundation-run-trace&day='+day);
  assert.equal(output.status,200); assert.match(output.headers.get('cache-control'),/no-store/);
  assert.equal((await output.json()).days[0].engagedSeconds,4);

  await t.test('screen breaks survive out-of-order uploads, retries, first index reads, and UTC midnight', async () => {
    const learner = {...user, id:randomUUID()};
    const at = (base+12)*1000;
    const interruption = { id:randomUUID(),resource:written,kind:'interruption',outcome:'split',at,
      localDate:new Date(at).toISOString().slice(0,10),offsetMinutes:0 };
    const send = (slices=[],events=[]) => store.writeActivity(learner,{slices,events});
    await send([],[interruption]);
    await send([slice(0,12,'thinking',written),slice(15,20,'reading',written)]);
    await send([],[interruption]);
    const result = await timer.readProblemTime(learner.id,written,days);
    assert.deepEqual(result.detail[0].breaks,[base+12]);
    assert.deepEqual(sumProblemDays(result.days),{engagedSeconds:17,sessions:2,interruptions:1,interruptionSeconds:3});
    await send([],[{...interruption,id:randomUUID(),outcome:'exit',at:at+5000}]);
    const refreshed = await timer.readProblemTime(learner.id,written,[]);
    assert.deepEqual(sumProblemDays(refreshed.days),{engagedSeconds:17,sessions:3,interruptions:1,interruptionSeconds:3});
  });

  await t.test('the first solve splits active time without dropping later work or unrelated days', async () => {
    const learner = learnerDocument(getFirestore(), user.id);
    const question = learner.collection('questions').doc(problem);
    const attempt = (seconds, passed = true) => ({
      questionId: problem, attemptId: randomUUID(), recordedAt: new Date((base + seconds) * 1000).toISOString(),
      passed, passedCases: passed ? 3 : 1, totalCases: 3
    });
    const newer = attempt(625);
    const first = attempt(16.5);
    const failed = attempt(1, false);
    const attempts = learner.collection('attempts');
    await Promise.all([
      question.set({ attempts: 3, solved: true, best: newer, latest: newer }),
      ...[newer, first, failed].map(item => attempts.doc(item.attemptId).set(item)),
      attempts.doc(randomUUID()).set({ ...attempt(0), questionId: 'look-and-say' })
    ]);
    const before = ({days,detail,finishedAt}) => secondsToFirstSolve(days, new Map(detail.map(d => [d.day,d])), finishedAt);
    const cut = await timer.readProblemTime(user.id, problem, [day, day+2]);
    assert.equal(cut.finishedAt, Date.parse(first.recordedAt));
    assert.deepEqual(cut.detail.find(item => item.day === day+1), {
      day: day+1, present: [[base+12,base+20],[base+620,base+630]], engaged: [[base+12,base+20],[base+620,base+630]]
    });
    assert.equal(before(cut), 8, 'a sample exactly at acceptance belongs to later work');
    assert.deepEqual(cut.detail.find(item => item.day === day+2), { day: day+2, present: [], engaged: [] });
    assert.deepEqual(sumProblemDays(cut.days), { engagedSeconds: 22, sessions: 2, interruptions: 1, interruptionSeconds: 4 });
    assert.equal((await question.get()).get('firstSolved.attemptId'), first.attemptId);
    assert.equal((await ref.collection('days').doc(String(day+1)).get()).get('engagedSeconds'), 18);

    const { writeAttempt } = await vite.ssrLoadModule('/src/lib/server/progress-store.ts');
    const offline = attempt(7.501);
    await writeAttempt(user.id, offline);
    const revised = await timer.readProblemTime(user.id, problem, []);
    assert.equal(revised.finishedAt, Date.parse(offline.recordedAt));
    assert.deepEqual(revised.days.map(summary => summary.day), [day, day+1]);
    assert.equal(before(revised), 4);
    assert.equal(sumProblemDays(revised.days).engagedSeconds, 22);
    assert.deepEqual(revised.detail, [{ day, present: [[base,base+2],[base+6,base+12]], engaged: [[base,base+2],[base+6,base+8]] }]);
    await learner.collection('textAttempts').doc(randomUUID()).set({
      questionId: written.slice(8), recordedAt: new Date(base*1000).toISOString(), grade: { verdict: 'correct' }
    });
    assert.equal((await read(written)).finishedAt, undefined);
    assert.equal(sumProblemDays((await read(written)).days).engagedSeconds, 4);
  });

  await t.test('a bucket rebuild counts an evaluation wait as presence only', async () => {
    const learner = learnerDocument(getFirestore(), other.id);
    const seconds = Buffer.alloc(timer.activityBucketSeconds * 2);
    const resourceSlots = Buffer.alloc(seconds.length);
    for (let i = 0; i < 10; i++) {
      const editing = (840 << 3) | 7;
      seconds.writeUInt16LE(i >= 3 && i < 8 ? editing | timer.evaluationExcludedFlag : editing, i*2);
      resourceSlots.writeUInt16LE(1, i*2);
    }
    const bucket = day * 86_400 / timer.activityBucketSeconds;
    await learner.collection('activityBuckets').doc(String(bucket)).set({ seconds, resourceSlots, resources: [problem] });
    // Force migration on an account whose empty index was read earlier.
    await learner.collection('problemTimes').doc(problem).delete();
    const view = await timer.readProblemTime(other.id, problem, [day]);
    const start = day*86_400;
    assert.deepEqual(view.detail, [{ day, present: [[start,start+10]], engaged: [[start,start+3],[start+8,start+10]] }]);
    assert.deepEqual(sumProblemDays(view.days), { engagedSeconds: 5, sessions: 1, interruptions: 0, interruptionSeconds: 0 });
  });
});
