import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('an in-flight draft save cannot block foreground activity or discard valid records in a rejected batch', async (t) => {
  const app = await startAskFixture(t);
  const { page, context, visit } = await app.session('activity-recovery');
  await context.route('**/api/settings', (route) => route.fulfill({ json: { runtime: 'browser', daytonaAvailable: false } }));
  const requestBodies = [];
  await context.route('**/api/activity', async (route) => {
    const batch = route.request().postDataJSON();
    requestBodies.push(batch);
    await route.fulfill({ status: batch.events.some(({ kind }) => kind === 'invalid') ? 400 : 200, json: { ok: true } });
  });
  await visit('/');

  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await context.route('**/__hold_draft', async (route) => {
    await held;
    await route.fulfill({ status: 204 });
  });
  t.after(release);
  const draftStarted = page.waitForRequest('**/__hold_draft');
  await page.evaluate(() => { void fetch('/__hold_draft', { method: 'PUT', body: ' '.repeat(60 * 1024 - 1), keepalive: true }); });
  await draftStarted;
  assert.equal(await page.evaluate(async () => {
    return fetch('/__hold_draft', { method: 'PUT', body: ' '.repeat(5_000), keepalive: true, signal: AbortSignal.timeout(2_000) })
      .then(() => 'sent', (error) => error.name);
  }), 'TypeError', 'the in-flight draft fills the shared keepalive budget');

  const [runId, editId] = await page.evaluate(async () => {
    const { createActivityOutbox } = await import('/src/lib/activity/outbox.ts');
    const outbox = createActivityOutbox('activity-recovery');
    localStorage.setItem('bio:activity:v1:activity-recovery:0:corrupt', '{');
    const at = Date.now();
    const base = { at, localDate: new Date(at).toISOString().slice(0, 10), offsetMinutes: 0, resource: 'next-ticket' };
    const run = { ...base, kind: 'run', id: crypto.randomUUID(), outcome: 'wrong-answer', runOutput: 'r'.repeat(5_000) };
    const edit = { ...base, kind: 'edit', id: crypto.randomUUID(), operations: 1 };
    outbox.save({ slices: [], events: [run, { ...base, kind: 'invalid', id: crypto.randomUUID() }, edit] });
    await outbox.drain();
    return [run.id, edit.id];
  });
  release();
  assert.ok(requestBodies.some(({ events }) => events.length === 3 && events[0].id === runId), 'the activity batch reaches the server while the draft is still in flight');
  assert.ok(requestBodies.some(({ events }) => events.length === 1 && events[0].id === runId), 'a rejected batch retains the valid Run');
  assert.ok(requestBodies.some(({ events }) => events.length === 1 && events[0].id === editId), 'a rejected batch retains the valid edit');
});

test('signed activity batches retry across refresh with practice checkpoints and without copying Ask messages', async (t) => {
  const app = await startAskFixture(t);
  const {page,context,visit,reload} = await app.session('telemetry-fixture');
  page.setDefaultTimeout(45_000);
  const batches = [];
  await context.route('**/api/activity',async (route) => {
    assert.equal(route.request().headers()['x-bio-progress-account'],'telemetry-fixture');
    batches.push(route.request().postDataJSON());
    await route.fulfill({status:batches.length===1?503:200,json:{ok:batches.length>1}});
  });
  await page.clock.install();
  await visit('/practice/next-ticket');
  const editor = page.getByRole('textbox',{name:'Python editor'});
  await editor.focus();
  await page.keyboard.insertText('private_example = input()');
  await page.clock.runFor(22_000);
  await page.waitForFunction(() => Object.keys(localStorage).some((k)=>k.startsWith('bio:activity:v1:')));
  await reload();
  await page.waitForFunction(() => Object.keys(localStorage).every((k)=>!k.startsWith('bio:activity:v1:')));
  assert.ok(batches.length>=2);
  assert.deepEqual(batches[0],batches[1], 'offline records replay with the same identifiers');
  const edits = batches[0].events.filter((e)=>e.kind==='edit');
  assert.equal(edits.length,1);
  assert.equal(edits[0].operations,1);
  assert.equal(edits[0].inserted,'private_example = input()'.length);
  assert.equal(edits[0].deleted,0);
  assert.deepEqual(edits[0].snapshot, { text: 'private_example = input()' });
  assert.ok(batches[0].slices.some((s)=>s.mode==='editing'));
  await page.getByRole('button',{name:'Ask',exact:true}).click();
  const question = page.getByRole('textbox',{name:'Ask a question'});
  await question.fill('private_chat_example'); await question.press('Enter');
  await page.getByRole('log').getByText(/Reply to: private_chat_example/).waitFor();
  const next = page.waitForResponse((r) => r.url().endsWith('/api/activity') && r.request().postDataJSON().events.some((e)=>e.kind==='askTurn'));
  await page.clock.runFor(22_000); await next;
  assert.ok(batches.flatMap((b)=>b.events).some((e)=>e.kind==='askOpen'));
  await page.getByRole('button',{name:'Close Ask'}).click();
  await editor.focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('print(private_syntax_example');
  const completed = page.waitForResponse((r) => r.url().endsWith('/api/activity') && r.request().postDataJSON().events.some((e)=>e.kind==='run'));
  await page.getByRole('button',{name:'Run',exact:true}).click();
  await page.getByText(/SyntaxError:/).first().waitFor({ timeout:30_000 });
  await completed;
  const run=batches.flatMap((b)=>b.events).find((e)=>e.kind==='run');
  assert.equal(run.outcome,'syntax-error');
  assert.equal(run.snapshot.text,'print(private_syntax_example');
  assert.ok(run.cases>0 && run.cases===run.failedCases);
  await visit('/text/foundation-run-trace');
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  const sentAnswer = page.waitForResponse((r) => r.url().endsWith('/api/activity') && r.request().postDataJSON().events.some((e) => e.kind === 'answerEdit'));
  await answer.fill('private_written_example');
  await answer.fill('private_written_note');
  await page.clock.runFor(22_000);
  await sentAnswer;
  const answerBatch = batches.find((b) => b.events.some((e) => e.kind === 'answerEdit'));
  const changed = answerBatch.events.find((e) => e.kind === 'answerEdit');
  assert.equal(changed.resource, 'written:foundation-run-trace');
  assert.equal(changed.operations, 2);
  assert.equal(changed.inserted, 'private_written_example'.length + 3);
  assert.equal(changed.deleted, 6);
  assert.deepEqual(changed.snapshot, { text: 'private_written_note' });
  assert.ok(answerBatch.slices.some((s) => s.resource === changed.resource && s.mode === 'editing'));
  assert.ok(answerBatch.slices.some((s) => s.resource === changed.resource && s.mode === 'thinking'));
  const serialized=JSON.stringify(batches);
  assert.doesNotMatch(serialized,/private_chat_example|https?:\/\/|clipboard|keydown/i);
});
