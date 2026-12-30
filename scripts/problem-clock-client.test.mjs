import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

async function fixture(t) {
  const vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true, ws:false}});
  t.after(() => vite.close());
  const { createProblemTime } = await vite.ssrLoadModule('/src/lib/activity/problem-clock.svelte.ts');
  const { localProblemPrefix, queuePrefix, createProblemJournal } = await vite.ssrLoadModule('/src/lib/activity/problem-local.ts');
  const { summariseProblemDay } = await vite.ssrLoadModule('/src/lib/activity/problem-time.ts');
  const state = new Map();
  const owner = 'test-student';
  const problem = 'next-ticket';
  const start = (Math.floor(Date.now() / 86_400_000) - 3) * 86_400;
  const day = start / 86_400;
  const span = (end) => ({ day, present:[[start, start + end]], engaged:[[start, start + end]] });
  const snapshot = (end) => ({days:[summariseProblemDay(span(end))], detail:[span(end)]});
  const periodic = [];
  const globals = {
    window: Object.assign(new EventTarget(), {setInterval(fn,delay) { periodic.push(fn); return setInterval(fn,delay); }}),
    document: Object.assign(new EventTarget(), {visibilityState:'visible'}),
    navigator: {onLine:true}, localStorage: {
      get length() { return state.size; },
      getItem: (key) => state.get(key) ?? null, setItem: (key, value) => state.set(key, value),
      key: (i) => Array.from(state.keys())[i] ?? null, removeItem: key => state.delete(key)
    }
  };
  for (const [name,value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(() => { if (original) Object.defineProperty(globalThis,name,original); else delete globalThis[name]; });
  }
  const cacheKey = 'bio:problem:server:' + owner + ':' + problem;
  const journalKey = localProblemPrefix(owner, problem) + day + ':tab';
  const queueKey = queuePrefix(owner) + 'batch';
  const slice = (from, to) => ({ resource:problem, mode:'reading', from:(start+from)*1000, to:(start+to)*1000 });
  const createClock = (finishedAt) => {
    const clock = createProblemTime();
    t.after(clock.watch(owner, problem, finishedAt));
    return clock;
  };
  return { vite, state, cacheKey, journalKey, queueKey, createProblemTime, createClock, snapshot, span, day, owner, problem, start, slice, createProblemJournal, periodic };
}

const settled = () => new Promise(done => setImmediate(done));

test('a return queued while its interruption is uploading follows immediately', async (t) => {
  const {vite,owner} = await fixture(t);
  const {createActivityOutbox} = await vite.ssrLoadModule('/src/lib/activity/outbox.ts');
  const outbox = createActivityOutbox(owner);
  const response = Promise.withResolvers();
  const calls = [];
  t.mock.method(globalThis,'fetch', (_,init) => {
    calls.push(JSON.parse(init.body).events.map(event => event.kind));
    return calls.length === 1 ? response.promise : Promise.resolve(Response.json({ok:true}));
  });
  outbox.save({slices:[],events:[{kind:'interruption'}]});
  const first = outbox.drain();
  outbox.save({slices:[],events:[{kind:'returnReason'},{kind:'return'}]});
  await outbox.drain();
  assert.equal(calls.length,1);
  response.resolve(Response.json({ok:true}));
  await first;
  await settled();
  assert.deepEqual(calls,[['interruption'],['returnReason','return']]);
  assert.equal(localStorage.length,0);
  outbox.stop();
});

test('the entry screen contributes no time and a covered workspace records only one interruption until resumed', async (t) => {
  let activity;
  t.after(() => activity?.stop());
  const {vite,state,owner,problem,start,periodic} = await fixture(t);
  const {startActivity} = await vite.ssrLoadModule('/src/lib/activity/tracker.ts');
  const {noteStudyEvent} = await vite.ssrLoadModule('/src/lib/activity/events.ts');
  const {queuePrefix,storedDays} = await vite.ssrLoadModule('/src/lib/activity/problem-local.ts');
  const {summariseProblemDay} = await vite.ssrLoadModule('/src/lib/activity/problem-time.ts');
  let now = start * 1000;
  t.mock.method(Date,'now',() => now);
  navigator.onLine = false;
  document.hasFocus = () => document.visibilityState === 'visible';
  globalThis.Element = class {};
  t.after(() => { delete globalThis.Element; });
  let resource = problem;
  const screen = {required:true,allowed:false,interrupted:false,reason:'exit'};
  activity = startActivity(owner, () => resource, () => undefined, screen);
  const tick = (seconds) => { now += seconds * 1000; periodic[0](); };
  const batches = () => [...state].filter(([key]) => key.startsWith(queuePrefix(owner))).map(([,payload]) => JSON.parse(payload));
  for (const [id,reason] of [[problem,'exit'],['written:foundation-run-trace','split'],['paper-2023','hidden']]) {
    resource = id;
    Object.assign(screen,{allowed:false,interrupted:false,reason:'exit'});
    activity.navigate();
    tick(22);
    assert.ok(!batches().some(batch => [...batch.events,...batch.slices].some(record => record.resource === id)));
    Object.assign(screen,{allowed:true,reason:null});
    activity.navigate();
    tick(6);
    Object.assign(screen,{allowed:false,interrupted:true,reason});
    activity.navigate();
    document.visibilityState = 'hidden';
    window.dispatchEvent(new Event('blur'));
    document.dispatchEvent(new Event('visibilitychange'));
    tick(15);
    document.visibilityState = 'visible';
    window.dispatchEvent(new Event('focus'));
    tick(2);
    noteStudyEvent('returnReason',{outcome:'paper'});
    Object.assign(screen,{allowed:true,interrupted:false,reason:null});
    activity.navigate();
    tick(4);
    resource = 'progress';
    screen.required = false;
    activity.navigate();
    const events = batches().flatMap(batch => batch.events).filter(event => event.resource === id);
    assert.deepEqual(events.map(event => [event.kind,event.outcome]),[['interruption',reason],['returnReason','paper'],['return',undefined]]);
    const slices = batches().flatMap(batch => batch.slices).filter(slice => slice.resource === id);
    const duration = mode => slices.filter(slice => slice.mode === mode).reduce((total,slice) => total+(slice.to-slice.from),0);
    assert.equal(duration('reading'),10_000);
    assert.equal(duration('away'),17_000);
    const days = storedDays(owner,id);
    if (id.startsWith('paper-')) assert.equal(days.size,0);
    else {
      const result = summariseProblemDay([...days.values()][0]);
      assert.equal(result.sessions,2);
      assert.equal(result.engagedSeconds,10);
    }
    screen.required = true;
  }
});

test('returning to a problem immediately restores recently acknowledged time before a fresh read', async (t) => {
  const {state,cacheKey,journalKey,snapshot,span,createClock} = await fixture(t);
  // The first GET saw two seconds. A later POST saved twenty before we left the page.
  state.set(cacheKey, JSON.stringify(snapshot(2)));
  state.set(journalKey, JSON.stringify(span(20)));
  const response = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', () => response.promise);
  const clock = createClock();
  assert.equal(clock.ready,true);
  assert.equal(clock.summary.engagedSeconds,20);
  // Reconciliation still accepts ownership corrections when two devices overlapped.
  response.resolve(Response.json(snapshot(18)));
  await settled();
  assert.equal(clock.summary.engagedSeconds,18);
});

test('a newly signed-in device uses the remote first solve and rejects later queued, acknowledged and live work', async (t) => {
  const {state,cacheKey,queueKey,createClock,snapshot,start,slice,owner,problem,createProblemJournal,periodic} = await fixture(t);
  const finishedAt = (start + 20) * 1000 + 500;
  const response = Promise.withResolvers();
  const get = t.mock.method(globalThis,'fetch',() => response.promise);
  const clock = createClock();
  assert.equal(clock.ready,false);
  assert.equal(clock.finishedAt,undefined);
  const later = { slices:[slice(60,90),slice(86_400,86_405)] };
  state.set(queueKey,JSON.stringify(later));
  response.resolve(Response.json({ ...snapshot(20), finishedAt }));
  await settled();
  assert.equal(clock.ready,true);
  assert.equal(clock.finishedAt,finishedAt);
  const expected = {engagedSeconds:20, sessions:1,interruptions:0,interruptionSeconds:0};
  assert.deepEqual(clock.summary,expected);
  const laterTime = Date.now()+15_000;
  t.mock.method(Date,'now',() => laterTime);
  window.dispatchEvent(new CustomEvent('bio:activity-ack',{detail:{account:owner,batch:later}}));
  periodic[0]();
  await new Promise(done => setTimeout(done,20));
  assert.equal(get.mock.callCount(),1);
  const journal = createProblemJournal(owner);
  journal.record(problem,(start+21)*1000,(start+70)*1000,'reading');
  assert.deepEqual(clock.summary,expected);
  journal.flush();
  assert.deepEqual(clock.summary,expected);
  assert.equal(JSON.parse(state.get(cacheKey)).finishedAt,finishedAt);
  get.mock.mockImplementation(async () => Response.json({...snapshot(20), finishedAt}));
  window.dispatchEvent(new CustomEvent('bio:activity-ack',{detail:{account:owner,batch:{slices:[slice(2,3)]}}}));
  await new Promise(done => setTimeout(done,20));
  assert.equal(get.mock.callCount(),2);
  // The next visit can recover the cutoff before it has progress or network access.
  navigator.onLine = false;
  const revisited = createClock();
  assert.equal(revisited.ready,true);
  assert.equal(revisited.finishedAt,finishedAt);
  assert.deepEqual(revisited.summary,expected);
});

test('a pending local solve clips a legacy cache and asks for its exact historical boundary day', async (t) => {
  const {state,cacheKey,journalKey,queueKey,createClock,snapshot,span,day,start,slice} = await fixture(t);
  const previous = snapshot(100);
  previous.detail = [];
  state.set(cacheKey,JSON.stringify(previous));
  const finish = (start+20)*1000+500;
  const remoteFinish = (start+8)*1000+501;
  const response = Promise.withResolvers();
  const get = t.mock.method(globalThis,'fetch',() => response.promise);
  const clock = createClock(finish);
  assert.equal(clock.ready,false);
  assert.equal(clock.summary.engagedSeconds,0);
  const search = new URL(get.mock.calls[0].arguments[0],'https://local.test').searchParams;
  assert.ok(search.getAll('day').includes(String(day)));
  state.set(journalKey,JSON.stringify(span(95)));
  state.set(queueKey,JSON.stringify({slices:[slice(95,1000)]}));
  window.dispatchEvent(new Event('bio:problem-queue'));
  assert.equal(clock.ready,true);
  assert.deepEqual(clock.summary,{engagedSeconds:20,sessions:1,interruptions:0,interruptionSeconds:0});
  response.resolve(Response.json({...snapshot(9), finishedAt:remoteFinish}));
  await settled();
  assert.equal(clock.summary.engagedSeconds,9);
  const cache = JSON.parse(state.get(cacheKey));
  assert.equal(cache.finishedAt,remoteFinish);
  assert.equal(cache.days[0].engagedSeconds,9);
});

test('an earlier local solve truncates the remote boundary detail and omits following sessions', async (t) => {
  const {state,cacheKey,createProblemTime,snapshot,start,day,owner,problem,periodic} = await fixture(t);
  const finish = (start+20)*1000+500;
  const response = snapshot(100);
  response.finishedAt = (start+86_405)*1000;
  const tomorrow = start+86_400;
  response.days.push({day:day+1,first:tomorrow,last:tomorrow+5,engagedSeconds:5,sessions:1,interruptions:0,interruptionSeconds:0});
  state.set(cacheKey,JSON.stringify(response));
  const remoteFinish = response.finishedAt;
  const get = t.mock.method(globalThis,'fetch',async () => Response.json(response));
  const clock = createProblemTime();
  const endWatch = clock.watch(owner,problem,finish);
  const expected = {engagedSeconds:20,sessions:1,interruptions:0,interruptionSeconds:0};
  assert.deepEqual(clock.summary,expected);
  await settled();
  assert.deepEqual(clock.summary,expected);
  assert.equal(clock.finishedAt,finish);
  assert.equal(JSON.parse(state.get(cacheKey)).finishedAt,remoteFinish);
  const later = Date.now()+15_000;
  t.mock.method(Date,'now',() => later);
  periodic[0]();
  await new Promise(done => setTimeout(done,20));
  assert.equal(get.mock.callCount(),2);
  endWatch();
  // Discarding the rejected local receipt restores the server's actual cutoff.
  const restored = clock.watch(owner,problem);
  assert.equal(clock.finishedAt,remoteFinish);
  assert.equal(clock.summary.engagedSeconds,105);
  restored();
  t.after(clock.watch(owner,'another-problem'));
  assert.equal(clock.finishedAt,undefined);
});
