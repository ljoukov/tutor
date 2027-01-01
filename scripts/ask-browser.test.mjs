import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { qualityMilestones } from '../src/lib/progress/quality.ts';
import { appendReasoning } from '../src/lib/tutor/reasoning.ts';
import { clickClientLink, startAskFixture } from './ask-browser-fixture.mjs';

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

  await t.test('pre-solve review counts as help and the award separates draft feedback from the saved review', async () => {
    const { page, context, visit, reload } = await app.session('ask-quality', { width: 390, height: 844 });
    const chat = ask(page);
    const prompt = 'How can I improve my solution quality?';
    const review = 'The name `n` is fine here. If you keep the next number in a variable, make its purpose clear.';
    const scope = 'exercise/next-ticket';
    const pending = Promise.withResolvers();
    const polls = [];
    let rated = false;
    let saved;
    app.scriptAnswer(prompt, { reply: review, qualityReview: true });
    await context.route('**/api/quality?*', async (route) => {
      polls.push(route.request());
      pending.resolve();
      await route.fulfill({ json: rated ? { status: 'rated', gems: 2, earned: 2 } : { status: 'pending' } });
    });
    await context.route('**/api/progress', async (route) => {
      const request = route.request();
      if (request.method() === 'POST') saved = request.postDataJSON();
      if (request.method() === 'GET' && rated && saved) {
        const record = { attempts: 1, solved: true, best: saved, latest: saved, firstSolved: saved,
          bestQuality: { gems: 2, attemptId: saved.attemptId } };
        return route.fulfill({ json: { progress: { 'next-ticket': record } } });
      }
      await route.fallback();
    });
    try {
      await context.addInitScript(() => {
        window.awardNotes = [];
        const createOscillator = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          const oscillator = createOscillator.call(this);
          const start = oscillator.start.bind(oscillator);
          oscillator.start = (at) => {
            window.awardNotes.push({ wave: oscillator.type, hz: oscillator.frequency.value, at });
            start(at);
          };
          return oscillator;
        };
      });
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
      await visit('/practice/next-ticket?mode=check');
      await chat.open();
      const quality = chat.panel.getByRole('button', { name: 'Quick review', exact: true });
      const full = chat.log.getByRole('link', { name: 'View full code review', exact: true });
      assert.equal(await quality.count(), 0);
      await chat.close();
      await page.getByRole('button', { name: 'Code', exact: true }).click();
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      await editor.focus();
      await page.keyboard.insertText('n = int(input())\nprint(n + 1)');
      await chat.open();
      await quality.click();
      await chat.log.getByText(/If you keep the next number/).waitFor();
      const first = app.posts.find((post) => post.scope === scope && post.action === 'quality');
      assert.equal(await full.count(), 0, 'a draft has no saved review');
      assert.equal(first.code, 'n = int(input())\nprint(n + 1)');
      await reload();
      await chat.log.getByText(/If you keep the next number/).waitFor();
      assert.equal(await full.count(), 0, 'reopening a blind check does not reveal a review');
      await chat.close();
      await page.getByRole('button', { name: 'Code', exact: true }).click();
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      const award = page.getByRole('dialog', { name: /streak|solved|earned/iu });
      await award.getByText('Checking solution quality…').waitFor();
      await page.waitForFunction(() => window.awardNotes.some((note) => note.wave === 'triangle' && note.hz > 500));
      await pending.promise;
      rated = true;
      const askDraft = award.getByRole('button', { name: /Ask about current draft/u });
      await askDraft.waitFor({ timeout: 2_000 });
      const facet = award.locator('[data-gems="2"] i').first();
      await facet.waitFor();
      await page.waitForFunction(() => window.awardNotes.some((note) => note.wave === 'sine' && note.hz > 2600));
      const notes = await page.evaluate(() => window.awardNotes);
      const xp = notes.find((note) => note.wave === 'triangle');
      const gem = notes.find((note) => note.wave === 'sine' && note.hz > 2600);
      assert.ok(gem.at > xp.at);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await facet.waitFor({ state: 'hidden' });
      const badge = askDraft.locator('img');
      assert.ok(await badge.evaluate((img) => img.decode().then(() => img.naturalWidth > 0)));
      assert.match(await askDraft.innerText(), /2 \/ 3 Quality Gems/);
      assert.equal(await award.getByRole('link', { name: 'View code review' }).getAttribute('href'),
        '/practice/next-ticket/review?attempt=' + saved.attemptId);
      assert.deepEqual(saved.assessment, { mode: 'check', assistance: 'used' }, 'a code review requested before the solve is guidance');
      assert.ok(polls.length >= 2);
      for (const request of polls) {
        assert.equal(request.headers()['x-bio-progress-account'], 'ask-quality');
        assert.equal(new URL(request.url()).searchParams.get('attempt'), saved.attemptId);
      }
      const pollCount = polls.length;
      await award.getByRole('button', { name: 'Dismiss award' }).click();
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
      await page.getByRole('button', { name: 'Submission details' }).click();
      await askDraft.waitFor();
      assert.equal(await facet.count(), 0, 'Reopening a receipt does not replay the gem burst.');
      assert.equal(polls.length, pollCount, 'An already rated submission keeps its receipt.');
      const reviewedAgain = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/tutor'
        && request.method() === 'POST' && request.postDataJSON().action === 'quality');
      await askDraft.click();
      await reviewedAgain;
      await chat.log.getByText(/If you keep the next number/).waitFor();
      assert.equal(await page.locator('.workbench').getAttribute('data-pane'), 'code');
      const reviews = app.posts.filter((post) => post.scope === scope && post.action === 'quality');
      assert.equal(reviews.length, 2);
      assert.equal(await full.getAttribute('href'), '/practice/next-ticket/review?attempt=' + saved.attemptId);
      assert.equal(await chat.log.getByText('For your accepted solution').count(), 0, 'the accepted version matches this draft');
      assert.equal(reviews[1].reviewContext, undefined);
      assert.notEqual(reviews[0].threadId, reviews[1].threadId);
      await chat.close();
      await editor.focus();
      await page.keyboard.insertText('# editing after acceptance');
      await chat.open();
      await chat.log.getByText('For your accepted solution', { exact: true }).waitFor();
      assert.equal(await full.getAttribute('href'), '/practice/next-ticket/review?attempt=' + saved.attemptId);
      await visit('/progress#quality-gems');
      const gems = page.getByRole('region', { name: 'Quality Gems', exact: true });
      const milestones = gems.getByRole('list', { name: 'Quality Gem milestones' });
      await gems.getByText(/2 from 1 solution/).waitFor();
      await milestones.getByRole('button', { name: 'First Quality Gem, earned' }).waitFor();
      await page.setViewportSize({ width: 1440, height: 850 });
      await page.emulateMedia({ colorScheme: 'light' });
      await reload();
      await gems.getByText(/2 from 1 solution/).waitFor();
      assert.equal(await milestones.locator('img').count(), qualityMilestones.length);
      assert.equal(await gems.locator('img').count(), qualityMilestones.length + 1, 'the selected gem also has a large preview');
      assert.equal(await milestones.getByRole('button', { name: /, earned$/ }).count(), 1);
      await gems.locator('summary').click();
      const ratedReview = gems.getByRole('link', { name: 'View code review' });
      await ratedReview.waitFor();
      assert.equal(await ratedReview.getAttribute('href'), '/practice/next-ticket/review?attempt=' + saved.attemptId);
      assert.equal(await gems.locator('[data-rating]').count(), 1);
    } finally { await context.close(); }
  });

  await t.test('conduct notices are readable in both themes and closure survives reload', async () => {
    const { page, context, visit, reload } = await app.session('ask-conduct');
    const chat = ask(page);
    const warning = chat.log.getByText('Warning', { exact: true });
    const ended = chat.log.getByText('Conversation ended', { exact: true });
    const newConversation = chat.panel.getByRole('button', { name: 'New conversation' });
    app.scriptAnswer('First comment', { notice: 'warning', reply: 'Keep your messages respectful.' });
    app.scriptAnswer('Second comment', { notice: 'closed', reply: 'You can start a new conversation.' });
    try {
      await page.emulateMedia({ colorScheme: 'light' });
      await visit('/practice/display-reading');
      await chat.open();
      await chat.send('First comment');
      await warning.waitFor();
      const contrast = () => warning.evaluate((element) => {
        const luminance = (color) => color.match(/\d+/g).map(Number).slice(0, 3)
          .map((channel) => channel / 255)
          .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
          .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
        const foreground = getComputedStyle(element).color;
        const [ink, paper] = [foreground, getComputedStyle(element.parentElement).backgroundColor].map(luminance);
        return { foreground, ratio: (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05) };
      });
      const light = await contrast();
      assert.ok(light.ratio >= 4.5);
      await page.emulateMedia({ colorScheme: 'dark' });
      const dark = await contrast();
      assert.notEqual(dark.foreground, light.foreground);
      assert.ok(dark.ratio >= 4.5);
      await chat.send('Can we keep working?');
      await chat.reply('Can we keep working?').waitFor();
      await chat.send('Second comment');
      await ended.waitFor();
      await chat.field.waitFor({ state: 'hidden' });
      await page.setViewportSize({ width: 390, height: 844 });
      await reload();
      await ended.waitFor();
      await chat.field.waitFor({ state: 'hidden' });
      await newConversation.click();
      await chat.field.waitFor();
      await chat.send('A new question');
      await chat.reply('A new question').waitFor();
    } finally { await context.close(); }
  });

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
    await visit('/curriculum?topic=3.02#technique-3.02a');
    await chat.open();
    await chat.reply(first).waitFor();
    await chat.send('And for this topic?');
    await chat.reply('And for this topic?').waitFor();
    assert.equal(app.posts.at(-1).topic, '3.02');
    assert.equal(app.posts.at(-1).technique, '3.02a');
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
      await clickClientLink(page, '/practice/look-and-say');
      await page.waitForURL('**/practice/look-and-say');
      await chat.panel.getByRole('heading', {name:await page.locator('main h1').innerText(),exact:true}).waitFor();
      await chat.send('What about this sequence?');
      await chat.reply('What about this sequence?').waitFor();
      assert.equal(app.posts.at(-1).scope, 'exercise/look-and-say');
    } finally { release(); }
    assert.equal(await chat.log.getByText(first).count(), 0);
    await clickClientLink(page, '/practice/longest-run');
    await chat.panel.getByRole('heading', {name:'Longest run',exact:true}).waitFor();
    await chat.reply(first).waitFor();
    assert.equal(await chat.reply('What about this sequence?').count(), 0);
  });

  await t.test('each official written part opens its own restorable conversation', async () => {
    const { page, visit, reload } = await app.session('jo');
    const chat = ask(page);
    await visit('/curriculum/papers#paper-2022');
    const question = page.locator('#paper-2022 li').filter({has:page.getByRole('link',{name:/^Q1 /})}).first();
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
