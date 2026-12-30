import assert from 'node:assert/strict';
import test from 'node:test';
import { PracticeAbsence, reminderDelay, practiceSessionGapMs } from '../src/lib/focus/absence.ts';

test('fresh visits and deliberate reference visits do not trigger reminders', () => {
  const session = new PracticeAbsence(0);
  assert.equal(session.leave(2_000, false), false);
  session.returnToPractice(125_000);
  assert.equal(session.leave(210_000, true), false);
  assert.equal(session.canRemind(210_000 + reminderDelay), false);
});

test('a reminder requires sustained absence and stops on return or session expiry', () => {
  const session = new PracticeAbsence(0);
  assert.equal(session.leave(24_000, false), true);
  assert.equal(session.canRemind(24_000 + reminderDelay - 1), false);
  assert.equal(session.canRemind(24_000 + reminderDelay), true);
  session.returnToPractice(24_000 + reminderDelay + 1000);
  assert.equal(session.canRemind(24_000 + reminderDelay + 2000), false);
  assert.equal(session.leave(224_000, false), true);
  assert.equal(practiceSessionGapMs, 10 * 60_000);
  assert.equal(session.canRemind(224_000 + practiceSessionGapMs - 1), true);
  assert.equal(session.canRemind(224_000 + practiceSessionGapMs), false);
  session.returnToPractice(224_000 + practiceSessionGapMs);
  assert.equal(session.leave(225_000 + practiceSessionGapMs, false), false);
});

test('an edited draft qualifies the current session immediately', () => {
  const session = new PracticeAbsence(0);
  session.engaged();
  assert.equal(session.leave(2000, false), true);
  assert.equal(session.canRemind(2000 + reminderDelay), true);
});
