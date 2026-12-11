import assert from 'node:assert/strict';
import test from 'node:test';
import { addAttempt } from '../src/lib/progress/model.ts';
import { calculateActivity, localDay, nextSolveMilestone, solveCelebration, submissionXp } from '../src/lib/progress/activity.ts';

function attempt(questionId, recordedAt, { passed = true, offset = 0 } = {}) {
	return {
		questionId, attemptId: crypto.randomUUID(), recordedAt, utcOffsetMinutes: offset,
		passed, totalCases: 2, passedCases: passed ? 2 : 1
	};
}

function record(progress, event) {
	progress[event.questionId] = addAttempt(progress[event.questionId], event);
}

function dayWith(progress, date, count) {
	for (let i = 0; i < count; i++) record(progress, attempt(date + '-' + i, date + 'T12:00:00.000Z'));
}

test('only first accepted submissions score, with one bonus at exactly three', () => {
	const progress = {};
	const today = '2026-12-03';
	const now = today + 'T12:00:00.000Z';
	record(progress, attempt('A', now, { passed: false }));
	assert.equal(calculateActivity(progress, today).points, 0);
	const milestones = [];
	for (const question of ['A', 'B', 'C', 'D']) {
		const submission = attempt(question, now);
		const milestone = nextSolveMilestone(calculateActivity(progress, today));
		record(progress, submission);
		const activity = calculateActivity(progress, today);
		milestones.push(solveCelebration(submission.attemptId, question, activity, milestone).milestone);
		record(progress, submission);
		record(progress, attempt(question, now));
		assert.equal(calculateActivity(progress, today).todaySolved, milestones.length);
	}
	assert.deepEqual(milestones, ['solve', 'solve', 'bonus', 'solve']);
	const activity = calculateActivity(progress, today);
	assert.equal(activity.points, 5);
	assert.equal(activity.bonusPoints, 1);
	assert.equal(activity.dailyStreak, 1);
	assert.equal(activity.weeklyStreak, 1);
	record(progress, attempt('D', '2026-12-04T12:00:00.000Z'));
	assert.equal(calculateActivity(progress, '2026-12-04').todaySolved, 0);
	assert.equal(calculateActivity(progress, '2026-12-04').todayQualified, false);
});

test('an offline first solve arriving later moves the credit to the actual date', () => {
	const progress = {};
	dayWith(progress, '2026-11-30', 2);
	const earlier = attempt('separate', '2026-11-29T21:00:00.000Z');
	const later = attempt('separate', '2026-11-30T21:00:00.000Z');
	record(progress, later);
	assert.equal(calculateActivity(progress, '2026-11-30').points, 4);
	record(progress, earlier);
	record(progress, attempt('separate', '2026-11-30T22:00:00.000Z', { passed: false }));
	assert.equal(calculateActivity(progress, '2026-11-30').points, 3);
	assert.equal(calculateActivity(progress, '2026-11-30').todaySolved, 2);
	assert.equal(progress.separate.firstSolved.attemptId, earlier.attemptId);
	const otherOrder = [earlier, later].reduce((previous, event) => addAttempt(previous, event), undefined);
	assert.deepEqual(otherOrder.firstSolved, progress.separate.firstSolved);
});

test('daily streak carries through an unfinished day and resets after a missed day', () => {
	const progress = {};
	dayWith(progress, '2026-12-31', 2);
	dayWith(progress, '2027-01-01', 2);
	dayWith(progress, '2027-01-02', 1);
	assert.equal(calculateActivity(progress, '2027-01-02').dailyStreak, 3);
	assert.equal(calculateActivity(progress, '2027-01-03').dailyStreak, 3);
	assert.equal(nextSolveMilestone(calculateActivity(progress, '2027-01-03')), 'streak');
	record(progress, attempt('failed', '2027-01-03T12:00:00.000Z', { passed: false }));
	assert.equal(calculateActivity(progress, '2027-01-03').todayQualified, false);
	assert.equal(calculateActivity(progress, '2027-01-04').dailyStreak, 0);
	dayWith(progress, '2027-01-04', 1);
	assert.equal(calculateActivity(progress, '2027-01-04').dailyStreak, 1);
});

test('incident credit bridges a missed day without changing solves or XP', () => {
	const progress = {};
	dayWith(progress, '2026-12-04', 2);
	dayWith(progress, '2026-12-06', 1);
	const today = '2026-12-06';
	const credits = ['2026-12-05', '2026-12-05', '2026-11-31', '2026-12-07'];
	const activity = calculateActivity(progress, today, credits);
	assert.equal(activity.dailyStreak, 3);
	assert.equal(activity.weeklyStreak, 1);
	assert.equal(activity.points, 3);
	assert.equal(activity.todaySolved, 1);
	assert.equal(activity.bonusPoints, 0);
	assert.deepEqual(activity.week[5], { date: '2026-12-05', solved: 0, practised: false, credited: true });
	assert.equal(calculateActivity({}, today, ['2026-12-05']).weeklyStreak, 1);
	assert.equal(calculateActivity({}, today, ['2026-11-31', '2026-12-07']).weeklyStreak, 0);
	dayWith(progress, '2026-12-05', 2);
	assert.deepEqual(calculateActivity(progress, today, credits).week[5], { date: '2026-12-05', solved: 2, practised: true, credited: false });
});

test('only accepted unassisted checks retain independent evidence, including offline arrivals', () => {
	const early = { ...attempt('ticket', '2026-11-30T14:00:00.000Z'), assessment: { mode: 'check', assistance: 'none' } };
	const late = { ...attempt('ticket', '2026-12-01T14:00:00.000Z'), assessment: { mode: 'check', assistance: 'none' } };
	const helped = { ...attempt('ticket', '2026-12-02T14:00:00.000Z'), assessment: { mode: 'check', assistance: 'used' } };
	const ordinary = attempt('ticket', '2026-12-03T14:00:00.000Z');
	const failed = { ...attempt('ticket', '2026-12-04T14:00:00.000Z', { passed: false }), assessment: early.assessment };
	const practice = [helped, ordinary, failed].reduce(addAttempt, undefined);
	assert.equal(practice.firstIndependent, undefined);
	const record = [late, early].reduce(addAttempt, practice);
	assert.deepEqual(record.firstIndependent, early);
	assert.deepEqual(record.lastIndependent, late);
	assert.equal(record.latest.attemptId, failed.attemptId);
});

test('week streak advances on qualifying days only and permits the current week to finish', () => {
	const progress = {};
	dayWith(progress, '2026-03-01', 2); // Sunday
	dayWith(progress, '2026-03-02', 3); // Monday
	dayWith(progress, '2026-03-03', 4);
	dayWith(progress, '2026-03-09', 1);
	const sunday = calculateActivity(progress, '2026-03-15');
	assert.equal(sunday.weeklyStreak, 3);
	assert.equal(sunday.bonusPoints, 2);
	assert.deepEqual(sunday.week.map((day) => day.solved), [1, 0, 0, 0, 0, 0, 0]);
	assert.equal(sunday.week[0].date, '2026-03-09');
	assert.equal(sunday.week.at(-1).date, '2026-03-15');
	assert.equal(calculateActivity(progress, '2026-03-16').weeklyStreak, 3);
	assert.equal(calculateActivity(progress, '2026-03-23').weeklyStreak, 0);
});

test('stamp the local submission date even when the device changes zone or daylight saving ends', () => {
	const progress = {};
	record(progress, attempt('east', '2026-10-24T23:45:00.000Z', { offset: 60 }));
	record(progress, attempt('london', '2026-10-25T23:45:00.000Z', { offset: 0 }));
	record(progress, attempt('west', '2026-10-26T06:45:00.000Z', { offset: -420 }));
	const activity = calculateActivity(progress, '2026-10-25');
	assert.equal(activity.todaySolved, 3);
	assert.equal(activity.points, 4);
	assert.equal(activity.dailyStreak, 1);
});

test('saved summaries from earlier versions still count without a recorded device offset', () => {
	const passed = attempt('legacy', '2026-10-25T22:00:00.000Z');
	delete passed.utcOffsetMinutes;
	const latest = attempt('legacy', '2026-10-27T12:00:00.000Z', { passed: false });
	const progress = { legacy: { attempts: 2, solved: true, best: passed, latest } };
	const today = localDay(new Date(passed.recordedAt));
	assert.equal(calculateActivity(progress, today).todaySolved, 1);
	record(progress, latest);
	record(progress, attempt('legacy', '2026-10-28T12:00:00.000Z'));
	assert.equal(progress.legacy.firstSolved.attemptId, passed.attemptId);
	assert.equal(calculateActivity(progress, today).points, 1);
});
test('the receipt waits for a first solve, explains a repeat, and locates the third solve chronologically', () => {
	const accepted = (id, time) => ({ attemptId: id, questionId: id, recordedAt: `2026-12-11T${time}:00Z`,
		passed: true, passedCases: 7, totalCases: 7, utcOffsetMinutes: 0 });
	const first = accepted('two-baskets', '09:03');
	const repeat = { ...first, attemptId: 'two-baskets-repeat', recordedAt: '2026-12-11T10:30:00Z' };
	const third = accepted('display-reading', '09:20');
	const attempts = [first, accepted('next-ticket', '09:06'), third, accepted('vote-cards', '09:22')];
	const progress = Object.fromEntries(attempts.map((attempt) => [attempt.questionId, addAttempt(undefined, attempt)]));
	assert.deepEqual(submissionXp({}, first), { status: 'pending' });
	assert.deepEqual(submissionXp(progress, repeat), { status: 'repeat' });
	assert.equal(submissionXp(progress, first).reward.milestone, 'solve');
	assert.equal(submissionXp(progress, third).reward.milestone, 'bonus');
	assert.equal(submissionXp(progress, attempts.at(-1)).reward.milestone, 'solve');
});
