import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

const advice = 'First practise collecting a total from each child.';
const response = advice + '\n\n[Try Reporting lines](/practice/reporting-lines)';
const program = `n, d = map(int, input().split())
s = input()
g = [[] for _ in range(n+1)]
for _ in range(n-1):
    a,b = map(int, input().split())
    g[a].append(b)
    g[b].append(a)
ans = [0]*(n+1)
def count(u,p):
    ans[u] = int(s[u-1]) + sum(count(v,u) for v in g[u] if v != p)
    return ans[u]
count(d,0)
print(*ans[1:])`;

test('Ask offers a checked practice link and returns to the original draft', { timeout: 180_000 }, async t => {
  const app = await startAskFixture(t);
  for (const [width, colorScheme] of [[390, 'dark'], [1400, 'light']]) {
    await t.test(width + 'px ' + colorScheme, async t => {
      const { page, context, visit } = await app.session('ask-step-' + width, { width, height: 844 });
      t.after(() => context.close());
      await context.route('**/api/python/draft*', route => route.fulfill({ json: { draft: null, assisted: false } }));
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const button = name => page.getByRole('button', { name, exact: true });
      const editor = page.getByRole('textbox', { name: 'Python editor' });
      const panel = page.getByRole('dialog', { name: 'Ask', exact: true });
      const log = panel.getByRole('log');
      const field = panel.getByRole('textbox', { name: 'Ask a question' });
      async function code() {
        if (width < 600) await button('Code').click();
        await editor.focus();
      }
      const prompt = 'Could I practise this on a simpler problem?';
      const finish = app.hold(prompt);
      t.after(finish);
      const publish = app.scriptAnswer(prompt, { initial: [{ type: 'answer', delta: advice + '\n\n[Try Reporting' }], reply: response });
      await visit('/practice/branch-sensors');
      await code();
      const draft = 'n = int(input())\nrooms = input()';
      await page.keyboard.insertText(draft);
      await button('Ask').click();
      await field.fill(prompt);
      await field.press('Enter');
      await log.getByText(advice, { exact: true }).waitFor();
      assert.doesNotMatch(await log.innerText(), /\[Try/);
      await publish({ type: 'answer', delta: ' lines](/practice/reporting-lines)' });
      assert.equal(await log.getByRole('link').count(), 0, 'streaming text cannot start a step');
      finish();
      const step = log.getByRole('link', { name: 'Try Reporting lines', exact: true });
      await step.waitFor();
      assert.equal(await log.getByRole('link').count(), 1);
      assert.equal(await step.getAttribute('href'), '/practice/reporting-lines');
      assert.equal(await step.locator('[data-difficulty="Medium"]').innerText(), 'M');
      assert.equal(await step.locator('[data-rating]').innerText(), '1200');
      assert.doesNotMatch(await log.innerText(), /\/practice\//);
      assert.ok((await step.boundingBox()).height >= 44);
      await step.click();
      await panel.waitFor({ state: 'hidden' });
      await page.getByRole('heading', { name: 'Reporting lines', exact: true }).waitFor();
      await code();
      await page.keyboard.insertText(program);
      await button('Submit').click();
      await page.getByRole('dialog').getByRole('button', { name: 'Continue', exact: true }).click({ timeout: 60_000 });
      await page.getByRole('link', { name: 'Resume draft · Branch sensors', exact: true }).click();
      await page.waitForURL('**/practice/branch-sensors?topic=*');
      await code();
      assert.equal((await editor.innerText()).trim(), draft);
      await button('Ask').click();
      await log.getByText(advice, { exact: true }).waitFor();
      assert.equal(await log.getByRole('link').count(), 0, 'an old answer cannot offer a solved step');
      assert.doesNotMatch(await log.innerText(), /Reporting lines/);
    });
  }

  await t.test('an assessment and malformed or ineligible destinations never become actions', async t => {
    const { page, context, visit } = await app.session('ask-step-guard');
    t.after(() => context.close());
    const log = page.getByRole('dialog', { name: 'Ask', exact: true }).getByRole('log');
    async function send(text, reply) {
      app.scriptAnswer(text, { reply });
      const field = page.getByRole('textbox', { name: 'Ask a question' });
      await field.fill(text);
      await field.press('Enter');
      await log.getByText(reply.split('\n')[0], { exact: true }).waitFor();
    }
    await visit('/practice/branch-sensors?mode=check');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await send('Give me a hint.', response);
    assert.equal(await log.getByRole('link').count(), 0);
    await page.getByRole('button', { name: 'Close Ask' }).click();
    await visit('/practice/gallery-labels');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await send('Unrelated step?', 'Keep reading.\n\n[Try Reporting lines](/practice/reporting-lines)');
    await send('Another site?', 'Keep testing.\n\n[Try Receipt strip](https://example.org)');
    await send('Different mode?', 'Keep checking.\n\n[Try Receipt strip](/practice/bank-receipt-strip?mode=check)');
    assert.equal(await log.getByRole('link').count(), 0);
    assert.doesNotMatch(await log.innerText(), /Reporting lines|Receipt strip|\/practice\//);
  });
});
