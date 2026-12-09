import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { appendReasoning } from '../src/lib/tutor/reasoning.ts';
import { startAskFixture } from './ask-browser-fixture.mjs';

function ask(page) {
  const panel = page.getByRole('dialog', { name: 'Ask', exact: true });
  const field = panel.getByRole('textbox', { name: 'Ask a question' });
  const log = panel.getByRole('log');
  async function open() {
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await field.waitFor();
  }
  async function close() {
    await panel.getByRole('button', { name: 'Close Ask' }).click();
    await panel.waitFor({state: 'hidden'});
  }
  async function send(text) {
    await field.fill(text);
    await field.press('Enter');
  }
  function reply(text) {
    return log.getByText('Reply to: ' + text);
  }
  return { panel, field, log, open, close, send, reply };
}

test('saved Ask conversations', async (t) => {
  const app = await startAskFixture(t);

  await t.test('the desktop Ask divider is draggable and keyboard accessible, and code renders during streaming', async () => {
    const { page, visit, context } = await app.session('ask-code', { width: 1440, height: 900 });
    const chat = ask(page);
    const question = 'Can you show Python dictionary syntax?';
    const python = 'fruit = {"pear": 2}\nprint(fruit["pear"])';
    const introduction = 'A dictionary stores values by key.';
    const partial = introduction + '\n\n```python\n' + python;
    const ending = '\n```\n\nOutput\n\n```text\n2\n```';
    const finish = app.hold(question);
    const publish = app.scriptAnswer(question, { reply: partial + ending });
    try {
      await visit('/practice/bank-visitor-badges');
      await chat.open();
      const divider = page.getByRole('separator', { name: 'Ask width' });
      const width = async () => (await chat.panel.boundingBox()).width;
      const checkGutters = async () => {
        const problemDivider = page.getByRole('separator', { name: 'Problem width' });
        const problemId = await problemDivider.getAttribute('aria-controls');
        const problem = await page.locator(`[id="${problemId}"]`).boundingBox();
        const editor = await page.getByRole('region', { name: 'Python workspace' }).boundingBox();
        const ask = await chat.panel.boundingBox();
        const problemGutter = editor.x - (problem.x + problem.width);
        const askGutter = ask.x - (editor.x + editor.width);
        assert.ok(problemGutter > 0 && Math.abs(problemGutter - askGutter) < .1);
        assert.equal(ask.y, editor.y);
        assert.equal(ask.height, editor.height);
      };
      await checkGutters();
      assert.equal(await chat.panel.getByRole('button', { name: 'Expand Ask' }).count(), 0);
      const initial = await width();
      const handle = await divider.boundingBox();
      const { x, y } = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 96, y, { steps: 8 });
      await page.mouse.up();
      assert.equal(await width(), initial + 96);
      await divider.press('ArrowLeft');
      assert.equal(await width(), initial + 112);
      await checkGutters();

      await chat.send(question);
      await publish({ type: 'answer', delta: partial });
      await chat.log.getByText(introduction, { exact: true }).waitFor();
      const code = chat.log.getByRole('region', { name: 'Python code' });
      await code.locator('.py-string').first().waitFor();
      assert.equal(await code.locator('code').textContent(), python);
      assert.equal(await chat.log.locator('.stream-word').first().evaluate((element) => getComputedStyle(element).animationDuration), '0.18s');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await chat.log.locator('.stream-word').first().evaluate((element) => getComputedStyle(element).animationName), 'none');
      await publish({ type: 'answer', delta: ending });
      const output = chat.log.getByRole('region', { name: 'Text example' });
      await output.waitFor();
      assert.equal(await output.locator('code').textContent(), '2');
      finish();
      await chat.log.locator('.stream-word').first().waitFor({ state: 'detached' });
      assert.equal(await code.locator('code').textContent(), python);
      await page.setViewportSize({ width: 390, height: 844 });
      await divider.waitFor({ state: 'hidden' });
      await chat.panel.waitFor();
    } finally {
      finish();
      await context.close();
    }
  });

  await t.test('general Ask expands to an inset modal and restores the same conversation', async () => {
    const { page, visit, context } = await app.session('ask-expanded', { width: 1440, height: 900 });
    const chat = ask(page);
    const expand = chat.panel.getByRole('button', { name: 'Expand Ask', exact: true });
    const restore = chat.panel.getByRole('button', { name: 'Restore Ask size', exact: true });
    const modal = () => chat.panel.evaluate((dialog) => dialog.matches(':modal'));
    try {
      await visit('/');
      await chat.open();
      const text = 'Which exercise is next?';
      await chat.send(text);
      await chat.reply(text).waitFor();
      await chat.field.fill('My unsent follow-up');

      assert.equal(await modal(), false);
      const sidebar = await chat.panel.boundingBox();
      await expand.focus();
      await expand.press('Tab');
      assert.equal(await chat.panel.getByRole('button', { name: 'Close Ask' }).evaluate((button) => button === document.activeElement), true);
      await expand.press('Enter');
      await restore.waitFor();
      const large = await chat.panel.boundingBox();
      assert.ok(large.width > 1000 && large.height > 750);
      assert.ok(large.x > 0 && large.y > 0 && large.x + large.width < 1440 && large.y + large.height < 900);
      assert.equal(await modal(), true);
      assert.equal(await restore.evaluate((button) => button === document.activeElement), true);
      assert.equal(await chat.field.inputValue(), 'My unsent follow-up');
      await chat.reply(text).waitFor();

      await restore.click();
      await expand.waitFor();
      assert.equal(await modal(), false);
      assert.deepEqual(await chat.panel.boundingBox(), sidebar);
      assert.equal(await expand.evaluate((button) => button === document.activeElement), true);

      await page.setViewportSize({ width: 390, height: 844 });
      const sheet = await chat.panel.boundingBox();
      await expand.click();
      await restore.waitFor();
      const mobile = await chat.panel.boundingBox();
      assert.ok(mobile.height > sheet.height && mobile.x > 0 && mobile.y > 0 && mobile.x + mobile.width < 390);
      assert.equal(await modal(), true);
      await restore.press('Escape');
      await expand.waitFor();
      assert.deepEqual(await chat.panel.boundingBox(), sheet);
      assert.equal(await chat.field.inputValue(), 'My unsent follow-up');
      await expand.press('Escape');
      await chat.panel.waitFor({ state: 'hidden' });
    } finally {
      await context.close();
    }
  });

  await t.test('refresh restores the open thread and draft; new, history and close have distinct behavior', async () => {
    const { page, visit, reload } = await app.session('alex');
    const chat = ask(page);
    await visit('/');
    await chat.open();
    const first = 'Which exercise is next?';
    await chat.send(first);
    await chat.reply(first).waitFor();
    const firstId = app.posts.at(-1).threadId;
    await chat.field.fill('My unsent follow-up');
    await reload();
    await chat.reply(first).waitFor();
    assert.equal(await chat.field.inputValue(), 'My unsent follow-up');
    await chat.close();
    await reload();
    await chat.panel.waitFor({state:'hidden'});
    await chat.open();
    assert.equal(await chat.field.inputValue(), 'My unsent follow-up');

    await chat.panel.getByRole('button', {name:'New conversation'}).click();
    await chat.reply(first).waitFor({state:'hidden'});
    assert.equal(await chat.field.inputValue(), '');
    const second = 'How do points work?';
    await chat.send(second);
    await chat.reply(second).waitFor();
    assert.notEqual(app.posts.at(-1).threadId, firstId);
    await chat.panel.getByRole('button', {name:'History'}).click();
    await chat.panel.getByRole('button', {name: new RegExp('Which exercise is next')}).click();
    await chat.reply(first).waitFor();
    assert.equal(await chat.field.inputValue(), 'My unsent follow-up');
    assert.equal(await chat.reply(second).count(), 0);
    await chat.close();

    await page.getByRole('navigation', {name:'Main navigation'}).getByRole('link', {name:'Progress'}).click();
    await page.waitForURL('**/progress');
    await page.getByRole('heading', {name:'Progress', exact:true}).waitFor();
    await chat.open();
    await chat.reply(first).waitFor();
    await chat.send('What does this number mean?');
    await chat.reply('What does this number mean?').waitFor();
    assert.equal(app.posts.at(-1).scope, 'general');
    assert.equal(app.posts.at(-1).page, 'progress');
    assert.equal(app.posts.at(-1).threadId, firstId);
    await chat.close();
    await visit('/curriculum?topic=shortest-routes');
    await chat.open();
    await chat.reply(first).waitFor();
    await chat.send('And for this topic?');
    await chat.reply('And for this topic?').waitFor();
    assert.equal(app.posts.at(-1).topic, 'shortest-routes');
    assert.equal(app.posts.at(-1).threadId, firstId);
  });

  await t.test('reply survives a new device, while a draft and open state stay scoped to the signed-in browser account', async () => {
    const desktop = await app.session('riley');
    const desktopChat = ask(desktop.page);
    await desktop.visit('/');
    await desktopChat.open();
    await desktopChat.send('Which exercise is next?');
    await desktopChat.reply('Which exercise is next?').waitFor();
    await desktopChat.field.fill('Unsent on desktop');
    await desktop.context.close();
    const { page, visit, reload, switchAccount } = await app.session('riley', {width: 390, height: 844});
    const chat = ask(page);
    await visit('/');
    await chat.open();
    await chat.reply('Which exercise is next?').waitFor();
    assert.equal(await chat.field.inputValue(), '');
    await chat.field.fill('Private mobile draft');
    const bounds = await chat.panel.boundingBox();
    assert.ok(bounds.width <= 390 && bounds.y >= 0 && bounds.y + bounds.height <= 845);
    for (const name of ['History', 'New conversation', 'Close Ask']) {
      const button = await chat.panel.getByRole('button', {name}).boundingBox();
      assert.ok(button.height >= 44, name + ' meets the touch target height');
    }
    await switchAccount('sam');
    await reload();
    await chat.panel.waitFor({state:'hidden'});
    await chat.open();
    assert.equal(await chat.field.inputValue(), '');
    assert.equal(await chat.reply('Which exercise is next?').count(), 0);
    await chat.send('Sam question');
    await chat.reply('Sam question').waitFor();
    await switchAccount('riley');
    await reload();
    await chat.reply('Which exercise is next?').waitFor();
    assert.equal(await chat.field.inputValue(), 'Private mobile draft');
    assert.equal(await chat.reply('Sam question').count(), 0);
  });

  await t.test('sending clears immediately and a retry uses one turn, even with a new draft', async () => {
    const { page, visit, reload } = await app.session('dan');
    const chat = ask(page);
    await visit('/practice/longest-run');
    await chat.open();
    const text = 'Why this answer?';
    const release = app.hold(text);
    app.failOnce(text);
    try {
      await chat.send(text);
      assert.equal(await chat.field.inputValue(), '');
      await chat.field.fill('Next question');
      await chat.field.press('Enter');
      assert.equal(await chat.field.inputValue(), 'Next question');
    } finally { release(); }
    await chat.panel.getByRole('button', {name:'Retry'}).click();
    await chat.reply(text).waitFor();
    const sent = app.posts.filter((item) => item.text === text);
    assert.equal(sent.length, 2);
    assert.equal(sent[0].scope, 'exercise/longest-run');
    assert.equal(sent[0].turnId, sent[1].turnId);
    assert.equal(sent[0].threadId, sent[1].threadId);
    assert.equal(await chat.field.inputValue(), 'Next question');
    await reload();
    await chat.reply(text).waitFor();
    assert.equal(await chat.reply(text).count(), 1);
    await chat.close();
    await visit('/practice/look-and-say');
    await chat.open();
    assert.equal(await chat.field.inputValue(), '');
    assert.equal(await chat.reply(text).count(), 0);
  });

  await t.test('a failed example attaches and displays the saved runner error and executed code', async () => {
    const { page, visit, reload } = await app.session('kim');
    const chat = ask(page);
    await visit('/practice/bank-bookends');
    const editor = page.getByRole('textbox', {name: 'Python editor'});
    const original = 'nums = input().split()\nprint(nums(0), nums(-1))';
    await editor.fill(original);
    await page.getByRole('button', {name:'Run',exact:true}).click();
    const result = page.getByRole('button', {name:'Ask about this result'});
    await result.waitFor({timeout: 60_000});
    const edited = 'print("revised version")';
    await editor.fill(edited);
    const currentCode = (await editor.locator('.cm-line').allTextContents()).join('\n');
    assert.equal(currentCode.trimEnd(), edited);
    await result.click();
    await chat.log.getByText(/Reply to: Help me debug/).waitFor();
    const attachment = app.posts.at(-1);
    assert.equal(attachment.code, original);
    assert.match(attachment.runOutput, /TypeError: 'list' object is not callable/);
    assert.match(attachment.caseLabel, /Example 1 · Runtime error/);
    const attached = chat.log.locator('details').filter({ hasText: 'Run result attached' });
    const expand = async () => {
      await attached.getByText('Run result attached · Example 1 · Runtime error', { exact: true }).click();
      const output = attached.locator('pre');
      await output.waitFor();
      assert.equal(await output.textContent(), attachment.runOutput);
    };
    await expand();
    await chat.send('Can you check my revision?');
    await chat.reply('Can you check my revision?').waitFor();
    assert.equal(app.posts.at(-1).code, currentCode);
    assert.equal(app.posts.at(-1).caseLabel, undefined);
    assert.equal(await attached.count(), 1);
    await reload();
    await chat.reply('Can you check my revision?').waitFor();
    await expand();
  });

  await t.test('refresh during generation follows the saved turn without submitting the question again', async () => {
    const { page, visit, reload } = await app.session('casey');
    const chat = ask(page);
    await visit('/');
    await chat.open();
    const text = 'A question before refreshing';
    const release = app.hold(text);
    try {
      const submitted = page.waitForRequest((req) => req.url().endsWith('/api/tutor') && req.method() === 'POST');
      await chat.send(text);
      await submitted;
      await reload();
      await chat.log.getByText(text).waitFor();
      await chat.log.getByText('Thinking…').waitFor();
    } finally { release(); }
    await chat.reply(text).waitFor();
    assert.equal(app.posts.filter((post) => post.text === text).length, 1);
  });

  await t.test('Ask distinguishes connection, model wait, summary, answer stream and completion', async () => {
    const { page, context, visit } = await app.session('ask-phases', { width: 390, height: 844 });
    const chat = ask(page);
    const text = 'How should I approach the first case?';
    const summary = '**Checking the first case**';
    const partial = 'Start by tracing the input.';
    const ending = 'Compare the two outputs.';
    const reply = partial + '\n\n' + ending;
    const admit = app.holdAdmission(text);
    const finish = app.hold(text);
    const publish = app.scriptAnswer(text, { initial: [], reasoning: [summary], reply });
    try {
      await visit('/');
      await chat.open();
      const follow = page.waitForRequest((request) => request.url().includes('/api/tutor/stream?'));
      await chat.send(text);
      const connecting = chat.log.getByText('Connecting…', { exact: true });
      const thinking = chat.log.getByText('Thinking…', { exact: true });
      await connecting.waitFor();
      assert.equal(await thinking.count(), 0);

      admit();
      await follow;
      assert.equal(await connecting.isVisible(), true);
      assert.equal(await thinking.count(), 0);
      await publish({ type: 'thinking' });
      await thinking.waitFor();
      assert.equal(await connecting.count(), 0);

      const summaryText = chat.log.getByText('Checking the first case', { exact: true });
      await publish({ type: 'reasoning', block: 0, delta: summary });
      await summaryText.waitFor();
      assert.equal(await thinking.count(), 0);
      assert.equal(await chat.log.getByText('Reasoning', { exact: true }).isVisible(), false);

      await publish({ type: 'answer', delta: partial });
      await chat.log.getByText(partial, { exact: true }).waitFor();
      assert.equal(await chat.log.getByText(ending, { exact: true }).count(), 0);
      assert.equal(await summaryText.isVisible(), true);

      finish();
      await chat.log.getByText(ending, { exact: true }).waitFor();
      const disclosure = chat.log.locator('details').filter({ hasText: 'Reasoning' });
      const disclosureButton = disclosure.locator('summary');
      await disclosureButton.waitFor();
      assert.equal(await disclosure.getAttribute('open'), null);
      assert.equal(await summaryText.isVisible(), false);
      await disclosureButton.click();
      await summaryText.waitFor();
      assert.equal(await chat.log.getByText(partial, { exact: true }).isVisible(), true);
    } finally {
      admit();
      finish();
      await context.close();
    }
  });

  await t.test('a stopped reply keeps streamed text visible and Retry reuses the original turn', async () => {
    const { page, context, visit } = await app.session('ask-partial-failure');
    const chat = ask(page);
    const text = 'What should I trace here?';
    const partial = 'Track the value after each update.';
    const reply = 'Try a two-step input by hand.';
    const finish = app.hold(text);
    const publish = app.scriptAnswer(text, { initial: [{ type: 'thinking' }], reply });
    app.failOnce(text);
    try {
      await visit('/');
      await chat.open();
      await chat.send(text);
      await publish({ type: 'answer', delta: partial });
      const interruptedAnswer = chat.log.getByText(partial, { exact: true });
      await interruptedAnswer.waitFor();
      finish();
      const retry = chat.log.getByRole('button', { name: 'Retry', exact: true });
      await retry.waitFor();
      assert.equal(await chat.log.getByText('Reply interrupted.', { exact: true }).isVisible(), true);
      assert.equal(await interruptedAnswer.isVisible(), true);
      await retry.click();
      await chat.log.getByText(reply, { exact: true }).waitFor();
      assert.equal(await interruptedAnswer.count(), 0);
      const sent = app.posts.filter((item) => item.text === text);
      assert.equal(sent.length, 2);
      assert.equal(sent[0].turnId, sent[1].turnId);
      assert.equal(await chat.log.getByText(text).count(), 1);
    } finally {
      finish();
      await context.close();
    }
  });

  await t.test('an interrupted stream resumes at its cursor, and refresh replays only the saved turn', async () => {
    const { page, visit, reload } = await app.session('stream-reader', { width: 390, height: 844 });
    const chat = ask(page);
    await visit('/');
    await chat.open();
    const text = 'Can you walk through the sample case?';
    const reasoning = [
      '**Checking details**\nBrowsing the archive**Reviewing constraints**\nChecking the bounds.',
      '**Finalizing answer**\nKeeping $n$ as written.'
    ];
    const partial = '**A starting point**\n\nTry $x + 1$.';
    app.scriptAnswer(text, {
      initial: [
        ...reasoning.map((delta, block) => ({ type: 'reasoning', block, delta })),
        { type: 'answer', delta: partial }
      ],
      cutoff: 2,
      reasoning,
      reply: partial + '\n\nNow compare the next case.'
    });
    const release = app.hold(text);
    try {
      await chat.send(text);
      await chat.log.getByText('A starting point', { exact: true }).waitFor();
      assert.equal(await chat.log.getByText('Now compare the next case.', { exact: true }).count(), 0);
      const turnId = app.posts.find((post) => post.text === text).turnId;
      const offsets = () => app.requests.filter((request) => request.turnId === turnId).map((request) => request.startIndex);
      assert.deepEqual(offsets(), [0, 2]);
      const summary = chat.log.locator('.reasoning-blocks');
      assert.deepEqual(await summary.locator('strong').allTextContents(), ['Checking details', 'Reviewing constraints', 'Finalizing answer']);
      assert.deepEqual(await summary.locator('p').filter({ has: page.getByText('Reviewing constraints', { exact: true }) }).allTextContents(), ['Reviewing constraints']);
      await summary.getByText(/Keeping \$n\$ as written\./).waitFor();
      assert.equal(await summary.locator('math').count(), 0);
      assert.equal(await chat.log.locator('math').count(), 1);

      await reload();
      await chat.log.getByText('A starting point', { exact: true }).waitFor();
      assert.equal(await chat.log.getByText('A starting point', { exact: true }).count(), 1);
      assert.deepEqual(offsets(), [0, 2, 0]);
      assert.equal(app.posts.filter((post) => post.text === text).length, 1);
    } finally { release(); }
    await chat.log.getByText('Now compare the next case.', { exact: true }).waitFor();
    assert.equal(await chat.log.getByText('A starting point', { exact: true }).count(), 1);
    await reload();
    await chat.log.getByText('Now compare the next case.', { exact: true }).waitFor();
    assert.equal(app.posts.filter((post) => post.text === text).length, 1);
  });

  await t.test('after the network stays down, Retry resumes the same reply from its last frame', async () => {
    const { page, context, visit } = await app.session('manual-stream-reconnect');
    const chat = ask(page);
    const text = 'Can you give me a trace to try?';
    const partial = 'Try tracing a two-step input.';
    const ending = 'Write down the state after each step.';
    const reply = partial + '\n\n' + ending;
    const offsets = [];
    let connectionRestored = false;
    await page.route('**/api/tutor/stream?*', (route) => {
      offsets.push(Number(new URL(route.request().url()).searchParams.get('startIndex')));
      if (offsets.length === 1 || connectionRestored) return route.fallback();
      return route.fulfill({ status: 503, json: { message: 'Stream unavailable.' } });
    });
    const finish = app.hold(text);
    app.scriptAnswer(text, {
      initial: [{ type: 'thinking' }, { type: 'answer', delta: partial }],
      cutoff: 2,
      reply
    });
    try {
      await visit('/');
      await chat.open();
      await page.clock.install();
      await chat.send(text);
      const partialReply = chat.log.getByText(partial, { exact: true });
      await partialReply.waitFor();
      const interrupted = chat.log.getByText('Connection interrupted.', { exact: true });
      for (let step = 0; step < 12 && !await interrupted.isVisible(); step++) {
        await page.clock.runFor(7_000);
      }
      assert.equal(await interrupted.isVisible(), true, 'Expected recovery to stop after attempts at offsets ' + offsets.join(', '));
      assert.equal(await partialReply.isVisible(), true);
      assert.equal(offsets[0], 0);
      assert.ok(offsets.length > 2 && offsets.slice(1).every((offset) => offset === 2));

      connectionRestored = true;
      await chat.log.getByRole('button', { name: 'Retry', exact: true }).click();
      finish();
      await chat.log.getByText(ending, { exact: true }).waitFor();
      assert.equal(offsets.at(-1), 2);
      assert.equal(await partialReply.count(), 1);
      assert.equal(app.posts.filter((post) => post.text === text).length, 1);
    } finally {
      finish();
      await context.close();
    }
  });

  await t.test('a saved turn without a bound stream is re-admitted once with the same ID', async () => {
    const { page, visit } = await app.session('unbound-stream');
    const chat = ask(page);
    await visit('/');
    await chat.open();
    const text = 'What should I try while this loads?';
    app.scriptAnswer(text, { unboundOnce: true });
    await chat.send(text);
    await chat.reply(text).waitFor();
    const submitted = app.posts.filter((post) => post.text === text);
    assert.equal(submitted.length, 2);
    assert.equal(submitted[0].turnId, submitted[1].turnId);
    assert.equal(await chat.reply(text).count(), 1);
  });

  await t.test('a late response stays with its problem as the user moves between exercises', async () => {
    const { page, visit } = await app.session('lee');
    const chat = ask(page);
    await visit('/practice/longest-run');
    await chat.open();
    const first = 'Give me a hint about this run';
    const release = app.hold(first);
    try {
      const submitted = page.waitForRequest((req) => req.url().endsWith('/api/tutor') && req.method() === 'POST');
      await chat.send(first);
      await submitted;
      const next = page.getByRole('link', {name:'Next problem',exact:true});
      const nextUrl = new URL(await next.getAttribute('href'), page.url());
      await next.click();
      await page.waitForURL(nextUrl.href);
      await chat.panel.getByRole('heading', {name:await page.locator('main h1').innerText(),exact:true}).waitFor();
      await chat.send('What about this sequence?');
      await chat.reply('What about this sequence?').waitFor();
      assert.equal(app.posts.at(-1).scope, 'exercise/' + nextUrl.pathname.split('/').at(-1));
    } finally { release(); }
    assert.equal(await chat.log.getByText(first).count(), 0);
    await page.getByRole('link', {name:'Previous problem',exact:true}).click();
    await chat.panel.getByRole('heading', {name:'Longest run',exact:true}).waitFor();
    await chat.reply(first).waitFor();
    assert.equal(await chat.reply('What about this sequence?').count(), 0);
  });

  await t.test('each official written part opens its own restorable conversation', async () => {
    const { page, visit, reload } = await app.session('jo');
    const chat = ask(page);
    await visit('/curriculum/papers#paper-2022');
    const question = page.locator('#paper-2022 li').filter({has:page.getByRole('link',{name:/^Q1 /})}).first();
    await question.locator('details').filter({has:page.getByRole('link', {name:'Open 2022 Q1(b)',includeHidden:true})}).locator('summary').click();
    await question.getByRole('link', {name:'Open 2022 Q1(b)'}).click();
    await page.waitForURL('**/text/paper-2022-q1b?**');
    const written = 'I think the first case has the same result.';
    await page.getByRole('textbox', {name:'Your answer'}).fill(written);
    await page.getByRole('button', {name:'Python scratchpad',exact:true}).click();
    const scratch = page.getByRole('textbox',{name:'Python editor'});
    const version = 'print("trace", input())';
    await scratch.fill(version);
    await page.getByRole('textbox',{name:'Standard input'}).fill('17');
    await page.getByRole('button',{name:'Run',exact:true}).click();
    const result = page.getByRole('button', {name:'Ask about this run'});
    await result.waitFor({timeout:60_000});
    await chat.open();
    await chat.send('Why is this true for part b?');
    await chat.reply('Why is this true for part b?').waitFor();
    const partB = app.posts.at(-1);
    assert.equal(partB.scope, 'written/paper-2022-q1b');
    assert.equal(partB.writtenAnswer, written);
    for (const field of ['code','runOutput','caseLabel']) assert.equal(partB[field], undefined);
    await chat.close();
    await scratch.fill('print("changed after the run")');
    const scratchPost = page.waitForRequest(req => req.url().endsWith('/api/tutor') && req.method() === 'POST' && req.postDataJSON().caseLabel === 'Scratch run');
    await result.click();
    const runQuestion = (await scratchPost).postDataJSON().text;
    await chat.reply(runQuestion).waitFor();
    const attached = app.posts.at(-1);
    assert.equal(attached.code,version);
    assert.equal(attached.writtenAnswer,written);
    assert.equal(attached.caseLabel,'Scratch run');
    assert.match(attached.runOutput,/Input\n17[\s\S]+Output\ntrace 17/);
    await chat.send('Was my written argument clear?');
    await chat.reply('Was my written argument clear?').waitFor();
    const followup = app.posts.at(-1);
    for (const field of ['code','runOutput','caseLabel']) assert.equal(followup[field], undefined);
    assert.equal(followup.writtenAnswer,written);
    await reload();
    await chat.reply('Why is this true for part b?').waitFor();
    await visit('/curriculum?written=paper-2022-q1b');
    await chat.reply('Why is this true for part b?').waitFor();
    assert.equal(await page.getByRole('textbox', {name:'Your answer'}).inputValue(), written);
    await chat.close();
    const partC = question.getByRole('link', {name:'Open 2022 Q1(c)'});
    await visit('/curriculum/papers#paper-2022');
    if (!(await partC.isVisible())) {
      await question.locator('details').filter({has:page.getByRole('link', {name:'Open 2022 Q1(c)',includeHidden:true})}).locator('summary').click();
    }
    await partC.click();
    await page.waitForURL((url) => url.pathname === '/text/paper-2022-q1c');
    const partCThread = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return response.ok() && url.pathname === '/api/ask/threads' && url.searchParams.get('scope') === 'written/paper-2022-q1c';
    });
    await chat.open();
    await partCThread;
    await chat.send('Which idea fits part c?');
    await chat.reply('Which idea fits part c?').waitFor();
    assert.equal(await chat.reply('Why is this true for part b?').count(), 0);
    assert.equal(app.posts.at(-1).scope, 'written/paper-2022-q1c');
  });
});

test('captured IOI Race provider stream renders and resumes on desktop and mobile', {
  skip: !process.env.BIO_ASK_REPLAY_FILE, timeout: 60_000
}, async (t) => {
  const path = process.env.BIO_ASK_REPLAY_FILE;
  const records = (await readFile(path, 'utf8')).trim().split('\n').map((line) => JSON.parse(line));
  const thought = records.filter(({ channel }) => channel === 'thought').map(({ text }) => text);
  assert.ok(thought.length >= 3 && thought.every((text) => /^\*\*[^*\n]+\*\*$/.test(text)));
  const reasoning = [];
  const summaryEvents = thought.map((value) => appendReasoning(reasoning, value, 4000)).filter(Boolean);
  assert.equal(reasoning.length, thought.length);
  const answer = records.filter(({ channel }) => channel === 'response').map(({ text }) => text);
  const reply = answer.join('');
  assert.match(reply, /\$[^$]+\$/);
  const closingFence = reply.indexOf('```', reply.indexOf('```') + 3);
  assert.ok(closingFence > 0);
  const visiblePrefix = [];
  let characterCount = 0;
  for (const delta of answer) {
    if (characterCount >= closingFence + 4) break;
    visiblePrefix.push({ type: 'answer', delta });
    characterCount += delta.length;
  }
  const initial = [...summaryEvents, ...visiblePrefix];
  const captured = process.env.BIO_ASK_REPLAY_SCREENSHOTS;
  if (captured) await mkdir(captured, { recursive: true });
  const app = await startAskFixture(t);

  for (const [name, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } })) {
    await t.test(name, async () => {
      const { page, context, visit, reload } = await app.session('ioi-replay-' + name, viewport);
      const chat = ask(page);
      const text = 'How would you solve IOI 2011 Race on a weighted tree?';
      app.scriptAnswer(text, { initial, reasoning: reasoning.map((block) => block.trimEnd()), reply, cutoff: 2 });
      const release = app.hold(text);
      try {
        await visit('/');
        await chat.open();
        await chat.send(text);
        await chat.log.locator('pre code').getByText(/best\[0\.\.K\]/).waitFor();
        const summary = chat.log.locator('.reasoning-blocks');
        assert.deepEqual(await summary.locator('strong').allTextContents(), thought.map((text) => text.slice(2, -2)));
        assert.ok(await chat.log.locator('math').count() > 0);
        assert.equal(await summary.locator('math').count(), 0);

        const turnId = app.posts.at(-1).turnId;
        const offsets = () => app.requests.filter((request) => request.turnId === turnId).map((request) => request.startIndex);
        assert.deepEqual(offsets(), [0, 2]);
        if (captured) {
          await summary.scrollIntoViewIfNeeded();
          await page.screenshot({ path: join(captured, name + '-reasoning.png') });
          await chat.log.locator('math').first().scrollIntoViewIfNeeded();
          await page.screenshot({ path: join(captured, name + '-math.png') });
        }

        await reload();
        await chat.log.locator('pre code').getByText(/best\[0\.\.K\]/).waitFor();
        assert.deepEqual(offsets(), [0, 2, 0]);
        release();
        await chat.log.getByText('Time and memory', { exact: true }).waitFor();
        assert.equal(app.posts.filter((post) => post.turnId === turnId).length, 1);
        assert.equal(await chat.log.locator('pre code').count(), 1);
      } finally {
        release();
        await context.close();
      }
    });
  }
});
