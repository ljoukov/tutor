import assert from 'node:assert/strict';
import test from 'node:test';
import { PracticeAbsence, reminderDelay, practiceSessionGapMs } from '../src/lib/focus/absence.ts';

test('incidental switches, fresh visits and deliberate reference visits stay quiet', () => {
  const session = new PracticeAbsence(0);
  session.leave(2_000, false);
  assert.equal(session.returnToPractice(125_000), null);
  session.leave(155_000, false);
  assert.equal(session.returnToPractice(162_000), null);
  session.leave(210_000, true);
  assert.equal(session.canRemind(210_000 + reminderDelay), false);
  assert.equal(session.returnToPractice(210_000 + practiceSessionGapMs), null);
});
test('sustained absences get a bounded check-in; expired sessions resume without a notification', () => {
  const session = new PracticeAbsence(0);
  session.leave(24_000, false);
  assert.equal(session.canRemind(24_000 + reminderDelay - 1), false);
  assert.equal(session.canRemind(24_000 + reminderDelay), true);
  assert.equal(session.returnToPractice(24_000 + reminderDelay + 1000), 'return');
  session.leave(224_000, false);
  assert.equal(session.returnToPractice(400_000), null);
  session.leave(450_000, false);
  assert.equal(practiceSessionGapMs, 10 * 60_000);
  assert.equal(session.canRemind(450_000 + practiceSessionGapMs - 1), true);
  assert.equal(session.canRemind(450_000 + practiceSessionGapMs), false);
  assert.equal(session.returnToPractice(450_000 + practiceSessionGapMs), 'resume');
});
test('three short switches within ten minutes produce one optional check-in', () => {
  const session = new PracticeAbsence(0);
  for (const at of [30_000, 90_000]) {
    session.leave(at, false);
    assert.equal(session.returnToPractice(at + 16_000), null);
  }
  session.leave(160_000, false);
  assert.equal(session.returnToPractice(176_000), 'return');
});
test('an edited draft qualifies the current session immediately', () => {
  const session = new PracticeAbsence(0);
  session.engaged();
  session.leave(2000, false);
  assert.equal(session.returnToPractice(2000 + practiceSessionGapMs), 'resume');
});
