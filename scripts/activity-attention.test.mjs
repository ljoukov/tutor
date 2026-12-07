import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeEditMs, idleMs, sessionGapMs, modeAt, segments } from '../src/lib/activity/attention.ts';
import { actionSignal, noteAnswerEdit, runOutcome } from '../src/lib/activity/events.ts';

const start = 1_800_000_000_000;
const state = { focused:true, leader:true, paused:false, lastAction:start, lastEdit:start, surface:'editor' };

test('editing an answer records text and inserted and removed character counts', (t) => {
  const target = new EventTarget();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: target });
  t.after(() => { if (original) Object.defineProperty(globalThis, 'window', original); else delete globalThis.window; });
  const received = [];
  target.addEventListener(actionSignal, (event) => received.push(event.detail));
  noteAnswerEdit('12 leaves', '30 leaves');
  noteAnswerEdit('30 leaves', '30 leaves');
  assert.deepEqual(received, [{ kind: 'answerEdit', operations: 1, inserted: 2, deleted: 2, snapshot: { text: '30 leaves' } }]);
});

test('editor input, quiet focus and idle time are mutually exclusive', () => {
  assert.deepEqual(segments(start,start+8_000,state),[
    {from:start,to:start+activeEditMs,mode:'editing'},
    {from:start+activeEditMs,to:start+8_000,mode:'thinking'}
  ]);
  assert.equal(modeAt(start+idleMs,state),'idle');
  assert.equal(modeAt(start+sessionGapMs,state),undefined);
  assert.equal(modeAt(start+8_000,{...state,surface:'ask'}),'ask');
  assert.equal(modeAt(start+8_000,{...state,surface:'reading'}),'reading');
});
test('focus switches, explicit breaks and browser suspension preserve limits', () => {
  assert.equal(modeAt(start,{...state,focused:false}),'away');
  assert.equal(modeAt(start,{...state,paused:true,focused:false}),'break');
  assert.deepEqual(segments(start,start+5_000,{...state,leader:false}),[]);
  assert.deepEqual(segments(start,start+60_000,state),[]);
  const away = segments(start,start+2*sessionGapMs,{...state,focused:false});
  assert.equal(away.reduce((ms,s)=>ms+s.to-s.from,0),sessionGapMs);
  assert.ok(away.every((s)=>s.mode==='away'));
});
test('runner outcomes transmit no code, error messages or testcase details', () => {
  const one=(status,stderr='')=>[{status,stderr}];
  assert.equal(runOutcome(one('wrong-answer')),'wrong-answer');
  assert.equal(runOutcome(one('wrong-answer'),false),'passed');
  assert.equal(runOutcome(one('timeout')),'timeout');
  assert.equal(runOutcome(one('error','  if private_value\nSyntaxError: missing colon')),'syntax-error');
  assert.equal(runOutcome(one('error','ValueError: confidential answer')),'runtime-error');
});
test('an observed foreground problem remains idle after thirty minutes without inventing a departure', () => {
  const from = start + sessionGapMs + 90_000;
  assert.deepEqual(segments(from,from+1_000,state,true),[{from,to:from+1_000,mode:'idle'}]);
  assert.deepEqual(segments(from,from+60_000,state,true),[]);
  assert.deepEqual(segments(from,from+1_000,{...state,focused:false},true),[]);
  assert.deepEqual(segments(from,from+1_000,{...state,paused:true},true),[]);
  assert.deepEqual(segments(from,from+1_000,state,false),[]);
});
