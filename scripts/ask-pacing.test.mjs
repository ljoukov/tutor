import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, askPacing, addAttempt, findQuestion, submissionCases;
const day = 86_400_000;
const now = new Date('2026-12-15T12:00:00Z');

before(async () => {
	server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	const load = name => server.ssrLoadModule('/src/lib/' + name + '.ts');
	({ askPacing } = await load('server/ask-pacing'));
	({ addAttempt } = await load('progress/model'));
	({ findQuestion } = await load('curriculum/index'));
	({ submissionCases } = await load('python/submission-cases'));
});
after(() => server.close());

function solve(questionId, daysAgo = 1, override = {}) {
	const totalCases = submissionCases(findQuestion(questionId)).length;
	return {
		questionId, attemptId: questionId + daysAgo, recordedAt: new Date(now.getTime() - daysAgo * day).toISOString(),
		passed: true, passedCases: totalCases, totalCases, assessment: { mode: 'check', assistance: 'none' }, ...override
	};
}

function pace(attempts, subject, reserved = []) {
	const progress = {};
	for (const a of attempts) progress[a.questionId] = addAttempt(progress[a.questionId], a);
	return askPacing(progress, subject, now, new Set(reserved));
}

test('little evidence, guided solves and stepping stones start with a concrete example', () => {
	const work = ['next-ticket', 'score-after-each-round', 'two-baskets', 'longest-run', 'stone-removals',
		'lc-70-climbing-stairs', 'signal-forks', 'next-room-layer'].map(id => solve(id));
	for (const id of ['fewest-corridors', 'roll-call-cards']) {
		work.push(solve(id, 3, { assessment: { mode: 'check', assistance: 'used' } }));
	}
	for (const subject of [undefined, 'borrowed-pass', 'branch-sensors', 'reason-route-log']) {
		assert.equal(pace([], subject), 'concrete');
		assert.equal(pace(work, subject), 'concrete');
	}
});

test('transfer shortens coaching in the relevant technique, not across the whole curriculum', () => {
	const work = [solve('roll-call-cards', 4), solve('three-blue-flags', 3),
		solve('gaps-between-readings'), solve('bank-museum-drawer'), solve('display-bracelets'), solve('shortest-checkout')];
	assert.equal(pace(work, 'bank-signal-patterns'), 'concise');
	assert.equal(pace(work, 'paper-2024-q3c'), 'concise');
	assert.equal(pace(work, 'limited-run-rank'), 'balanced', 'ranking uses an additional technique');
	assert.equal(pace(work, 'branch-sensors'), 'balanced');
	assert.equal(pace(work, 'borrowed-pass'), 'balanced');
	assert.equal(pace(work, 'reason-route-log'), 'balanced');
	assert.equal(pace(work, undefined), 'balanced');
	assert.equal(pace(work, 'roll-call-cards'), 'balanced', 'a review cannot supply its own transfer evidence');
});

test('one check is local evidence, and two direct practice families can support it', () => {
	const work = [solve('lc-902-digit-set')];
	assert.equal(pace(work, 'bank-count-stock-labels'), 'balanced');
	assert.equal(pace(work, 'bank-repair-benches'), 'concrete');
	assert.equal(pace(work, undefined), 'concrete');
	work.push(solve('bank-snack-counter', 3, { assessment: undefined }));
	assert.equal(pace(work, 'bank-repair-benches'), 'concrete');
	work.push(solve('bank-water-ration', 2, { assessment: undefined }));
	assert.equal(pace(work, 'bank-repair-benches'), 'balanced');
});

test('retries, close variants and same-day solves never establish transfer', () => {
	const first = solve('fewest-corridors', 4);
	const retries = [first, solve('fewest-corridors', 3), solve('night-bus', 2)];
	assert.equal(pace(retries, 'borrowed-pass'), 'balanced');
	assert.equal(pace(retries, undefined), 'concrete');
	assert.equal(pace(retries, 'fewest-corridors'), 'concrete', 'excluding the first solve must not promote its replay');
	const work = [solve('shortest-checkout', 2)];
	assert.equal(pace([...work, solve('bank-snack-counter', 1.01)], 'bank-repair-benches'), 'balanced');
	assert.equal(pace([...work, solve('bank-snack-counter', 1)], 'bank-repair-benches'), 'concise');
});

test('current, reserved, future and unverifiable work cannot make the explanation shorter', () => {
	const first = solve('gaps-between-readings', 4);
	const work = [first, solve('adjacent-colours')];
	assert.equal(pace([first], first.questionId), 'concrete');
	assert.equal(pace(work, 'last-two-digits'), 'concise');
	assert.equal(pace(work, 'last-two-digits', [2017]), 'balanced');
	assert.equal(pace(work, 'adjacent-colours', [2017]), 'concrete');
	for (const unsupported of [
		solve('adjacent-colours', -1), solve('adjacent-colours', 1, { passedCases: 1, totalCases: 1 }),
		solve('adjacent-colours', 1, { passed: false, passedCases: 0 })
	]) assert.equal(pace([first, unsupported], 'last-two-digits'), 'balanced');
});
