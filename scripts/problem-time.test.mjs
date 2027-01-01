import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendSpan, clipProblemDay, secondsToFirstSolve, screenBreak, summariseProblemDay, sumProblemDays } from '../src/lib/activity/problem-time.ts';

test('leaving full screen ends the sitting even if the break is shorter than a timer sample', () => {
  const spans = new Map();
  appendSpan(spans,86390,86400,true);
  const first = spans.get(0);
  const end = screenBreak(86400000);
  assert.deepEqual(end,{day:0,end:86400});
  first.breaks = [86390,86395,86395,end.end];
  const total = () => sumProblemDays([...spans.values()].map(summariseProblemDay));
  assert.deepEqual(total(),{engagedSeconds:10,sessions:2,interruptions:0,interruptionSeconds:0});
  appendSpan(spans,86403,86410,true);
  assert.deepEqual(total(),{engagedSeconds:17,sessions:3,interruptions:1,interruptionSeconds:3});
  const second = spans.get(1);
  second.breaks = [86410,86411,86415,86420];
  appendSpan(spans,86415,86421,true);
  assert.deepEqual(total(),{engagedSeconds:23,sessions:5,interruptions:2,interruptionSeconds:8});
  assert.equal(summariseProblemDay(clipProblemDay(second,86419000)).sessions,2);
  appendSpan(spans,87021,87025,true);
  second.breaks.push(86421);
  assert.equal(total().sessions,6); // One new sitting even after the normal ten-minute timeout.
});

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

test('first solve uses only active seconds before acceptance, preserving edits and retries in the total', () => {
  const exact = new Map();
  appendSpan(exact, 86390, 86410, true);
  appendSpan(exact, 86410, 86415, false);
  appendSpan(exact, 86415, 86430, true);
  const days = [...exact.values()].map(summariseProblemDay);
  assert.equal(secondsToFirstSolve(days, exact), undefined, 'a failed submission is not a solve');
  assert.equal(secondsToFirstSolve(days, exact, 86400000), 10);
  assert.equal(secondsToFirstSolve(days, exact, 86412500), 20, 'waiting does not earn active seconds');
  assert.equal(secondsToFirstSolve(days, exact, 86416500), 21);
  assert.equal(secondsToFirstSolve(days, exact, 86416501), 22);
  assert.equal(secondsToFirstSolve(days, new Map(), 86416501), undefined, 'missing boundary detail cannot be estimated');
  assert.equal(sumProblemDays(days).engagedSeconds, 35);
});
