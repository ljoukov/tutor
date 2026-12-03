import assert from 'node:assert/strict';
import test from 'node:test';
import { isWrittenCue } from '../src/lib/server/written-cue.ts';

test('written Ask accepts a grounded question and rejects answer-shaped hints', () => {
  const prompt = 'Which five letters occupy positions 63 to 67? My Python slice starts at 63.';
  const answer = 'The answer is cdabc. Block eight occupies positions 57–64.';
  assert.ok(isWrittenCue('Does the position you call 63 use the same indexing as your Python slice?', answer, prompt));
  for (const reveal of ['Could the answer be cdabc?', 'Which letters are at the end of the eighth block?',
    'What comes next? Use block eight.', 'Which block occupies positions 57–64?']) {
    assert.equal(isWrittenCue(reveal, answer, prompt), false, reveal);
  }
});
