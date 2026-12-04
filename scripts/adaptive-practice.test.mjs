import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, addAttempt, adaptiveExercise, exercisesForSkill, skillById, chooseExerciseForSkill, chooseNextExercise, practiceOptions, summarizeSkills, questions;
let progressOverview;
const now = new Date('2026-12-04T10:00:00.000Z');
const firstDay = '2026-12-03T09:00:00.000Z';
const secondDay = '2026-12-04T09:00:00.000Z';

before(async () => {
	server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	({ addAttempt } = await server.ssrLoadModule('/src/lib/progress/model.ts'));
	({ adaptiveExercise, exercisesForSkill, skillById } = await server.ssrLoadModule('/src/lib/curriculum/skills.ts'));
	({ chooseExerciseForSkill, chooseNextExercise, practiceOptions } = await server.ssrLoadModule('/src/lib/curriculum/next-exercise.ts'));
	({ summarizeSkills } = await server.ssrLoadModule('/src/lib/progress/skill-progress.ts'));
	({ progressOverview } = await server.ssrLoadModule('/src/lib/progress/overview.ts'));
	({ questions } = await server.ssrLoadModule('/src/lib/curriculum/index.ts'));
});

after(async () => server?.close());

function attempt(questionId, { passed = true, mode, assistance = 'none', recordedAt = firstDay, utcOffsetMinutes = 0 } = {}) {
	return { questionId, attemptId: questionId + recordedAt, passed, passedCases: passed ? 5 : 2, totalCases: 5,
		recordedAt, utcOffsetMinutes, ...(mode && { assessment: { mode, assistance } }) };
}

function records(...attempts) {
	const progress = {};
	for (const item of attempts) progress[item.questionId] = addAttempt(progress[item.questionId], item);
	return progress;
}

function skill(progress, id, asOf = now) {
	return summarizeSkills(progress, asOf).find((entry) => entry.id === id);
}

test('a fresh check advances immediately, a struggle opens a worked example or a smaller problem', () => {
	const start = chooseNextExercise({}, null, undefined, now);
	assert.equal(start.question.id, 'next-ticket');
	assert.equal(start.kind, 'check');
	assert.match(start.href, /[?&]mode=check$/);

	const pass = attempt(start.question.id, { mode: 'check' });
	const next = chooseNextExercise(records(pass), null, pass, now);
	assert.equal(next.kind, 'application');
	assert.equal(next.skillId, start.skillId);
	assert.notEqual(next.question.id, start.question.id);

	const fail = attempt(start.question.id, { mode: 'check', passed: false });
	const repair = chooseNextExercise(records(fail), null, fail, now);
	assert.equal(repair.kind, 'repair');
	assert.equal(repair.question.id, 'display-reading');
	assert.equal(repair.workedExampleHref, '/curriculum?topic=scan-input#worked-example');
	const smaller = attempt(repair.question.id, { recordedAt: secondDay });
	const again = chooseNextExercise(records(fail, smaller), null, smaller, now);
	assert.equal(again.kind, 'check');
	assert.equal(again.skillId, start.skillId);
	assert.notEqual(again.question.id, start.question.id);
});

test('successful attempts record confidence only after independent checks and a later transfer', () => {
	const check = attempt('fewest-corridors', { mode: 'check' });
	const transfer = (recordedAt, assistance = 'none') =>
		attempt('bag-of-letters-route', { mode: 'transfer', recordedAt, assistance });
	const progress = (recordedAt, assistance) => records(check, transfer(recordedAt, assistance));
	assert.equal(skill(records(attempt('fewest-corridors')), 'shortest-routes').status, 'ready');
	assert.equal(skill(progress('2026-12-03T23:58:00.000Z'), 'shortest-routes').stage, 'solo');
	assert.equal(skill(progress(secondDay, 'used'), 'shortest-routes').stage, 'solo');
	const completed = skill(progress(secondDay), 'shortest-routes');
	assert.equal(completed.stage, 'transfer');
	assert.equal(completed.status, 'independent');
	assert.equal(completed.dueAt, '2026-12-11T00:00:00.000Z');

	const failedLater = attempt('bag-of-letters-route', { mode: 'transfer', passed: false, recordedAt: '2026-12-04T09:30:00.000Z' });
	assert.equal(skill(records(check, transfer(secondDay), failedLater), 'shortest-routes').status, 'independent');
	assert.equal(skill(records(transfer(secondDay)), 'shortest-routes').stage, 'covered');
	assert.equal(skill(records(attempt('fewest-corridors', { mode: 'check', assistance: 'used' }), transfer(secondDay)), 'shortest-routes').stage, 'covered');
});

test('the progress overview credits accepted problems and recognises independent evidence separately', () => {
	const fresh = progressOverview({}, now);
	assert.equal(fresh.total, 15);
	assert.deepEqual(fresh.tracks.map(({ skills }) => skills.length), [4, 5, 6]);
	assert.deepEqual([fresh.solved, fresh.covered, fresh.solo, fresh.transfer], [0, 0, 0, 0]);
	assert.ok(fresh.achievements.every(({ earned }) => !earned));

	const progress = records(
		attempt('longest-run'),
		attempt('longest-run', { recordedAt: secondDay }),
		attempt('packing-trays', { mode: 'check', assistance: 'used' }),
		attempt('next-ticket', { mode: 'check' }),
		attempt('shortened-labels', { passed: false }),
		attempt('jump-corridor'),
		attempt('fewest-corridors', { mode: 'check' }),
		attempt('bag-of-letters-route', { mode: 'transfer', recordedAt: secondDay }),
		attempt('two-stamps'),
		attempt('removed-exercise')
	);
	const overview = progressOverview(progress, now);
	assert.deepEqual([overview.solved, overview.covered, overview.solo, overview.transfer], [7, 4, 2, 1]);
	assert.deepEqual(overview.tracks.map(({ covered }) => covered), [2, 0, 2]);
	assert.deepEqual(overview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'solo', 'transfer']);
	assert.equal(skill(progress, 'scan-input').stage, 'solo');
	assert.equal(skill(progress, 'integer-rules').stage, 'covered');
	assert.equal(skill(progress, 'digits-and-symbols').stage, 'unstarted');
	assert.equal(skill(progress, 'digits-and-symbols').attempted, true);
	assert.equal(skill(records(attempt('jump-corridor')), 'shortest-routes').stage, 'covered');
});

test('covering a question type and all core topics earns distinct achievements', () => {
	const fresh = progressOverview({}, now);
	const firstTrack = records(...fresh.tracks[0].skills.map(({ id }) => attempt(exercisesForSkill(id)[0].id)));
	const firstTrackOverview = progressOverview(firstTrack, now);
	assert.equal(firstTrackOverview.tracks[0].covered, 4);
	assert.deepEqual(firstTrackOverview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'full-track']);
	const all = records(...fresh.tracks.flatMap(({ skills }) => skills.map(({ id }) => attempt(exercisesForSkill(id)[0].id))));
	const allOverview = progressOverview(all, now);
	assert.equal(allOverview.covered, allOverview.total);
	assert.deepEqual(allOverview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'full-track', 'all-topics']);
});

test('a later mixed check hides the intended skill and uses a different context', () => {
	const check = attempt('fewest-corridors', { mode: 'check' });
	const other = attempt('square-flooring', { recordedAt: secondDay });
	const progress = records(check, other);
	const next = chooseNextExercise(progress, null, other, now);
	assert.equal(next.kind, 'transfer');
	assert.equal(next.href, '/practice/' + next.question.id + '?mode=transfer');
	assert.notEqual(adaptiveExercise(next.question.id).context, adaptiveExercise(check.questionId).context);
	assert.doesNotMatch(next.reason, /shortest|breadth|queue|path/i);
	assert.notEqual(chooseExerciseForSkill('shortest-routes', progress, now).kind, 'transfer');
	const earlier = chooseNextExercise(records(check), null, check, new Date(firstDay));
	assert.notEqual(earlier.kind, 'transfer');
});

test('a same-method later attempt in the original context is insufficient for transfer', () => {
	const original = questions.find(({ id }) => id === 'fewest-corridors');
	const duplicateId = 'corridor-variant';
	questions.push({ ...original, id: duplicateId,
		adaptive: { ...adaptiveExercise(original.id), role: 'transfer' } });
	try {
		const check = attempt(original.id, { mode: 'check' });
		const transfer = attempt(duplicateId, { mode: 'transfer', recordedAt: secondDay });
		assert.equal(skill(records(check, transfer), 'shortest-routes').status, 'ready');
		assert.equal(skill(records(check, transfer), 'shortest-routes').stage, 'solo');
	} finally { questions.pop(); }
});

test('a later unsuccessful check routes through a smaller task and back to a fresh check', () => {
	const initial = attempt('fewest-corridors', { mode: 'check' });
	const independent = attempt('bag-of-letters-route', { mode: 'transfer', recordedAt: secondDay });
	const failed = attempt('sealed-jugs', { mode: 'transfer', passed: false, recordedAt: '2026-12-11T09:00:00.000Z' });
	const reviewDay = new Date('2026-12-11T12:00:00.000Z');
	const repair = chooseNextExercise(records(initial, independent, failed), null, failed, reviewDay);
	assert.equal(repair.kind, 'repair');
	assert.equal(repair.skillId, 'shortest-routes');
	const smaller = attempt(repair.question.id, { recordedAt: '2026-12-11T10:00:00.000Z' });
	const progress = records(initial, independent, failed, smaller);
	const next = chooseNextExercise(progress, null, smaller, reviewDay);
	assert.equal(next.kind, 'check');
	assert.equal(next.skillId, 'shortest-routes');
	assert.notEqual(next.question.id, initial.questionId);
	assert.equal(skill(progress, 'shortest-routes', reviewDay).status, 'independent');
});

test('accepted coding moves beyond basics despite a saved assistance marker', () => {
	const solved = (id, minutes, options = {}) => attempt(id, { recordedAt: `2026-12-03T10:0${minutes}:00.000Z`, ...options });
	const ticket = solved('next-ticket', 0, { mode: 'check' });
	const run = solved('longest-run', 1);
	const reading = solved('display-reading', 2);
	const baskets = solved('two-baskets', 3);
	const trays = solved('packing-trays', 4, { mode: 'check', assistance: 'used' });
	const inSession = new Date('2026-12-03T10:10:00.000Z');
	const afterRun = chooseNextExercise(records(ticket, run), null, run, inSession);
	assert.equal(afterRun.kind, 'application');
	assert.equal(afterRun.question.difficulty, 'Stretch');
	const progress = records(ticket, run, reading, baskets, trays);
	const suggested = practiceOptions(progress, trays, inSession);
	assert.ok(suggested.every((option) => (option.kind === 'application' && option.question.difficulty === 'Stretch') ||
		(option.kind === 'check' && skillById(option.skillId).track === 2)));
	assert.ok(suggested.some(({ question }) => question.id === 'counter-queue'));
	assert.equal(skill(progress, 'integer-rules', inSession).status, 'ready');
	const outdated = { basedOnAttemptId: trays.attemptId, questionId: 'two-even-piles', reason: 'Try a smaller problem first.' };
	const next = chooseNextExercise(progress, outdated, trays, inSession);
	assert.equal(next.question.id, suggested[0].question.id);
	assert.doesNotMatch(next.reason, /smaller|easier/);
});

test('the default clean path reaches each track and its first Stretch within nine exercises', () => {
	const progress = {};
	const selected = [];
	let latest;
	for (let minute = 0; minute < 9; minute++) {
		const choice = chooseNextExercise(progress, null, latest, new Date('2026-12-03T10:10:00.000Z'));
		const mode = choice.kind === 'check' ? 'check' : undefined;
		latest = attempt(choice.question.id, { mode, recordedAt: `2026-12-03T10:0${minute}:00.000Z` });
		progress[latest.questionId] = addAttempt(progress[latest.questionId], latest);
		selected.push([skillById(choice.skillId).track, choice.question.difficulty]);
	}
	assert.deepEqual(selected, [1, 2, 3].flatMap((track) => [[track, 'Core'], [track, 'Core'], [track, 'Stretch']]));
	for (const id of ['cut-and-deal', 'cf-520b-two-buttons']) {
		const accepted = attempt(id);
		const next = chooseNextExercise(records(accepted), null, accepted, now);
		assert.equal(next.kind, 'application');
		assert.equal(next.question.difficulty, 'Stretch');
		assert.equal(next.skillId, adaptiveExercise(id).skillId);
	}
});

test('solving an archive problem counts as topic practice and sets an appropriate difficulty floor', () => {
	const advanced = attempt('jump-corridor');
	const progress = records(advanced);
	assert.equal(adaptiveExercise(advanced.questionId), undefined);
	assert.equal(skill(progress, 'shortest-routes').status, 'ready');
	assert.ok(summarizeSkills(progress, now).filter(({ id }) => id !== 'shortest-routes').every(({ status }) => status === 'unseen'));
	const options = practiceOptions(progress, advanced, now);
	assert.ok(options.length);
	assert.ok(options.every(({ skillId }) => skillById(skillId).track === 3));
});

test('after a smaller exercise, an exhausted focused pool can retry an unassisted failure', () => {
	const skillId = 'shortest-routes';
	const [first, ...others] = exercisesForSkill(skillId, 'check');
	const failed = attempt(first.id, { mode: 'check', passed: false });
	const helped = others.map(({ id }) => attempt(id, { mode: 'check', assistance: 'used', passed: false }));
	const smaller = attempt('next-room-layer', { recordedAt: secondDay });
	const progress = records(failed, ...helped, smaller);
	for (const result of [chooseNextExercise(progress, null, smaller, now), chooseExerciseForSkill(skillId, progress, now)]) {
		assert.equal(result.question.id, failed.questionId);
		assert.equal(result.kind, 'check');
		assert.match(result.reason, /again/);
	}
	const allHelped = records({ ...failed, assessment: { mode: 'check', assistance: 'used' } }, ...helped, smaller);
	const application = chooseNextExercise(allHelped, null, smaller, now);
	assert.equal(application.kind, 'application');
	assert.equal(application.skillId, skillId);
	assert.equal(chooseExerciseForSkill(skillId, allHelped, now).kind, 'application');
});

test('an exhausted transfer pool suggests practising the skill without labelling it a mixed check', () => {
	const skillId = 'shortest-routes';
	const check = attempt('fewest-corridors', { mode: 'check' });
	const transfers = exercisesForSkill(skillId, 'transfer').map(({ id }) =>
		attempt(id, { mode: 'transfer', passed: false, recordedAt: secondDay }));
	const other = attempt('square-flooring', { recordedAt: secondDay });
	const progress = records(check, ...transfers, other);
	const review = chooseNextExercise(progress, null, other, now);
	assert.equal(review.kind, 'application');
	assert.equal(review.skillId, skillId);
	assert.equal(adaptiveExercise(review.question.id).role, 'application');
	assert.doesNotMatch(review.href, /[?&]mode=transfer/);
	assert.equal(skill(progress, skillId).status, 'ready');

	const practised = attempt(review.question.id, { recordedAt: '2026-12-04T09:30:00.000Z' });
	const recentReview = chooseNextExercise(records(check, ...transfers, other, practised), null, other, now);
	assert.notEqual(recentReview.skillId, skillId);
});

test('100 optional problems leave the skill summaries and first check unchanged', () => {
	const progress = records(attempt('fewest-corridors', { mode: 'check' }));
	const summaries = summarizeSkills(progress, now);
	const overview = progressOverview(progress, now);
	const originalLength = questions.length;
	const template = questions[0];
	try {
		for (let index = 0; index < 100; index++) {
			questions.push({ ...template, id: 'extra-input-' + index,
				adaptive: { skillId: 'scan-input', role: 'check', context: 'extra-input-context-' + index } });
		}
		assert.deepEqual(summarizeSkills(progress, now), summaries);
		assert.deepEqual(progressOverview(progress, now), overview);
		assert.equal(summaries.length, 15);
		assert.equal(chooseNextExercise({}, null, undefined, now).question.id, 'next-ticket');
	} finally { questions.length = originalLength; }
});
