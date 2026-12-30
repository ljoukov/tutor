import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('solves earn stable badges from the first accepted receipt, including after offline sync', async t => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const load = path => vite.ssrLoadModule('/src/lib/' + path + '.ts');
	const { solveMilestones } = await load('progress/solve-milestones');
	const { addAttempt } = await load('progress/model');
	const { questions } = await load('curriculum/index');
	const receipt = (id, minute, passed = true, utcOffsetMinutes = 0) => ({
		questionId: id, attemptId: id + '-' + minute, passed, passedCases: +passed, totalCases: 1,
		recordedAt: new Date(Date.UTC(2026, 11, 1, 23, minute)).toISOString(), utcOffsetMinutes
	});
	const replay = rows => {
		const progress = {};
		for (const row of rows) progress[row.questionId] = addAttempt(progress[row.questionId], row);
		return Object.fromEntries(solveMilestones(progress).map(g => [g.kind, g]));
	};
	const first = receipt('next-ticket', 42);
	const second = receipt('counter-queue', 50);
	const third = receipt('nearest-marked-station', 62, true, -60);
	const rows = [first, receipt('counter-queue', 46, false), second, third, receipt('separated-picks', 64)];
	const actual = replay(rows);
	assert.deepEqual(replay([...rows, first, receipt('next-ticket', 68, false), receipt('counter-queue', 70)]), actual);
	assert.deepEqual(replay(rows.toReversed()), actual);
	assert.equal(actual.solves.count, 4);
	assert.equal(actual.solves.badges[0].attemptId, second.attemptId);
	assert.equal(actual.debug.count, 1);
	assert.equal(actual.debug.badges[0].questionId, second.questionId);
	assert.equal(actual.range.count, 1);
	assert.equal(actual.range.badges[0].attemptId, third.attemptId);
	assert.equal(actual.challenge.count, 2);
	assert.equal(actual.days.count, 2);
	assert.equal(actual.days.badges[0].attemptId, rows.at(-1).attemptId);
	assert.equal(actual.solves.badges[1].earnedAt, undefined);
	assert.equal(replay([receipt('counter-queue', 2, false)]).debug.count, 0);
	assert.equal(Object.values(actual).flatMap(g => g.badges).length, 36);
	const complete = replay(questions.flatMap(({ id }, i) => [
		receipt(id, i * 1440, false), receipt(id, i * 1440 + 1)
	]));
	for (const group of Object.values(complete)) {
		assert.ok(group.badges.every(badge => badge.earnedAt), group.title + ' must be attainable');
		assert.deepEqual(group.badges.map(badge => badge.tier), group.badges.map((_, i) => i + 1));
	}
});
