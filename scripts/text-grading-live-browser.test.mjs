import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('a student checks, revises and refreshes real model-graded text answers', {
  skip: process.env.BIO_LIVE_TEXT_GRADING !== '1' && 'Enable the subscription-backed grading check explicitly.',
  timeout: 260_000
}, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true, liveGrading: true });
  const { page, context, visit, reload } = await app.session('grading-' + randomUUID());
  try {
    const box = page.getByRole('textbox', { name: 'Your answer' });
    const submit = page.getByRole('button', { name: 'Check answer', exact: true });
    async function enter(answer, expected, label, withheld) {
      await box.fill(answer);
      const checked = page.waitForResponse((response) => response.url().endsWith('/api/text-completions')
        && response.request().method() === 'POST', { timeout: 95_000 });
      await submit.click();
      const { completion, error } = await (await checked).json();
      assert.equal(completion?.grade?.verdict, expected, JSON.stringify({ grade: completion?.grade, error }));
      const result = page.getByRole('status').filter({ has: page.getByText(label, { exact: true }) });
      await result.waitFor();
      const feedback = await result.innerText();
      if (withheld) {
        assert.doesNotMatch(feedback, withheld);
        assert.match(completion.grade.feedback, /\?$/u);
      }
      t.diagnostic(label + ' — ' + completion.grade.feedback);
    }
    await visit('/text/foundation-group-trace');
    assert.equal(await submit.isDisabled(), true);
    await enter('One A, then two Bs, then one C. I stopped there because the group changing is what makes me write a pair.',
      'partial', 'Partly correct', /2\s*D|two\s+Ds/iu);
    await enter('From left to right I get (1, A), (2, B), (1, C), (2, D).', 'correct', 'Correct');
    await reload();
    await page.getByText('Correct', { exact: true }).waitFor();
    assert.match(await box.inputValue(), /\(2, D\)/u);
    await visit('/text/foundation-rounding-trace');
    await enter('I got 40 both ways. Rounding at the end always gives the same total as rounding each time.',
      'incorrect', 'Try again', /\b(?:13|14|15|fourteen|fifteen)\b/iu);
  } finally {
    await context.close();
  }
});
