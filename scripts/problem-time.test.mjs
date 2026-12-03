import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendSpan, summariseProblemDay, sumProblemDays } from '../src/lib/activity/problem-time.ts';

test('problem sessions and short interruptions follow unioned foreground presence across UTC days', () => {
  function measure(spans) {
    const days = new Map();
    for (const [a,b,engaged=true] of spans) appendSpan(days,a,b,engaged);
    return sumProblemDays([...days.values()].map(summariseProblemDay));
  }
  assert.deepEqual(measure([]),{engagedSeconds:0,sessions:0,interruptions:0,interruptionSeconds:0});
  // Two devices returning the same interval in different orders cannot add time.
  assert.deepEqual(measure([[20,40],[0,20],[10,30],[0,20]]),
    {engagedSeconds:40,sessions:1,interruptions:0,interruptionSeconds:0});
  assert.deepEqual(measure([[0,10],[609,619],[1219,1229],[90000,90010]]),
    {engagedSeconds:40,sessions:3,interruptions:1,interruptionSeconds:599});
  assert.deepEqual(measure([[86390,86401],[86406,86410],[86408,86420]]),
    {engagedSeconds:25,sessions:1,interruptions:1,interruptionSeconds:5});
  // Remaining on the problem while idle connects visits; it earns no engaged seconds.
  assert.deepEqual(measure([[0,30],[30,900,false],[900,910]]),
    {engagedSeconds:40,sessions:1,interruptions:0,interruptionSeconds:0});
  // Out-of-order measurements can close a previously apparent gap.
  assert.deepEqual(measure([[0,1],[601,602],[50,555]]),
    {engagedSeconds:507,sessions:1,interruptions:2,interruptionSeconds:95});
});
