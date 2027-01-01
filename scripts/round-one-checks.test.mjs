import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, addAttempt, findQuestion, submissionCases, codingDifficultyRating, roundProgress, mixedCheck;
const start = Date.parse('2026-12-01T09:00:00Z');
const day = 86_400_000;

before(async () => {
	server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	const load = name => server.ssrLoadModule('/src/lib/' + name + '.ts');
	({ addAttempt } = await load('progress/model'));
	({ findQuestion } = await load('curriculum/index'));
	({ submissionCases } = await load('python/submission-cases'));
	({ codingDifficultyRating } = await load('curriculum/difficulty'));
	({ roundProgress, mixedCheck } = await load('progress/round-one'));
});
after(() => server.close());

function solve(questionId, elapsed = 0, overrides = {}) {
	const totalCases = submissionCases(findQuestion(questionId)).length;
	return {
		questionId, attemptId: questionId + elapsed, recordedAt: new Date(start + elapsed).toISOString(),
		passed: true, passedCases: totalCases, totalCases, assessment: { mode: 'check', assistance: 'none' }, ...overrides
	};
}

function replay(attempts, elapsed = 8 * day, opened = []) {
	const progress = {};
	for (const item of attempts) progress[item.questionId] = addAttempt(progress[item.questionId], item);
	const { topics } = roundProgress(progress, new Date(start + elapsed), opened);
	const techniques = topics.flatMap(topic => topic.techniques);
	return { topics, mixed: mixedCheck(topics, progress), technique: id => techniques.find(item => item.id === id) };
}

const score = id => codingDifficultyRating(id).score;

test('a new context uses the nearest fresh rating after a full day and waits for review after transfer', () => {
	const first = solve('bank-snack-counter');
	assert.equal(replay([first], day - 1).technique('2.08b').nextCheck, undefined);
	const ready = replay([first], day);
	assert.equal(ready.technique('2.08b').reviewDue, false);
	assert.equal(ready.technique('2.08b').nextCheck, 'bank-water-ration');
	assert.equal(ready.mixed.href, '/practice/bank-water-ration?mode=transfer');
	assert.equal(score(ready.mixed.id), 1300);

	const second = solve(ready.mixed.id, day);
	const waiting = replay([first, second], 8 * day - 1).technique('2.08b');
	assert.equal(waiting.stage, 'transfer');
	assert.equal(waiting.nextCheck, undefined);
	const due = replay([first, second]).technique('2.08b');
	assert.equal(due.reviewDue, true);
	assert.equal(score(due.nextCheck), 1500);
});

test('mixed checks favour a suitable challenge when easier reviews are due', () => {
	const gaps = solve('gaps-between-readings');
	const twoDue = replay([gaps, solve('bank-snack-counter', day)]);
	assert.equal(twoDue.technique('1.07b').nextCheck, 'last-two-digits');
	assert.equal(twoDue.technique('1.07b').reviewDue, true);
	assert.equal(twoDue.mixed.id, 'bank-water-ration');

	const recent = solve('lc-902-digit-set', 8 * day);
	const today = replay([gaps, recent]);
	assert.equal(today.technique('1.07b').nextCheck, 'adjacent-colours');
	assert.equal(today.technique('1.07b').reviewDue, true);
	assert.ok(score(today.mixed.id) >= 1300);
	const tomorrow = replay([gaps, recent], 9 * day);
	assert.equal(score(tomorrow.mixed.id), 1600);
	assert.match(tomorrow.mixed.href, /\?mode=transfer$/);
});

test('fresh, assisted and unverifiable work cannot open higher checks or raise the starting level', () => {
	const id = 'lc-902-digit-set';
	for (const attempts of [
		[], [solve('bank-reservoir-readings'), solve('bank-two-departures')],
		[solve(id, 0, { assessment: { mode: 'check', assistance: 'used' } })],
		[solve(id, 0, { totalCases: 1, passedCases: 1 })], [solve(id, 9 * day)]
	]) {
		const { topics, mixed } = replay(attempts);
		assert.ok(score(mixed.id) <= 1000);
		for (const topic of topics) {
			assert.equal(topic.solo, 0);
			for (const item of topic.techniques) if (item.nextCheck) assert.ok(score(item.nextCheck) <= 1000);
		}
	}
});

test('large jumps require local evidence and the nearest check respects seen families and reserved papers', () => {
	const strong = solve('beacon-differences');
	const { topics, technique } = replay([strong]);
	assert.ok(topics.some(topic => topic.solo));
	for (const topic of topics.filter(topic => !topic.solo)) {
		for (const item of topic.techniques) if (item.nextCheck) assert.ok(score(item.nextCheck) <= 1400);
	}
	assert.equal(technique('1.04a').nextCheck, undefined);
	assert.equal(replay([strong], 8 * day, [2018]).technique('1.04a').nextCheck, 'repayment-rounding');
	// Display bracelets shares the same family. The next distinct check is too high.
	assert.equal(replay([solve('bead-rings')]).technique('2.07c').nextCheck, undefined);
});
