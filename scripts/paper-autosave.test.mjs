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
  const network = { delaySave:false, offline:false };
  const wire = () => Response.json({ sitting:paper, now:Date.now() });
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (network.offline) throw new TypeError('offline');
    if (!options.body) return wire();
    const data = JSON.parse(options.body);
    const call = { ...data, at:Date.now() };
    calls.push(call);
    if (network.delaySave && data.action === 'save') {
      const stale = wire();
      return new Promise((resolve) => { call.release = () => resolve(stale); });
    }
    if (!paper.finishedAt && Date.now() >= paper.deadline) paper.finishedAt = paper.deadline;
    if (!paper.finishedAt) Object.assign(paper.answers, data.answers);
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
