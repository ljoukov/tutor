import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('returning to a problem immediately restores recently acknowledged time before a fresh read', async (t) => {
  const vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true, ws:false}});
  t.after(() => vite.close());
  const { createProblemTime } = await vite.ssrLoadModule('/src/lib/activity/problem-clock.svelte.ts');
  const { localProblemPrefix } = await vite.ssrLoadModule('/src/lib/activity/problem-local.ts');
  const { summariseProblemDay } = await vite.ssrLoadModule('/src/lib/activity/problem-time.ts');
  const state = new Map();
  const owner = 'test-student';
  const problem = 'next-ticket';
  const start = Math.floor(Date.now() / 86_400_000) * 86_400;
  const day = start / 86_400;
  const span = (end) => ({ day, present:[[start, start + end]], engaged:[[start, start + end]] });
  const snapshot = (end) => ({days:[summariseProblemDay(span(end))], detail:[span(end)]});
  // The first GET saw two seconds. A later POST saved twenty before we left the page.
  state.set('bio:problem:server:' + owner + ':' + problem, JSON.stringify(snapshot(2)));
  state.set(localProblemPrefix(owner, problem) + day + ':tab', JSON.stringify(span(20)));
  const globals = {
    window: Object.assign(new EventTarget(), {setInterval}), document: new EventTarget(),
    navigator: {onLine:true}, localStorage: {
      get length() { return state.size; },
      getItem: (key) => state.get(key) ?? null, setItem: (key, value) => state.set(key, value),
      key: (i) => Array.from(state.keys())[i] ?? null
    }
  };
  for (const [name,value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(() => { if (original) Object.defineProperty(globalThis,name,original); else delete globalThis[name]; });
  }
  const response = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', () => response.promise);
  const clock = createProblemTime();
  const stop = clock.watch(owner, problem);
  try {
    assert.equal(clock.ready,true);
    assert.equal(clock.summary.engagedSeconds,20);
    // Reconciliation still accepts ownership corrections when two devices overlapped.
    response.resolve(Response.json(snapshot(18)));
    await new Promise((done) => setImmediate(done));
    assert.equal(clock.summary.engagedSeconds,18);
  } finally { stop(); }
});
