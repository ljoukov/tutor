import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('text workspaces grade revisions, recover retries and preserve private writing across screen sizes', { timeout: 160_000 }, async (t) => {
  const fixture = await startAskFixture(t);
  const id = 'foundation-run-trace';
  const url = '/text/' + id + '?from=curriculum&topic=scan-input';
  const directory = process.env.BIO_SCREENSHOT_DIR;
  if (directory) await mkdir(directory, { recursive: true });
  for (const [width, colorScheme] of [[320, 'light'], [390, 'dark'], [1366, 'light'], [1366, 'dark']]) {
    await t.test(width + 'px ' + colorScheme, async () => {
      const account = 'writer-' + width + colorScheme;
      const { context, page, visit, reload, switchAccount } = await fixture.session(account, { width, height: 850 });
      const savedAnswer = Promise.withResolvers();
      try {
        const completeAnswer = 'After each letter the pairs are (1,1), (2,2), (1,2), (1,2), (2,2), (3,3).';
        const legacy = width === 1366 && colorScheme === 'light';
        const delayed = width === 390;
        const throttled = width === 1366 && colorScheme === 'dark';
        const lostReceipt = width === 320;
        const firstAnswer = delayed || legacy ? 'The last pair is (3, 3).' : 'The best resets to zero after each C.';
        const firstGrade = delayed || legacy
          ? { verdict: 'partial', feedback: 'Which earlier steps still need to be traced?' }
          : { verdict: 'incorrect', feedback: 'What changes when two adjacent letters differ?' };
        const correctGrade = { verdict: 'correct', feedback: 'Your trace accounts for every step.' };
        let completed = legacy ? { kind: 'text', questionId: id, answer: firstAnswer, attemptId: randomUUID(),
          recordedAt: '2021-01-01T00:00:00.000Z', assessment: 'matched' } : null;
        let historical = null;
        const posts = [];
        const postedAt = [];
        await context.route('**/api/text-completions*', async route => {
          const request = route.request();
          const who = request.headers()['x-bio-progress-account'];
          if (request.method() === 'GET') {
            if (delayed) await savedAnswer.promise;
            return route.fulfill({ json: { completion: who === account ? completed : null } });
          }
          assert.equal(who, account);
          const submission = request.postDataJSON();
          posts.push(submission);
          postedAt.push(Date.now());
          if (historical?.attemptId === submission.attemptId) return route.fulfill({ json: { completion: historical } });
          if (submission.answer === 'A timed-paper draft') return route.fulfill({ status: 423, json: { error: 'paper_active' } });
          if (posts.length === 1) {
            if (delayed) return route.fulfill({ status: 409, headers: { 'Retry-After': '1' }, json: { error: 'grading_pending' } });
            if (throttled) return route.fulfill({ status: 429, headers: { 'Retry-After': '1' }, json: { error: 'rate_limited' } });
            if (legacy) return route.fulfill({ status: 503, json: { error: 'grading_unavailable' } });
          }
          if (completed?.attemptId !== submission.attemptId) {
            completed = { ...submission, kind: 'text', recordedAt: new Date().toISOString(),
              attemptId: delayed ? randomUUID() : submission.attemptId,
              grade: submission.answer === completeAnswer ? correctGrade : firstGrade };
          }
          if (lostReceipt && posts.length === 1) return route.abort('failed');
          const pending = delayed && completed.grade.verdict === 'correct';
          return route.fulfill({ status: pending ? 503 : 200, json: { completion: completed, ...(pending && { error: 'analysis_pending' }) } });
        });
        if (width === 390) await context.route('**/api/recommendations', route => route.fulfill({ json: {
          recommendation: completed ? { questionId: 'next-ticket', basedOnAttemptId: completed.attemptId,
            basedOnTextAt: completed.recordedAt, reason: 'Read one input value.' } : null,
          pending: false
        } }));
        await page.emulateMedia({ colorScheme });
        await visit(url);
        const shot = (name) => directory && page.screenshot({ path:join(directory, 'text-' + width + '-' + colorScheme + '-' + name + '.png') });
        const mobile = width < 720;
        const tabs = page.getByRole('navigation', { name: mobile ? 'Question workspace' : 'Answer workspace', exact: true });
        const clock = page.getByLabel('Time on this problem', {exact:true});
        await clock.waitFor();
        assert.equal(await page.getByRole('heading', {name:'Trace the current and best run'}).isVisible(), true);
        assert.equal(await page.getByRole('heading', {name:'Marking notes'}).count(), 0);
        assert.equal(await page.getByRole('button', {name:'Ask',exact:true}).isVisible(), true);
        assert.equal(await page.locator('.text-back').getAttribute('href'), '/curriculum?topic=scan-input');
        const title = await page.locator('article h1').evaluate((h) => parseFloat(getComputedStyle(h).fontSize));
        assert.ok(title >= 22 && title <= 28);
        const header = await page.locator('header.workspace').boundingBox();
        assert.ok(header.height >= 44 && header.height <= 50);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await shot('question');
        if (mobile) await page.getByRole('button', {name:'Write an answer'}).click();
        const answer = page.getByRole('textbox', {name:'Your answer',exact:true});
        const check = page.getByRole('button', {name:'Check answer',exact:true});
        if (delayed) {
          const loading = page.getByText('Loading saved answer…', {exact:true});
          await loading.waitFor();
          const before = await answer.boundingBox();
          assert.ok(before && await check.isDisabled());
          await answer.fill(firstAnswer);
          savedAnswer.resolve();
          await loading.waitFor({state:'hidden'});
          assert.deepEqual(await answer.boundingBox(), before, 'the editor stays in place while its saved answer loads');
          assert.equal(await answer.inputValue(), firstAnswer);
        }
        if (legacy) {
          await page.getByText('Saved answer', {exact:true}).waitFor();
          assert.equal(await answer.inputValue(), firstAnswer);
        } else await answer.fill(firstAnswer);
        assert.equal(posts.length, 0);
        await check.click();
        if (lostReceipt || legacy) {
          await page.getByText('Couldn’t check this answer. Try again.', {exact:true}).waitFor();
          if (lostReceipt) {
            await reload();
            await tabs.getByRole('button', {name:'Answer',exact:true}).click();
          } else await page.getByRole('button', {name:'Retry check',exact:true}).click();
        } else if (throttled) {
          await page.getByText(/^Too many checks\./).waitFor();
          const retry = page.getByRole('button', {name:'Retry check',exact:true});
          assert.equal(await retry.isDisabled(), true);
          await retry.click();
        }
        await page.getByText(firstGrade.verdict === 'partial' ? 'Partly correct' : 'Try again', {exact:true}).waitFor();
        await page.getByText(firstGrade.feedback, {exact:true}).waitFor();
        assert.equal(await page.getByRole('link', {name:/^(Continue practice|Next problem)$/}).count(), 0);
        assert.equal(await page.getByRole('heading', {name:'Marking notes'}).count(), 0);
        assert.equal(await page.getByRole('link', {name:/mark scheme/i}).count(), 0);
        assert.doesNotMatch(await page.content(), /The pairs \(current, best\) are/);
        assert.equal(posts[0].questionId, id);
        assert.ok(!('assessment' in posts[0]) && !('grade' in posts[0]));
        assert.equal(posts[0].answer, firstAnswer);
        if (lostReceipt) assert.ok(posts.length === 1 || posts.length === 2);
        else assert.equal(posts.length, 2);
        if (posts.length === 2) assert.deepEqual(posts[0], posts[1]);
        if (throttled || delayed) assert.ok(postedAt[1] - postedAt[0] >= 900, 'Retry should respect Retry-After');
        await shot('answer');
        await answer.fill(completeAnswer);
        await page.getByText('Previous check', {exact:true}).waitFor();
        const beforeRevision = posts.length;
        await check.click();
        const receipt = page.getByText('Correct', {exact:true});
        await receipt.waitFor();
        assert.equal(await page.getByText(correctGrade.feedback, {exact:true}).count(), 0);
        assert.equal(posts.length, beforeRevision + 1);
        assert.notEqual(posts.at(-1).attemptId, posts[0].attemptId);
        assert.equal(posts.at(-1).answer, completeAnswer);
        if (delayed) {
          const next = page.getByRole('link', {name:'Next problem',exact:true});
          await next.waitFor();
          const target = new URL(await next.getAttribute('href'), fixture.origin);
          assert.equal(target.pathname, '/practice/next-ticket');
          assert.equal(target.searchParams.get('mode'), 'check');
          assert.notEqual(completed.attemptId, posts.at(-1).attemptId);
        } else await page.getByRole('link', {name:'Continue practice'}).waitFor();
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        const editor = page.getByRole('textbox', {name:'Python editor'});
        await editor.waitFor();
        assert.deepEqual(await editor.locator('.cm-line').allTextContents(), ['']);
        await editor.fill('print(2 * int(input()))');
        await page.getByLabel('Standard input').fill('7');
        await page.getByRole('button', {name:'Run',exact:true}).click();
        await page.getByText('14', {exact:true}).waitFor({timeout:45_000});
        assert.equal(await page.getByRole('button', {name:'Ask about this run'}).isVisible(), true);
        await shot('scratch');
        if (width === 390) {
          // A second visit with an empty device cache must recover the submitted answer from the account.
          await page.evaluate(([account, id]) => localStorage.removeItem('bio-tutor:written:v1:' + encodeURIComponent(account) + ':' + id), [account, id]);
        }
        await reload();
        if (mobile) await tabs.getByRole('button', {name:'Answer',exact:true}).click();
        await receipt.waitFor();
        assert.equal(await answer.inputValue(), completeAnswer);
        if (lostReceipt) {
          // A late retry for an older version must not replace a newer saved completion.
          historical = { ...completed, answer:'An earlier answer', attemptId:randomUUID(), recordedAt:'2020-01-01T00:00:00.000Z' };
          await page.evaluate(([account, id, value]) => localStorage.setItem('bio-tutor:written:v1:' + encodeURIComponent(account) + ':' + id + ':pending-completion', JSON.stringify(value)), [account,id,historical]);
          await Promise.all([reload(), page.waitForResponse(res => res.url().endsWith('/api/text-completions') && res.request().method() === 'POST')]);
          await tabs.getByRole('button', {name:'Answer',exact:true}).click();
          await receipt.waitFor();
          assert.equal(await answer.inputValue(), completeAnswer);
        }
        if (throttled) {
          await answer.fill('A timed-paper draft');
          await check.click();
          await page.getByRole('alert').filter({hasText:'Finish your timed paper first.'}).waitFor();
          assert.equal(await answer.inputValue(), 'A timed-paper draft');
          assert.equal(await receipt.count(), 0);
        }
        await answer.fill('A newer unfinished draft');
        await reload();
        if (mobile) await tabs.getByRole('button', {name:'Answer',exact:true}).click();
        assert.equal(await answer.inputValue(), 'A newer unfinished draft');
        assert.equal(await receipt.count(), 0);
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        assert.equal(await editor.innerText(), 'print(2 * int(input()))');
        assert.equal(await page.getByLabel('Standard input').inputValue(), '7');
        await switchAccount('other-' + account);
        await reload();
        if (mobile) await tabs.getByRole('button', {name:'Answer',exact:true}).click();
        assert.equal(await answer.inputValue(), '');
        assert.equal(await receipt.count(), 0);
        assert.equal(await page.getByText(correctGrade.feedback, {exact:true}).count(), 0);
        await tabs.getByRole('button', {name:mobile ? 'Python' : 'Python scratchpad',exact:true}).click();
        assert.equal((await editor.innerText()).trim(), '');
        assert.equal(await page.getByLabel('Standard input').inputValue(), '');
        await visit('/progress');
        assert.equal(await clock.count(), 0);
      } finally { savedAnswer.resolve(); await context.close(); }
    });
  }
});
