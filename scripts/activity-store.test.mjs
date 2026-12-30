import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';

const epoch = Date.parse('2026-05-01T23:59:50Z');
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const localDate = (at, offset) => new Date(at + offset * 60000).toISOString().slice(0, 10);
const slice = (mode, from = epoch, to = epoch + 20000, offsetMinutes = 0) => ({ id: randomUUID(), from, to, offsetMinutes, localDate: localDate(from, offsetMinutes), mode, resource: 'longest-run' });
const event = (kind, props = {}, at = epoch) => ({ id: randomUUID(), kind, at, localDate: localDate(at, 0), offsetMinutes: 0, ...props });

async function load(t) {
  const server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true } });
  t.after(() => server.close());
  return {
    store: await server.ssrLoadModule('/src/lib/server/activity-store.ts'),
    firestore: await server.ssrLoadModule('/src/lib/server/firestore.ts'),
    api: await server.ssrLoadModule('/src/routes/api/activity/+server.ts'),
    summary: await server.ssrLoadModule('/src/routes/api/activity/summary/+server.ts'),
    problemTime: await server.ssrLoadModule('/src/lib/server/problem-time-store.ts')
  };
}

test('activity input accepts known metrics and rejects text, invalid timestamps, sizes and unknown resources', async (t) => {
  const { store: { parseActivityBatch } } = await load(t);
  const valid = { slices: [slice('reading')], events: [event('run', { outcome:'syntax-error' }), event('returnReason', { outcome:'thinking' }), event('answerEdit', { resource:'written:foundation-run-trace', operations:1, inserted:3, deleted:2 })] };
  const now = epoch + 100_000;
  assert.deepEqual(parseActivityBatch(valid, now), valid);
  const topics = { slices:[{...slice('reading'),resource:'topic:1.01'}], events:[event('askOpen',{ resource:'topic:3.12' })] };
  assert.deepEqual(parseActivityBatch(topics, now), topics);
  const waiting = { slices:[{...slice('editing'),evaluating:true}], events:[] };
  assert.deepEqual(parseActivityBatch(waiting, now),waiting);
  for (const resource of ['longest-run','written:foundation-run-trace','paper-2023']) {
    const events = ['exit','split','hidden','blur'].map(outcome => event('interruption',{outcome,resource}));
    events.push(event('returnReason',{outcome:'paper',resource}),event('return',{resource}));
    assert.deepEqual(parseActivityBatch({slices:[],events}, now),{slices:[],events});
  }
  for (const invalid of [
    { slices:[{...slice('reading'), resource:'topic:1.99'}], events:[] },
    { slices:[], events:[event('interruption',{resource:'progress',outcome:'exit'})] },
    { slices:[], events:[event('interruption',{resource:'longest-run',outcome:'paper'})] },
    { slices:[], events:[event('returnReason',{resource:'longest-run',outcome:'split'})] },
    { slices:[], events:[event('run',{resource:'longest-run',outcome:'blur'})] },
    { ...valid, text:'code sample' }, { slices:[], events:[{ ...event('edit'), text:'key' }] },
    { slices:[{ ...slice('reading'), resource:'https://private.example/' }], events:[] },
    { slices:[{ ...slice('reading'), resource:'never-a-real-question' }], events:[] },
    { slices:[{ ...slice('reading'), resource:'written:foundation-run-trace', evaluating:true }], events:[] },
    { slices:[{ ...slice('away'), evaluating:true }], events:[] },
    { slices:[{ ...slice('reading'), offsetMinutes:-10000 }], events:[] },
    { slices:[{ ...slice('reading'), to:epoch+30001 }], events:[] },
    { slices:[{ ...slice('reading'), localDate:'2026-05-04' }], events:[] },
    { slices:[slice('reading',epoch + 220000,epoch + 230000)], events:[] },
    { slices:[], events:[event('breakStart', { outcome:'passed' })] },
    { slices:[], events:[event('run', { inserted:2 })] },
    { slices:[], events:[event('edit', { cases:3, failedCases:1 })] },
    { slices:[], events:[event('run', { cases:3, failedCases:4 })] },
    { slices:[], events:[event('submit', { cases:501, failedCases:0 })] },
    { slices:[], events:[event('submit', { failedCases:2 })] },
    { slices:[], events:[event('edit', { operations:-5 })] },
    { slices:[], events:Array.from({ length:101 }, () => event('edit')) },
    { slices:[valid.slices[0],valid.slices[0]], events:[] }
  ]) assert.equal(parseActivityBatch(invalid, now), null);
});

test('waiting for Python counts towards supervisor presence and bridges the student session; real tab departures remain visible', {
  skip: !emulator && 'Start a local Firestore emulator.', timeout: 60_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-activity';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const { store,firestore,problemTime } = await load(t);
  const start = epoch - 60_000;
  const span = (mode,a,b,waiting=false) => ({...slice(mode,start+a*1000,start+b*1000), ...(waiting && {evaluating:true})});
  const records = [span('reading',0,4),span('editing',4,14,true),span('reading',9,11),span('away',14,18),
    span('reading',18,23,true),span('editing',23,27)];
  for (const order of [records,records.toReversed()]) {
    const user = { id:randomUUID(), email:'time@example.test', name:'Timer' };
    const learner = firestore.learnerDocument(firestore.getFirestore(),user.id);
    const batch = { slices:order, events:[event('interruption',{resource:'longest-run'},start+14000)] };
    await store.writeActivity(user,batch);
    await store.writeActivity(user,batch);
    const stored = (await learner.collection('activityDays').doc(localDate(start,0)).get()).data();
    assert.equal(stored.seconds.evaluating,13);
    assert.equal(stored.seconds.away,4);
    assert.equal(stored.counts.interruption,1);
    assert.equal(stored.resources['longest-run'].engagedSeconds,10);
    assert.equal(stored.resources['longest-run'].seconds.evaluating,13);
    const { days } = await problemTime.readProblemTime(user.id,'longest-run',[]);
    assert.equal(days.length,1);
    assert.equal(days[0].engagedSeconds,10);
    assert.equal(days[0].sessions,1);
    assert.equal(days[0].interruptions,1);
    assert.equal(days[0].interruptionSeconds,4);
  }
});

test('Firestore serialises overlapping tabs, accounts, midnight and offline replays', {
  skip: !emulator && 'Start a local Firestore emulator.', timeout: 90_000
}, async (t) => {
  assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-activity';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const { store, firestore, api, summary } = await load(t);
  const db = firestore.getFirestore();
  const user = { id: randomUUID(), email:'student@example.test', name:'Student' };
  const other = { id: randomUUID(), email:'other@example.test', name:'Other' };
  const ref = firestore.learnerDocument(db, user.id);
  const day = async (date) => (await ref.collection('activityDays').doc(date).get()).data();
  const one = '2026-05-01'; const two = '2026-05-02';
  await store.registerActivityLearner(user);
  const initialIdentity = (await ref.get()).get('identity');
  assert.equal(initialIdentity.uid,user.id);
  assert.equal(initialIdentity.email,user.email);
  const base = { slices:[slice('away')], events:[event('edit',{ operations:3, inserted:5, deleted:2 }), event('run',{ outcome:'syntax-error'})] };
  const foreground = { slices:[slice('editing',epoch+5000,epoch+15000)], events:[event('returnReason', { outcome:'reference' })] };
  await Promise.all([store.writeActivity(user,base), store.writeActivity(user,foreground), store.writeActivity(user,base)]);
  const first = await day(one);
  assert.deepEqual(first.seconds,{away:5,editing:5});
  assert.deepEqual((await day(two)).seconds,{away:5,editing:5});
  assert.equal(first.counts.edit,1); assert.equal(first.operations,3); assert.equal(first.inserted,5); assert.equal(first.deleted,2);
  assert.equal(first.runOutcomes['syntax-error'],1); assert.equal(first.outcomes.reference,1);
  assert.equal(first.resources['longest-run'].engagedSeconds,5);
  const correction = { slices:[slice('editing',epoch,epoch+20000,60)], events:[] };
  await store.writeActivity(user,correction);
  assert.equal(Object.values((await day(one)).seconds).reduce((a,b)=>a+b),0);
  assert.equal((await day(two)).seconds.editing,20);
  assert.equal((await day(one)).resources['longest-run'].engagedSeconds,0);
  assert.equal((await day(two)).resources['longest-run'].engagedSeconds,20);
  await store.writeActivity(user,{ slices:[{...base.slices[0],to:epoch+30000}], events:[{...base.events[0],inserted:300}] });
  assert.equal((await day(one)).inserted,5);
  await store.writeActivity(other,base);
  const otherRef = firestore.learnerDocument(db,other.id);
  assert.deepEqual((await otherRef.collection('activityDays').doc(one).get()).get('seconds'),{away:10});
  assert.equal((await ref.get()).get('identity').firstSeenAt, initialIdentity.firstSeenAt);
  const start = epoch - 60_000;
  const working = {slices:[slice('editing',start,start+5000)],events:[]};
  const otherTask = {slices:[{...slice('editing',start,start+5000),resource:'practice:look-and-say'}],events:[]};
  const stronger = {slices:[{...slice('reading',start+6000,start+9000),resource:'look-and-say'},
    slice('thinking',start+6000,start+9000)],events:[event('run',{resource:'practice:look-and-say',outcome:'wrong-answer',cases:3,failedCases:2}),
    event('submit',{resource:'look-and-say',outcome:'passed',cases:5,failedCases:0})]};
  const al = {...user,id:randomUUID()}, be = {...user,id:randomUUID()};
  for (const pair of [[al,[working,otherTask,stronger]],[be,[stronger,otherTask,working]]]) {
    for (const b of pair[1]) await store.writeActivity(pair[0],b);
    const totals = (await firestore.learnerDocument(db,pair[0].id).collection('activityDays').doc(one).get()).data();
    // The lexically earlier exercise wins equally ranked overlapping observations.
    assert.equal(totals.resources['longest-run'].engagedSeconds,8);
    assert.equal(totals.resources['look-and-say'].engagedSeconds,0);
    assert.equal(totals.resources['look-and-say'].runOutcomes['wrong-answer'],1);
    assert.equal(totals.resources['look-and-say'].submitOutcomes.passed,1);
    assert.equal(totals.cases,8); assert.equal(totals.failedCases,2);
    assert.equal(totals.resources['look-and-say'].runCases,3); assert.equal(totals.resources['look-and-say'].failedRunCases,2);
    assert.equal(totals.resources['look-and-say'].submitCases,5); assert.equal(totals.resources['look-and-say'].failedSubmitCases,0);
    assert.equal(totals.seconds.editing,5); assert.equal(totals.seconds.thinking,3);
  }
  const post = (signed, body, origin='https://bio.test', account=signed?.id, signal) => api.POST({
    request: new Request('https://bio.test/api/activity',{ method:'POST', signal, headers:{'content-type':'application/json',origin,'x-bio-progress-account':account??''},body:JSON.stringify(body)}),
    locals:{user:signed},url:new URL('https://bio.test/api/activity') });
  assert.equal((await post(null,base)).status,401);
  assert.equal((await post(user,base,'https://unrelated.example')).status,403);
  assert.equal((await post(user,base,'https://bio.test',other.id)).status,409);
  assert.equal((await post(user,{slices:[],events:[{...event('run'),rawText:'private'}]})).status,400);
  assert.equal((await post(user,undefined,undefined,undefined,AbortSignal.abort())).status,408);
  assert.equal((await post(user,base)).status,200);
  const getSummary = (signed, account=signed?.id) => summary.GET({
    request: new Request('https://bio.test/api/activity/summary',{ headers:{'x-bio-progress-account':account??''} }),
    locals:{user:signed} });
  assert.equal((await getSummary(null)).status,401);
  assert.equal((await getSummary(user,other.id)).status,409);
  const time = await getSummary(user);
  assert.match(time.headers.get('cache-control'), /private, no-store/);
  assert.deepEqual((await time.json()).days, [{date:one,activeSeconds:0},{date:two,activeSeconds:20}]);
  assert.deepEqual((await (await getSummary(other)).json()).days, [{date:one,activeSeconds:0},{date:two,activeSeconds:0}]);
});
