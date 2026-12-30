import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, PaperSession;
before(async () => {
  vite = await createServer({ mode: 'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
  ({ PaperSession } = await vite.ssrLoadModule('/src/lib/papers/session.svelte.ts'));
});
after(() => vite?.close());

const settle = () => new Promise((resolve) => setImmediate(resolve));

async function setup(t, duration = 6000) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10_000 });
  const saved = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    setItem:(k,v) => saved.set(k,v), getItem:(k) => saved.get(k) ?? null, removeItem:(k) => saved.delete(k)
  } });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else delete globalThis.localStorage;
  });
  const paper = { id:'paper', year:2018, startedAt:10_000, deadline:10_000+duration, answers:{ q1:'original' }, marks:{}, finishedAt:null };
  const calls = [];
  const network = { delaySave:false, delayPause:false, offline:false };
  const wire = () => Response.json({ sitting:paper, now:Date.now() });
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (network.offline) throw new TypeError('offline');
    if (!options.body) return wire();
    const data = JSON.parse(options.body);
    const call = { ...data, at:Date.now(), keepalive:options.keepalive };
    calls.push(call);
    if (network.delaySave && data.action === 'save') {
      const stale = wire();
      return new Promise((resolve) => { call.release = () => resolve(stale); });
    }
    if (!paper.finishedAt && paper.pausedAt == null && Date.now() >= paper.deadline) paper.finishedAt = paper.deadline;
    if (!paper.finishedAt && paper.pausedAt == null) Object.assign(paper.answers, data.answers);
    if (!paper.finishedAt && data.action === 'pause' && paper.pausedAt == null) {
      paper.pausedAt = Date.now();
      paper.clockVersion = (paper.clockVersion ?? 0) + 1;
      if (network.delayPause) return new Promise((resolve) => { call.release = () => resolve(wire()); });
    }
    if (!paper.finishedAt && data.action === 'resume' && paper.pausedAt != null) {
      paper.deadline += Date.now() - paper.pausedAt;
      paper.pausedAt = null;
      paper.clockVersion++;
    }
    if (data.action === 'finish') paper.finishedAt ??= Date.now();
    if (data.action === 'mark') Object.assign(paper.marks, data.marks);
    return wire();
  });
  const session = new PaperSession(2018, 'user', () => {});
  await session.open(null);
  assert.equal(session.ready, true, session.message);
  return { session, calls, network, paper };
}

test('continuous typing flushes while typing and ahead of expiry', async (t) => {
  const { session, calls, paper } = await setup(t,4300);
  for (let i = 0; i < 21; i++) {
    session.answer('q1','v'+i);
    for (let half = 0; half < 2; half++) {
      t.mock.timers.tick(100);
      session.tick();
      await settle();
    }
  }
  assert.ok(calls.some((c) => c.action === 'save' && c.at <= 11500), 'first save exceeded 1.5s');
  assert.equal(paper.answers.q1,'v20');
  assert.ok(calls.some((c) => c.action === 'save' && c.at > paper.deadline-1500 && c.at < paper.deadline));
  t.mock.timers.tick(110);
  session.tick();
  await settle();
  assert.equal(session.sitting.finishedAt,paper.deadline);
  assert.deepEqual(session.recovery,{});
});

test('unacknowledged local edits survive a frozen server response, refresh, and marking', async (t) => {
  const { session, network, paper } = await setup(t,2000);
  network.offline = true;
  session.answer('q1','paragraph typed before expiry');
  t.mock.timers.tick(2001);
  session.tick();
  await settle();
  assert.equal(session.sitting.answers.q1,'original');
  assert.equal(session.recovery.q1,'paragraph typed before expiry');

  network.offline = false;
  paper.finishedAt = paper.deadline;
  const reopened = new PaperSession(2018, 'user', () => {});
  await reopened.open(null);
  assert.equal(reopened.sitting.answers.q1,'original');
  assert.equal(reopened.recovery.q1,'paragraph typed before expiry');
  reopened.mark('q1',4);
  await reopened.flush();
  assert.equal(paper.answers.q1,'original');
  const again = new PaperSession(2018, 'user', () => {});
  await again.open(null);
  assert.equal(again.recovery.q1,'paragraph typed before expiry');
  assert.equal(again.sitting.marks.q1,4);
});

test('hand-in captures the last edit immediately while a prior save is in flight', async (t) => {
  const { session, network, calls, paper } = await setup(t);
  network.delaySave = true;
  session.answer('q1','earlier draft');
  t.mock.timers.tick(410);
  await settle();
  assert.equal(calls[0].action,'save');
  session.answer('q1','my final answer');
  await session.handIn();
  assert.equal(calls[1].action,'finish');
  assert.equal(paper.answers.q1,'my final answer');
  calls[0].release();
  await settle();
  assert.equal(session.sitting.answers.q1,'my final answer');
  assert.deepEqual(session.recovery,{});
});

test('a server-side hand-in during autosave separates only the rejected local answer', async (t) => {
  const { session, paper } = await setup(t);
  session.answer('q1','same value on both devices');
  session.answer('q1b','last local paragraph');
  paper.answers.q1 = 'same value on both devices';
  paper.answers.q1b = 'submitted paragraph';
  paper.finishedAt = Date.now();
  await session.flush();
  assert.deepEqual(session.sitting.answers, paper.answers);
  assert.deepEqual(session.recovery, { q1b:'last local paragraph' });
  const again = new PaperSession(2018, 'user', () => {});
  await again.open(null);
  assert.deepEqual(again.recovery, { q1b:'last local paragraph' });
});

test('quick full-screen re-entry waits for the pause and rejects a stale autosave', async (t) => {
  const { session, calls, network, paper } = await setup(t, 2000);
  network.delaySave = network.delayPause = true;
  session.answer('q1','old edit');
  t.mock.timers.tick(410);
  await settle();
  session.answer('q1','before switching apps');
  const off = session.setAllowed(false);
  await settle();
  const remaining = paper.deadline - paper.pausedAt;
  assert.equal(session.blocked, true);
  assert.equal(calls[1].keepalive, true);
  assert.equal(paper.answers.q1, 'before switching apps');
  t.mock.timers.tick(30_000);
  session.tick();
  session.answer('q1','blocked edit');
  await session.handIn();
  await session.setAllowed(true);
  assert.equal(session.blocked, true);
  assert.deepEqual(calls.map(c => c.action), ['save','pause']);
  calls[1].release();
  await off;
  assert.equal(session.blocked, false);
  assert.equal(session.sitting.deadline - Date.now(), remaining);
  assert.equal(session.sitting.finishedAt, null);
  calls[0].release();
  await settle();
  assert.equal(session.sitting.answers.q1, 'before switching apps');
  assert.equal(session.sitting.deadline - session.now, remaining);
  await session.handIn();
  assert.deepEqual(calls.map(c => c.action), ['save','pause','resume','finish']);
  assert.equal(calls[3].clockVersion, 2);
});

test('navigating away and blocked reloads preserve the clock and unfinished draft', async (t) => {
  const { session, calls, paper } = await setup(t, 3000);
  session.answer('q1', 'draft at pagehide');
  session.leave();
  session.dispose();
  await settle();
  t.mock.timers.tick(5000);
  const reopened = new PaperSession(2018, 'user', () => {});
  await reopened.setAllowed(false);
  await reopened.open('paper');
  await reopened.start();
  reopened.tick();
  assert.equal(reopened.blocked, true);
  assert.equal(reopened.sitting.finishedAt, null);
  assert.deepEqual(calls.map(c => c.action), ['pause']);
  assert.equal(paper.answers.q1, 'draft at pagehide');
  await reopened.setAllowed(true);
  assert.equal(reopened.blocked, false);
  assert.equal(reopened.sitting.deadline - Date.now(), 3000);
  assert.equal(reopened.sitting.answers.q1, 'draft at pagehide');
  assert.deepEqual(calls.map(c => c.action), ['pause','resume']);
});

test('failed resume keeps questions and hand-in blocked until confirmed by the server', async (t) => {
  const { session, calls, paper, network } = await setup(t, 3200);
  await session.setAllowed(false);
  network.offline = true;
  await session.setAllowed(true);
  assert.ok(session.clockError);
  session.answer('q1','must not save');
  await session.handIn();
  t.mock.timers.tick(8000);
  network.offline = false;
  await session.retryClock();
  assert.equal(session.blocked, false);
  assert.equal(paper.answers.q1,'original');
  assert.equal(paper.deadline - Date.now(),3200);
  assert.deepEqual(calls.map(c => c.action), ['pause','resume']);
});

test('an oversized draft cannot prevent a pause and stays available for editing', async (t) => {
  const { session, calls, paper } = await setup(t);
  const long = 'x'.repeat(32_001);
  session.answer('q1', long);
  session.answer('q1b', 'another edit');
  await session.setAllowed(false);
  assert.ok(paper.pausedAt);
  assert.deepEqual(calls[0].answers, { q1b:'another edit' });
  await session.setAllowed(true);
  assert.equal(session.sitting.answers.q1, long);
  session.answer('q1', 'shorter');
  await session.handIn();
  assert.equal(paper.answers.q1, 'shorter');
});

test('a failed pause is retried while the screen is still blocked', async (t) => {
  const { session, network, paper } = await setup(t,60_000);
  network.offline = true;
  await session.setAllowed(false);
  assert.ok(session.clockError);
  assert.equal(paper.pausedAt, undefined);
  network.offline = false;
  t.mock.timers.tick(5001);
  await settle();
  assert.equal(session.clockError,'');
  assert.equal(session.blocked, true);
  assert.ok(paper.pausedAt);
});

test('a stale draft after a resume on another device is kept separately from newer answers', async (t) => {
  const { session, paper } = await setup(t);
  session.answer('q1', 'unfinished local answer');
  paper.answers.q1 = 'newer confirmed answer';
  paper.clockVersion = 2;
  await session.refresh();
  assert.equal(session.sitting.answers.q1, 'newer confirmed answer');
  assert.equal(session.recovery.q1, 'unfinished local answer');
  await session.flush();
  assert.equal(paper.answers.q1, 'newer confirmed answer');
  const reopened = new PaperSession(2018, 'user', () => {});
  await reopened.open('paper');
  assert.equal(reopened.sitting.answers.q1, 'newer confirmed answer');
  assert.equal(reopened.recovery.q1, 'unfinished local answer');
});

test('apparent expiry on a fast device checks server time without handing in early', async (t) => {
  const { session, paper, calls } = await setup(t);
  session.now = paper.deadline;
  await session.handIn();
  assert.equal(calls[0].action, 'save');
  assert.equal(session.sitting.finishedAt, null);
  assert.equal(session.now, Date.now());
  t.mock.timers.tick(6001);
  session.tick();
  await settle();
  assert.equal(session.sitting.finishedAt, paper.deadline);
});
