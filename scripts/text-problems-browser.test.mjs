import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { startAskFixture } from './ask-browser-fixture.mjs';

const partB = 'paper-2022-q1b';
const partC = 'paper-2022-q1c';
const answer = (page) => page.getByRole('textbox', { name: 'Your answer', exact: true });
const scratchEditor = (page) => page.getByRole('textbox', { name: 'Python editor', exact: true });
const askButton = (page) => page.getByRole('button', { name: 'Ask', exact: true });
const askPanel = (page) => page.getByRole('dialog', { name: 'Ask', exact: true });

async function openScratch(page) {
  if (!await scratchEditor(page).isVisible()) {
    await page.getByRole('button', {name: /^(Python scratchpad|Python)$/}).click();
  }
  await scratchEditor(page).waitFor();
}

async function message(page, prompt) {
  const field = askPanel(page).getByRole('textbox', {name:'Ask a question'});
  await field.fill(prompt);
  await field.press('Enter');
  await askPanel(page).getByRole('log').getByText('Reply to: ' + prompt).waitFor();
}

async function closeAsk(page) {
  await askPanel(page).getByRole('button', {name:'Close Ask'}).click();
  await askPanel(page).waitFor({state:'hidden'});
}

async function follow(page, expectedPath) {
  const previous = new URL(page.url());
  await page.waitForURL((url) => url.pathname === expectedPath);
  assert.equal(new URL(page.url()).origin, previous.origin);
}

test('full-screen text problems', {timeout:240_000}, async (t) => {
  const localFirestore = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  const app = await startAskFixture(t,{localFirestore});

  await t.test('legacy links retain their source, and coding follow-ups return to the originating exercise', async () => {
    const {page, visit, context} = await app.session('text-navigation', {width:390,height:844});
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    try {
      await visit('/curriculum/papers?written=' + partB + '#paper-2022');
      await follow(page, '/text/' + partB);
      assert.equal(await page.locator('article [data-rating]').innerText(), '1100');
      await page.getByText(/The five-letter word must stay fixed/).waitFor();
      await page.getByRole('button', {name:'Write an answer'}).click();
      await answer(page).waitFor();
      await page.getByRole('button', {name:'Question', exact:true}).click();
      const paperBack = page.getByRole('link').filter({hasText:/2022 paper/i});
      assert.equal(await paperBack.getAttribute('href'), '/curriculum/papers#paper-2022');
      await paperBack.click();
      await follow(page, '/curriculum/papers');
      assert.equal(new URL(page.url()).hash, '#paper-2022');

      await visit('/curriculum?topic=scan-input&written=' + partB);
      await follow(page, '/text/' + partB);
      await page.getByRole('heading', {level:1}).waitFor();
      await page.locator('a[href="/curriculum?topic=scan-input"]').first().click();
      await follow(page, '/curriculum');
      assert.equal(new URL(page.url()).searchParams.get('topic'), 'scan-input');

      await visit('/practice/longest-run?topic=scan-input');
      const link = page.locator('main a[href^="/text/"]').first();
      await link.waitFor();
      const target = new URL(await link.getAttribute('href'), app.origin);
      assert.equal(target.searchParams.get('exercise'), 'longest-run');
      assert.equal(target.searchParams.get('from'), 'practice');
      await link.click();
      await follow(page, target.pathname);
      await page.getByRole('heading', {level:1}).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page overflows on phone');
      const returnLink = page.locator('a[href^="/practice/longest-run"]');
      await returnLink.first().click();
      await follow(page, '/practice/longest-run');
      await page.getByRole('heading', {name:'Longest run',exact:true}).waitFor();
      assert.deepEqual(pageErrors, []);
    } finally { await context.close(); }
  });

  await t.test('text workspace returns to the exact filtered bank', async () => {
    const {page, visit, context} = await app.session('text-bank-navigation', {width:390,height:844});
    try {
      const bank = '/curriculum?view=bank&track=1&skill=scan-input&kind=written&difficulty=Easy&q=Trace+the+current';
      await visit(bank);
      await page.getByRole('region', {name:'Problem bank'}).getByRole('link', {name:/Trace the current and best run/}).click();
      await follow(page, '/text/foundation-run-trace');
      const back = page.getByRole('link', {name:'Problem bank', exact:true});
      assert.equal(await back.getAttribute('href'), bank);
      await back.click();
      await page.waitForURL(new URL(bank, app.origin).href);
      await page.getByRole('region', {name:'Problem bank'}).getByRole('link', {name:/Trace the current and best run/}).waitFor();
    } finally { await context.close(); }
  });

  await t.test('a scratch run stays separate from the answer and follows the selected writing and Ask subject', async () => {
    const {page, visit, reload, context, switchAccount} = await app.session('text-persistence');
    try {
      await visit('/text/' + partB);
      const text = 'I traced both boundaries by hand.';
      await answer(page).fill(text);
      await openScratch(page);
      const python = 'print(int(input()) * 7)';
      const input = page.getByRole('textbox', {name:'Standard input',exact:true});
      await scratchEditor(page).fill(python);
      await input.fill('6');
      await page.getByRole('button', {name:'Run',exact:true}).click();
      await page.getByText('42', {exact:true}).waitFor({timeout:60_000});
      await page.getByLabel('Python timings', {exact:true}).getByText('Startup', {exact:true}).waitFor();
      await page.getByRole('button', {name:'Answer', exact:true}).click();
      assert.equal(await answer(page).inputValue(), text);
      await openScratch(page);
      const runRequest = page.waitForRequest((request) => request.url().endsWith('/api/tutor') && request.method() === 'POST' && request.postDataJSON().caseLabel === 'Scratch run');
      await page.getByRole('button', {name:'Ask about this run'}).click();
      const run = (await runRequest).postDataJSON();
      const runReply = askPanel(page).getByRole('log').getByText('Reply to: ' + run.text);
      await runReply.waitFor();
      assert.equal(run.scope, 'written/' + partB);
      assert.equal(run.writtenAnswer, text);
      assert.equal(run.code, python);
      assert.match(run.runOutput, /42/);
      await closeAsk(page);
      await reload();
      assert.equal(await answer(page).inputValue(), text);
      await openScratch(page);
      assert.equal(await scratchEditor(page).innerText(), python);
      assert.equal(await input.inputValue(), '6');

      await visit('/text/' + partC);
      assert.equal(await answer(page).inputValue(), '');
      await openScratch(page);
      assert.equal((await scratchEditor(page).innerText()).trim(), '');
      assert.equal(await input.inputValue(), '');
      assert.equal(await page.getByLabel('Python timings', {exact:true}).count(), 0);
      await askButton(page).click();
      const prompt = 'What should I compare in part C?';
      await message(page, prompt);
      assert.equal(app.posts.at(-1).scope, 'written/' + partC);
      assert.equal(await runReply.count(),0);
      await visit('/text/' + partB);
      await runReply.waitFor();
      assert.equal(await askPanel(page).getByText('Reply to: ' + prompt).count(),0);
      await closeAsk(page);
      await switchAccount('different-text-account');
      await reload();
      assert.equal(await answer(page).inputValue(), '');
      await openScratch(page);
      assert.equal((await scratchEditor(page).innerText()).trim(), '');
    } finally { await context.close(); }
  });

  await t.test('a signed-out written deep link returns to the Google sign-in entry', async () => {
    const guest = await app.browser.newContext({baseURL:app.origin});
    try {
      const page = await guest.newPage();
      await page.goto('/text/' + partB);
      await follow(page, '/welcome');
      const signIn = page.getByRole('link', {name:/Google/i});
      await signIn.waitFor();
      assert.equal(new URL(await signIn.getAttribute('href'), app.origin).searchParams.get('returnTo'), '/text/' + partB);
      assert.equal(await answer(page).count(),0);
    } finally { await guest.close(); }
  });

  await t.test('a timed paper keeps official questions in the sitting and disables Ask', {skip:!localFirestore}, async () => {
    const account = 'text-exam-' + randomUUID();
    const {page, visit, context} = await app.session(account);
    try {
      await visit('/curriculum/papers/sit/2022');
      await page.getByRole('button', {name:'Start paper'}).click();
      await page.getByRole('timer').waitFor();
      const elsewhere = await context.newPage();
      await elsewhere.goto('/text/paper-2023-q1b?panel=ask');
      await follow(elsewhere,'/curriculum/papers/sit/2022');
      assert.equal(await askButton(elsewhere).count(), 0);
      assert.equal(await askPanel(elsewhere).count(), 0);
      const headers = {'x-ask-account':account};
      assert.equal((await context.request.get('/api/ask/threads?scope=written/paper-2023-q1b', {headers})).status(),423);
      await elsewhere.goto('/text/' + partB);
      await follow(elsewhere,'/curriculum/papers/sit/2022');
      await elsewhere.getByRole('timer').waitFor();
      assert.equal(await elsewhere.getByRole('link', {name:'Official mark scheme'}).count(),0);
    } finally { await context.close(); }
  });
});
