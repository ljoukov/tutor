import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let choosePracticeRecommendations, server, addAttempt, adaptiveExercise, exercisesForSkill, skillById, chooseExerciseForSkill, chooseNextExercise, practiceOptions, practiceOptionsForText, summarizeSkills, questions, codingDifficulty, codingDifficultyRating, skills;
let roundTopics, submissionCases, roundProgress, mixedCheck, progressOverview, smallerExercise, repairLabel, bankTopicId, difficulties;
const now = new Date('2026-12-04T10:00:00.000Z');
const firstDay = '2026-12-03T09:00:00.000Z';
const secondDay = '2026-12-04T09:00:00.000Z';

before(async () => {
	server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	({ addAttempt } = await server.ssrLoadModule('/src/lib/progress/model.ts'));
	({ adaptiveExercise, exercisesForSkill, skillById, skills } = await server.ssrLoadModule('/src/lib/curriculum/skills.ts'));
	({ choosePracticeRecommendations, chooseExerciseForSkill, chooseNextExercise, practiceOptions, practiceOptionsForText, smallerExercise, repairLabel } =
		await server.ssrLoadModule('/src/lib/curriculum/next-exercise.ts'));
	({ summarizeSkills } = await server.ssrLoadModule('/src/lib/progress/skill-progress.ts'));
	({ progressOverview } = await server.ssrLoadModule('/src/lib/progress/overview.ts'));
	({ questions } = await server.ssrLoadModule('/src/lib/curriculum/index.ts'));
	({ roundTopics } = await server.ssrLoadModule('/src/lib/curriculum/round-one/index.ts'));
	({ submissionCases } = await server.ssrLoadModule('/src/lib/python/submission-cases.ts'));
	({ roundProgress, mixedCheck } = await server.ssrLoadModule('/src/lib/progress/round-one.ts'));
	({ codingDifficulty, codingDifficultyRating, difficulties } = await server.ssrLoadModule('/src/lib/curriculum/difficulty.ts'));
	({ bankTopicId } = await server.ssrLoadModule('/src/lib/curriculum/bank-topics.ts'));
});

after(async () => server?.close());

function attempt(questionId, { passed = true, mode, assistance = 'none', recordedAt = firstDay, utcOffsetMinutes = 0 } = {}) {
	return { questionId, attemptId: questionId + recordedAt, passed, passedCases: passed ? 5 : 2, totalCases: 5,
		recordedAt, utcOffsetMinutes, ...(mode && { assessment: { mode, assistance } }) };
}

function checked(questionId, recordedAt = firstDay) {
	const totalCases = submissionCases(questions.find(question => question.id === questionId)).length;
	return { ...attempt(questionId, { mode: 'check', recordedAt }), passedCases: totalCases, totalCases };
}

function records(...attempts) {
	const progress = {};
	for (const item of attempts) progress[item.questionId] = addAttempt(progress[item.questionId], item);
	return progress;
}

function skill(progress, id, asOf = now) {
	return summarizeSkills(progress, asOf).find((entry) => entry.id === id);
}

function earlierIntroductions(...exclude) {
	return skills.filter(({ id }) => !exclude.includes(id)).map((skill) => attempt(skill.check[0]));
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
	assert.equal(repair.workedExampleHref, '/curriculum?topic=1.01#worked-example');
	const smaller = attempt(repair.question.id, { recordedAt: secondDay });
	const again = chooseNextExercise(records(fail, smaller), null, smaller, now);
	assert.equal(again.kind, 'check');
	assert.equal(again.skillId, start.skillId);
	assert.notEqual(again.question.id, start.question.id);
});

test('a failed queue check offers one closely related repair and then a fresh check', () => {
	const failed = attempt('counter-queue', { mode: 'check', passed: false });
	const options = practiceOptions(records(failed), failed, now);
	assert.deepEqual(options.filter(({ kind }) => kind === 'repair').map(({ question }) => question.id), ['bank-receipt-strip']);
	assert.ok(options.slice(1).every(({ skillId }) => skillId !== 'ordered-state'));

	const smaller = attempt('bank-receipt-strip', { recordedAt: secondDay });
	const again = chooseNextExercise(records(failed, smaller), null, smaller, now);
	assert.equal(again.question.id, 'bank-museum-drawer');
	assert.equal(again.kind, 'check');

	const stuck = { ...smaller, passed: false, passedCases: 2 };
	const other = practiceOptions(records(failed, stuck), stuck, now);
	assert.ok(other.length);
	assert.ok(other.every(({ kind, skillId }) => kind !== 'repair' && skillId !== 'ordered-state'));
});

test('a failed tree traversal offers a reconstruction-only prerequisite', () => {
	const failed = attempt('tree-rotors', { mode: 'transfer', passed: false });
	const options = practiceOptions(records(failed), failed, now);
	assert.equal(options[0].question.id, 'bank-signal-tree');
	assert.equal(options[0].kind, 'repair');
	assert.equal(options[0].skillId, 'ordered-state');
	assert.equal(options.filter(({ kind }) => kind === 'repair').length, 1);
});

test('the support link, topic choice and next exercise agree on an authored repair', () => {
	for (const [questionId, expected] of [
		['tray-slide-distance', 'tray-neighbours'], ['safe-regions', 'lc-733-flood-fill'],
		['repayment-rounding', 'bank-service-charge'], ['prime-gap-pairs', 'bank-prime-window-count'],
		['bank-hex-gate-latches', 'bank-shared-hex-edges'], ['vote-cards', 'two-baskets'],
		['longest-run', 'stone-removals'], ['two-step-dial', 'numbered-dial'],
		['adjacent-colours', 'last-two-digits'], ['deepest-brackets', 'score-after-each-round'],
		['stream-fragment', 'read-the-label'], ['bank-bookends', 'two-baskets']
	]) {
		const failed = attempt(questionId, { passed: false });
		const progress = records(failed);
		assert.equal(smallerExercise(questionId, progress)?.id, expected);
		assert.equal(chooseExerciseForSkill(bankTopicId(questionId), progress, now)?.question.id, expected);
		const next = chooseNextExercise(progress, null, failed, now);
		assert.equal(next.kind, 'repair');
		assert.equal(next.question.id, expected);
		assert.equal(next.skillId, bankTopicId(expected));
		assert.equal(next.href, '/practice/' + expected + '?topic=' + next.topic.id);
		assert.match(next.workedExampleHref, /^\/curriculum\?topic=[123]\.\d{2}#worked-example$/);
		assert.notEqual(smallerExercise(questionId, records(failed, attempt(expected)))?.id, expected);
	}
});

test('finishing a linked step resumes ordinary practice or finds a fresh check in the original topic', () => {
	const failed = attempt('longest-run', { passed: false });
	const step = attempt('stone-removals', { recordedAt: secondDay });
	const progress = records(failed, step);
	for (const next of [chooseNextExercise(progress, null, step, now), chooseExerciseForSkill('scan-input', progress, now)]) {
		assert.equal(next.kind, 'application');
		assert.equal(next.href, '/practice/longest-run?topic=1.02');
	}

	const check = attempt('bank-rotating-drawer', { mode: 'check', passed: false });
	assert.equal(chooseNextExercise(records(check), null, check, now).href, '/practice/numbered-dial?topic=2.01');
	const dial = attempt('numbered-dial', { recordedAt: secondDay });
	const repaired = records(check, dial);
	for (const next of [chooseNextExercise(repaired, null, dial, now), chooseExerciseForSkill('integer-rules', repaired, now)]) {
		assert.equal(next.kind, 'check');
		assert.equal(next.href, '/practice/packing-trays?mode=check');
	}
});

test('a step does not revive a solved problem, an interrupted attempt or an old failure', () => {
	const failed = attempt('longest-run', { passed: false });
	const step = attempt('stone-removals', { recordedAt: secondDay });
	const earlier = '2026-12-02T09:00:00.000Z';
	for (const progress of [
		records(attempt('longest-run', { recordedAt: earlier }), failed, step),
		records(attempt('stone-removals', { recordedAt: earlier }), failed, step),
		records(failed, attempt('packing-trays', { recordedAt: '2026-12-03T10:00:00.000Z' }), step),
		records(attempt('longest-run', { passed: false, recordedAt: '2026-11-10T10:00:00.000Z' }), step)
	]) assert.notEqual(chooseNextExercise(progress, null, step, now).question.id, failed.questionId);
});

test('a chosen detour can return through nested unsent drafts without creating progress or bypassing checks', async t => {
	const { rememberStep } = await server.ssrLoadModule('/src/lib/progress/step-return.ts');
	const { stepReturn } = await server.ssrLoadModule('/src/lib/curriculum/next-exercise.ts');
	const { practiceDraftKey } = await server.ssrLoadModule('/src/lib/python/draft.ts');
	const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
	const storage = new Map();
	Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
		getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)
	} });
	t.after(() => {
		if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
		else delete globalThis.localStorage;
	});
	t.mock.method(Date, 'now', () => Date.parse(firstDay));
	const account = 'student/a';
	const root = 'branch-sensors', middle = 'signal-forks', leaf = 'reporting-lines';
	storage.set(practiceDraftKey(account, root), 'saved = 1');
	rememberStep(account, root, middle);
	rememberStep(account, middle, leaf);
	const deepest = attempt(leaf, { recordedAt: '2026-12-03T10:00:00.000Z' });
	const step = attempt(middle, { recordedAt: secondDay });
	const back = stepReturn(account, records(deepest), now, deepest);
	assert.equal(back.question.id, middle);
	assert.equal(back.returnLabel, 'Return to problem');
	const completed = records(deepest, step);
	const parent = stepReturn(account, completed, now);
	assert.equal(parent.question.id, root);
	assert.equal(parent.returnLabel, 'Resume draft');
	assert.equal(parent.kind, 'application');
	assert.doesNotMatch(parent.href, /mode=/);
	assert.deepEqual(Object.keys(completed), [leaf, middle]);
	assert.equal(stepReturn('student/b', completed, now), undefined);
	assert.equal(stepReturn(account, completed, now, deepest), undefined);
	assert.equal(stepReturn(account, completed, new Date('2026-12-15')), undefined);
	assert.equal(stepReturn(account, completed, now, undefined, secondDay), undefined);
	const older = '2026-12-02T10:00:00.000Z';
	for (const progress of [
		records(attempt(root, { recordedAt: older }), step),
		records(attempt(root, { recordedAt: older, passed: false, mode: 'check' }), step),
		records(attempt(middle, { recordedAt: older }), step),
		records(attempt(middle, { recordedAt: secondDay, mode: 'check' })),
		records(attempt('packing-trays', { recordedAt: deepest.recordedAt }), step)
	]) assert.equal(stepReturn(account, progress, now), undefined);

	rememberStep(account, 'longest-run', middle);
	assert.equal(stepReturn(account, records(step), now), undefined, 'an unrelated parent cannot be restored');
	rememberStep(account, 'lc-902-digit-set', 'bank-count-first-mark');
	assert.equal(stepReturn(account, records(attempt('bank-count-first-mark', { recordedAt: secondDay })), now), undefined,
		'one stepping stone alone cannot override the Hard gate');
});

test('a solved parent retires the smaller problem suggestion', () => {
	assert.equal(smallerExercise('branch-sensors', {})?.id, 'reporting-lines');
	assert.equal(smallerExercise('branch-sensors', records(attempt('branch-sensors'))), undefined);
});

test('repairs reserve assessments and never raise the difficulty tier or numeric rating', () => {
	for (const { id } of questions) {
		const repair = smallerExercise(id, {});
		if (codingDifficulty(id) !== 'Easy') assert.ok(repair, id + ' needs an available repair');
		if (!repair) continue;
		const score = codingDifficultyRating(id).score;
		const repairScore = codingDifficultyRating(repair.id).score;
		assert.ok(!['check', 'transfer'].includes(adaptiveExercise(repair.id)?.role), id + ' -> ' + repair.id);
		assert.ok(difficulties.indexOf(codingDifficulty(repair.id)) <= difficulties.indexOf(codingDifficulty(id)), id + ' -> ' + repair.id);
		assert.ok(repairScore <= score, id + ' -> ' + repair.id);
		assert.equal(repairLabel(id, repair.id), repairScore < score ? 'Try a smaller problem' : 'Try a related problem');
	}
	assert.equal(smallerExercise('bank-rank-cupboard-position', {}), undefined);
	const failed = attempt('bank-rank-cupboard-position', { mode: 'check', passed: false });
	assert.equal(chooseExerciseForSkill('rank', records(failed), now).question.id, 'bank-rank-three-drawers');
});

test('a failed Medium problem can resume after its suggested prerequisite even when the direct link was a check', () => {
	for (const { id } of questions.filter(question => codingDifficulty(question.id) === 'Medium')) {
		const failed = attempt(id, { passed: false });
		const next = chooseNextExercise(records(failed), null, failed, now);
		assert.equal(next.kind, 'repair', id);
		assert.equal(next.question.id, smallerExercise(id, records(failed)).id);
		const step = attempt(next.question.id, { recordedAt: secondDay });
		const resumed = chooseNextExercise(records(failed, step), null, step, now);
		assert.equal(resumed.priority, 'return', id);
		assert.equal(resumed.question.id, id);
	}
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
	assert.equal(completed.dueAt, '2026-12-11T09:00:00.000Z');

	const failedLater = attempt('bag-of-letters-route', { mode: 'transfer', passed: false, recordedAt: '2026-12-04T09:30:00.000Z' });
	assert.equal(skill(records(check, transfer(secondDay), failedLater), 'shortest-routes').status, 'independent');
	assert.equal(skill(records(transfer(secondDay)), 'shortest-routes').stage, 'covered');
	assert.equal(skill(records(attempt('fewest-corridors', { mode: 'check', assistance: 'used' }), transfer(secondDay)), 'shortest-routes').stage, 'covered');
});

test('the progress overview credits accepted problems and recognises independent evidence separately', () => {
	const fresh = progressOverview({}, now);
	assert.equal(fresh.total, 37);
	assert.deepEqual(fresh.tracks.map(({ skills }) => skills.length), [12, 13, 12]);
	assert.deepEqual([fresh.solved, fresh.covered, fresh.solo, fresh.transfer], [0, 0, 0, 0]);
	assert.ok(fresh.achievements.every(({ earned }) => !earned));

	const progress = records(
		attempt('longest-run'),
		attempt('longest-run', { recordedAt: secondDay }),
		attempt('packing-trays', { mode: 'check', assistance: 'used' }),
		attempt('next-ticket', { mode: 'check' }),
		attempt('shortened-labels', { passed: false }),
		attempt('jump-corridor'),
		checked('fewest-corridors'),
		attempt('bag-of-letters-route', { mode: 'transfer', recordedAt: secondDay }),
		attempt('two-stamps'),
		attempt('removed-exercise')
	);
	const overview = progressOverview(progress, now);
	assert.deepEqual([overview.solved, overview.covered, overview.solo, overview.transfer], [7, 4, 1, 0]);
	assert.deepEqual(overview.tracks.map(({ covered }) => covered), [1, 0, 3]);
	assert.equal(overview.steps, 3);
	// Preserve old awards without inflating evidence under the new curriculum.
	assert.deepEqual(overview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'solo', 'transfer']);
	assert.equal(skill(progress, 'scan-input').stage, 'solo');
	assert.equal(skill(progress, 'integer-rules').stage, 'covered');
	assert.equal(skill(progress, 'digits-and-symbols').stage, 'unstarted');
	assert.equal(skill(progress, 'digits-and-symbols').attempted, true);
	assert.equal(skill(records(attempt('jump-corridor')), 'shortest-routes').stage, 'covered');
});

test('practising each topic in a question and in the round earns distinct achievements', () => {
	const date = new Date('2027-01-02T10:00:00Z');
	const forTopics = topics => records(...topics.map(topic => {
		const id = topic.techniques.flatMap(technique => technique.practice)[0];
		assert.ok(id, topic.id + ' has a direct exercise');
		return attempt(id, { recordedAt: date.toISOString() });
	}));
	const firstTrackOverview = progressOverview(forTopics(roundTopics.filter(topic => topic.track === 1)), date);
	assert.equal(firstTrackOverview.tracks[0].covered, 12);
	assert.deepEqual(firstTrackOverview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'full-track']);
	const allOverview = progressOverview(forTopics(roundTopics), date);
	assert.equal(allOverview.covered, allOverview.total);
	assert.deepEqual(allOverview.achievements.filter(({ earned }) => earned).map(({ id }) => id), ['first-solve', 'full-track', 'all-topics']);
});

test('a later mixed check hides the intended skill and uses a different context', () => {
	const check = checked('fewest-corridors');
	const other = attempt('square-flooring', { recordedAt: secondDay });
	const early = practiceOptions(records(check, other), other, now);
	assert.ok(early.every(({ question }) => codingDifficulty(question.id) === 'Easy'));
	const progress = records(...earlierIntroductions('shortest-routes', 'integer-rules'), check, other);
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

test('assisted acceptance supports a simple follow-up without counting as independent evidence', () => {
	const solved = (id, minutes, options = {}) => attempt(id, { recordedAt: `2026-12-03T10:0${minutes}:00.000Z`, ...options });
	const ticket = solved('next-ticket', 0, { mode: 'check' });
	const run = solved('longest-run', 1);
	const reading = solved('display-reading', 2);
	const baskets = solved('two-baskets', 3);
	const trays = solved('packing-trays', 4, { mode: 'check', assistance: 'used' });
	const inSession = new Date('2026-12-03T10:10:00.000Z');
	const afterRun = chooseNextExercise(records(ticket, run), null, run, inSession);
	assert.equal(afterRun.question.id, 'counter-queue');
	const progress = records(ticket, run, reading, baskets, trays);
	const suggested = practiceOptions(progress, trays, inSession);
	assert.ok(suggested.every(({ introductory, question, skillId }) =>
		introductory && codingDifficulty(question.id) === 'Easy' && skillId === 'integer-rules'));
	assert.equal(skill(progress, 'integer-rules', inSession).status, 'ready');
	assert.equal(skill(progress, 'integer-rules', inSession).stage, 'covered');
	const outdated = { basedOnAttemptId: trays.attemptId, questionId: 'bank-club-budget', reason: 'Try a smaller problem first.' };
	const next = chooseNextExercise(progress, outdated, trays, inSession);
	assert.equal(next.question.id, suggested[0].question.id);
	assert.doesNotMatch(next.reason, /smaller|easier/);
});

test('the clean path samples all three tracks and escalates without finishing every Easy topic', () => {
	const progress = {};
	const selected = [];
	let latest;
	const inSession = new Date('2026-12-03T10:45:00.000Z');
	for (let minute = 0; minute < 35; minute++) {
		const choice = chooseNextExercise(progress, null, latest, inSession);
		if (!choice.introductory) break;
		const mode = choice.kind === 'check' ? 'check' : undefined;
		const recordedAt = new Date(Date.parse('2026-12-03T10:00:00Z') + minute * 60_000).toISOString();
		latest = mode ? checked(choice.question.id, recordedAt) : attempt(choice.question.id, { recordedAt });
		progress[latest.questionId] = addAttempt(progress[latest.questionId], latest);
		assert.equal(codingDifficulty(choice.question.id), 'Easy');
		selected.push(choice.skillId);
	}
	assert.deepEqual(selected.slice(0, 5).map((id) => skillById(id).track), [1, 1, 2, 2, 3]);
	const coverage = new Set(selected);
	assert.ok(coverage.size < skills.length);
	assert.ok(skills.every(({ id }) => selected.filter((skillId) => skillId === id).length <= 2));
	const rated = chooseNextExercise(progress, null, latest, inSession);
	assert.equal(rated.introductory, undefined);
	assert.ok(codingDifficultyRating(rated.question.id).score >= 1000);

	for (const id of ['cut-and-deal', 'cf-520b-two-buttons']) {
		const accepted = attempt(id, { recordedAt: secondDay });
		const next = chooseNextExercise(records(...earlierIntroductions(adaptiveExercise(id).skillId), accepted), null, accepted, now);
		assert.equal(next.kind, 'application');
		assert.equal(codingDifficulty(next.question.id), 'Medium');
		assert.equal(next.skillId, adaptiveExercise(id).skillId);
		assert.doesNotMatch(next.reason, /harder/);
	}
});

test('Hard applications require intermediate performance in their own topic after broad coverage', () => {
	const base = earlierIntroductions();
	const easy = attempt('partner-bracket', { mode: 'check', recordedAt: '2026-12-04T08:00:00.000Z' });
	const one = attempt('lc-394-decode-string', { recordedAt: '2026-12-04T08:55:00.000Z' });
	const two = attempt('gallery-labels', { recordedAt: secondDay });
	assert.equal(codingDifficulty(one.questionId), 'Medium');
	assert.equal(codingDifficulty(two.questionId), 'Medium');
	assert.ok(practiceOptions(records(...base, easy, one), one, now)
		.every(({ question }) => codingDifficulty(question.id) !== 'Hard'));
	assert.ok(practiceOptions(records(...base, easy, one, two), two, now)
		.some(({ question }) => question.id === 'swatch-checksum'));
	const assisted = { ...two, assessment: { mode: 'check', assistance: 'used' } };
	assert.ok(practiceOptions(records(...base, easy, one, assisted), assisted, now)
		.every(({ question }) => codingDifficulty(question.id) !== 'Hard'));
	assert.equal(adaptiveExercise('separated-picks').skillId, 'count');
});

test('solving an archive problem counts as exposure and leaves other initial topics open', () => {
	const advanced = attempt('belt-sort');
	const progress = records(advanced);
	assert.equal(adaptiveExercise(advanced.questionId), undefined);
	assert.equal(skill(progress, 'shortest-routes').status, 'ready');
	assert.ok(summarizeSkills(progress, now).filter(({ id }) => id !== 'shortest-routes').every(({ status }) => status === 'unseen'));
	const options = practiceOptions(progress, advanced, now);
	assert.ok(options.length);
	assert.ok(options.every(({ skillId, question }) => skillById(skillId).track === 1 && codingDifficulty(question.id) === 'Easy'));
	const introduced = practiceOptions(records(...earlierIntroductions('shortest-routes'), advanced), advanced, now);
	assert.equal(skillById(introduced[0].skillId).track, 3);
	assert.ok(introduced.every(({ skillId, kind }) => skillById(skillId).track === 3 || kind === 'check'));
});

test('a broad graph check cannot unlock a transfer on a different graph technique', () => {
	assert.equal(skillById('shortest-routes').check[0], 'nearest-marked-station');
	assert.equal(skillById('bounded-counts').check[0], 'bank-count-badge-drops');
	for (const [id, skillId] of [['roman-run-counts', 'digits-and-symbols'], ['hex-edge-rounds', 'grid-rules'],
		['bracket-swaps', 'shortest-routes'], ['jump-corridor', 'shortest-routes']]) {
		const placement = adaptiveExercise(id);
		assert.equal(placement.skillId, skillId, id);
		assert.equal(placement.role, 'transfer', id);
	}

	const graphTransfers = new Set(['bracket-swaps', 'jump-corridor']);
	const check = attempt('nearest-marked-station', { mode: 'check' });
	const later = attempt('square-flooring', { recordedAt: secondDay });
	const otherTopics = earlierIntroductions('shortest-routes', 'integer-rules');
	const assisted = attempt('nearest-marked-station', { mode: 'check', assistance: 'used' });
	for (const progress of [records(check, later), records(assisted, later, ...otherTopics)]) {
		assert.ok(practiceOptions(progress, later, now).every(({ question }) => !graphTransfers.has(question.id)));
	}

	const ready = records(checked('nearest-marked-station'), later, ...otherTopics);
	const offered = practiceOptions(ready, later, now);
	assert.ok(offered.every(({ question, kind }) => kind !== 'transfer' || !graphTransfers.has(question.id)));
	// The next actual layer-search check is too large a jump after the introductory one.
	assert.ok(!offered.some(({ question }) => question.id === 'lock-dials'));
});

test('a mature scanning streak cannot crowd out unseen Q3 foundations or revive an old in-topic pick', () => {
	const last = attempt('bank-return-desk', { recordedAt: secondDay });
	const progress = records(
		attempt('next-ticket', { mode: 'check' }), attempt('longest-run'), attempt('bank-visitor-badges'),
		attempt('look-and-say', { mode: 'transfer', assistance: 'used' }),
		attempt('counter-queue', { mode: 'check', assistance: 'used' }), attempt('cut-and-deal'),
		attempt('bank-museum-drawer', { mode: 'check', recordedAt: '2026-12-04T08:00:00.000Z' }), last
	);
	const options = practiceOptions(progress, last, now);
	assert.ok(options.some(({ skillId }) => skillId === 'enumerate'));
	assert.ok(options.every(({ skillId, question, introductory }) =>
		introductory && skillById(skillId).track === 3 && codingDifficulty(question.id) === 'Easy'));
	const oldPick = { basedOnAttemptId: last.attemptId, questionId: 'rail-switch-log', reason: 'Keep going with ordered state.' };
	assert.equal(chooseNextExercise(progress, oldPick, last, now).question.id, options[0].question.id);
});

test('a first Medium counting solve rotates to an unseen topic during breadth', () => {
	const last = attempt('separated-picks', { recordedAt: secondDay });
	const progress = records(attempt('next-ticket'), attempt('longest-run'), attempt('counter-queue'), attempt('cut-and-deal'), last);
	const options = practiceOptions(progress, last, now);
	assert.equal(codingDifficulty(last.questionId), 'Medium');
	assert.equal(adaptiveExercise(last.questionId).skillId, 'count');
	assert.ok(options.length);
	assert.ok(options.every(({ skillId, question, introductory }) =>
		introductory && skillId !== 'count' && codingDifficulty(question.id) === 'Easy'));
});

test('a strong independent counting solve opens a harder check and varied choices without waiting for full breadth', () => {
	const counting = checked('pattern-in-trail');
	const later = attempt('rail-switch-log', { recordedAt: secondDay });
	const progress = records(attempt('next-ticket', { mode: 'check' }), counting, later);
	const options = practiceOptions(progress, later, now);
	assert.equal(options[0].skillId, 'count');
	assert.equal(codingDifficultyRating(options[0].question.id).score, 1500);
	assert.equal(options[0].targetRating, 1500);
	assert.match(options[0].href, /mode=check$/);
	assert.ok(new Set(options.slice(0, 3).map(({ skillId }) => skillId)).size >= 2);
	assert.ok(options.filter(({ skillId }) => skillId !== 'count').every(({ question }) => codingDifficultyRating(question.id).score <= 1200));
	assert.ok(options.every(({ question }) => codingDifficultyRating(question.id).score >= 1100));
	const old = { basedOnAttemptId: later.attemptId, questionId: 'open-neighbours', reason: 'Try the introductory task.' };
	assert.equal(chooseNextExercise(progress, old, later, now).question.id, options[0].question.id);

	const assisted = { ...counting, assessment: { mode: 'transfer', assistance: 'used' } };
	assert.ok(practiceOptions(records(assisted, later), later, now).every(({ introductory }) => introductory));
});

test('a guided, stale or unverifiable high rated solve cannot raise either Home or mixed checks', () => {
	const id = 'lc-902-digit-set';
	const accepted = checked(id);
	const assisted = { ...checked('one-rise-numbers'), assessment: { mode: 'transfer', assistance: 'used' } };
	const failed = attempt(id, { mode: 'check', passed: false, recordedAt: '2026-12-02T09:00:00.000Z' });
	const partial = records(failed, accepted);
	delete partial[id].firstAttempt;
	for (const progress of [
		records(assisted),
		records({ ...accepted, totalCases: accepted.totalCases - 1, passedCases: accepted.totalCases - 1 }),
		records(checked('separated-picks')), // A former transfer is now guided practice only.
		records(failed, accepted), partial
	]) {
		const { topics } = roundProgress(progress, now);
		assert.ok(topics.every(topic => topic.solo === 0));
		assert.ok(codingDifficultyRating(mixedCheck(topics, progress).id).score <= 1000);
		assert.ok(practiceOptions(progress, undefined, now).every(option => option.introductory));
	}
	const session = 'one-visit';
	const retried = records({ ...failed, checkSession: session }, { ...accepted, checkSession: session });
	const legacy = records(accepted);
	delete legacy[id].firstAttempt;
	for (const progress of [retried, legacy]) {
		const { topics } = roundProgress(progress, now);
		assert.ok(topics.some(topic => topic.solo > 0));
		assert.ok(practiceOptions(progress, undefined, now)[0].targetRating >= 1500);
		const proposed = mixedCheck(topics, progress).id;
		assert.ok(codingDifficultyRating(proposed).score < 1500 ||
			topics.some(topic => topic.solo && topic.techniques.some(item => item.nextCheck === proposed)));
	}
});

test('a replay after an assisted solve does not unlock a jump or an equivalent check', () => {
	const assisted = attempt('roll-call-cards', { mode: 'check', assistance: 'used' });
	const replay = attempt('roll-call-cards', { mode: 'check', recordedAt: secondDay });
	assert.ok(practiceOptions(records(replay, assisted), replay, now).every(({ introductory }) => introductory));
	const strong = checked('pattern-in-trail');
	const equivalents = new Set(['roll-call-cards', 'bank-signal-patterns']);
	const checks = (progress) => practiceOptions(progress, undefined, now).filter(({ question }) => equivalents.has(question.id));
	assert.equal(checks(records(strong)).length, 1);
	assert.equal(checks(records(strong, replay)).length, 0);
	assert.ok(practiceOptionsForText(records(strong, replay), ['bank-signal-patterns'], 'partial', now)
		.every(({ question }) => !equivalents.has(question.id)));
});

test('rated mixed reviews consider later matching transfers and topics with no unused ordinary tasks', () => {
	const ordered = checked('bank-quiet-console');
	const later = checked('display-bracelets', secondDay);
	const unrelated = practiceOptions(records(ordered, later), later, now);
	assert.ok(!unrelated.some(({ question, kind }) => question.id === 'bank-margin-editor' && kind === 'transfer'));
	const earlier = checked('gaps-between-readings');
	const progress = records(earlier, later);
	const ranked = practiceOptions(progress, later, now);
	const review = ranked.find(option => option.kind === 'transfer');
	assert.equal(review.question.id, 'adjacent-colours');
	assert.equal(review.href, '/practice/adjacent-colours?mode=transfer');
	assert.equal(review.priority, undefined, '24 hours allows a transfer without making it due');
	assert.equal(review.alternativeOnly, true);
	assert.equal(ranked[0].question.id, 'bank-radio-window');
	assert.equal(chooseNextExercise(progress, { basedOnAttemptId: later.attemptId,
		questionId: review.question.id, reason: 'An earlier ranking.' }, later, now).question.id, ranked[0].question.id);
	const early = new Date(Date.parse(firstDay) + 86400000 - 1);
	assert.ok(!practiceOptions(progress, later, early).some(item => item.kind === 'transfer'));

	const allOrdinary = exercisesForSkill('nested-input')
		.filter(({ id }) => ['check', 'application'].includes(adaptiveExercise(id).role))
		.map(({ id }) => id === 'repeated-sales' ? checked(id) : attempt(id));
	const last = attempt('longest-run', { recordedAt: secondDay });
	const options = practiceOptions(records(...allOrdinary, last), last, now);
	assert.ok(options.some(({ kind, skillId, targetRating }) =>
		kind === 'transfer' && skillId === 'nested-input' && targetRating === 1500));
});

test('an earlier failed Easy solo check stays as an alternative after an unrelated pass', () => {
	const failed = attempt('counter-queue', { mode: 'check', passed: false });
	const last = attempt('longest-run', { recordedAt: secondDay });
	const initial = [failed, attempt('next-ticket'), last];
	const options = practiceOptions(records(...initial), last, now);
	assert.equal(options[0].question.id, 'nearest-marked-station');
	assert.equal(options[0].kind, 'check');
	assert.equal(codingDifficulty(options[0].question.id), 'Easy');
	assert.equal(options[1].earlierCheck, failed.questionId);
	assert.equal(options[1].question.id, 'bank-receipt-strip');
	assert.equal(options[1].kind, 'repair');

	const smaller = attempt('bank-receipt-strip', { recordedAt: '2026-12-04T08:00:00.000Z' });
	const recheck = practiceOptions(records(...initial, smaller), last, now);
	assert.equal(recheck[0].question.id, 'nearest-marked-station');
	assert.equal(recheck[1].earlierCheck, failed.questionId);
	assert.equal(recheck[1].question.id, 'bank-museum-drawer');

	const cleared = attempt('bank-museum-drawer', { mode: 'check', recordedAt: '2026-12-04T08:30:00.000Z' });
	assert.ok(practiceOptions(records(...initial, smaller, cleared), last, now).every(({ earlierCheck }) => !earlierCheck));
	assert.ok(practiceOptions(records(...initial), last, new Date('2026-12-20T10:00:00.000Z')).every(({ earlierCheck }) => !earlierCheck));
});

test('confirmed arithmetic difficulty delays dependent rank practice and leaves other Easy options open', () => {
	const olderSolve = attempt('square-flooring', { recordedAt: '2026-12-02T09:00:00.000Z' });
	const failed = attempt('packing-trays', { mode: 'check', passed: false });
	const coached = attempt('bank-delivery-brackets', { mode: 'check', assistance: 'used' });
	const last = attempt('cut-and-deal', { recordedAt: secondDay });
	const initial = [attempt('next-ticket'), attempt('longest-run'), attempt('counter-queue'), olderSolve, failed, coached, last];
	const blocked = records(...initial);
	const opts = practiceOptions(blocked, last, now);
	assert.ok(opts.some(({ skillId }) => skillId === 'enumerate'));
	assert.ok(opts.every(({ skillId }) => skillId !== 'rank'));
	assert.equal(opts[1].question.id, failed.questionId);
	assert.equal(opts[1].earlierCheck, failed.questionId);
	assert.equal(opts[1].kind, 'check');
	const written = practiceOptionsForText(blocked, ['bank-rank-cupboard-position', 'swatch-checksum'], 'partial', now);
	assert.ok(written.every(({ skillId, question }) => skillId !== 'rank' && codingDifficulty(question.id) === 'Easy'));
	const recovered = attempt('bank-rotating-drawer', { mode: 'check', recordedAt: '2026-12-04T08:00:00.000Z' });
	assert.ok(practiceOptions(records(...initial, recovered), last, now).some(({ skillId }) => skillId === 'rank'));
});

test('failed exposures across the bank do not unlock early Hard work', () => {
	const problems = skills.map(({ check }) => attempt(check[0], { mode: 'check', passed: false }));
	const last = attempt('counter-queue', { mode: 'check', passed: false, recordedAt: secondDay });
	const progress = records(...problems, last);
	const options = practiceOptions(progress, last, now);
	assert.equal(options[0].kind, 'repair');
	assert.equal(options[0].skillId, 'ordered-state');
	assert.ok(options.every(({ introductory, question, kind, skillId }) =>
		introductory && codingDifficulty(question.id) !== 'Hard' && (skillId !== 'ordered-state' || kind === 'repair')));
	const partial = practiceOptionsForText(progress, ['swatch-checksum'], 'partial', now);
	assert.ok(partial.length);
	assert.ok(partial.every(({ question }) => codingDifficulty(question.id) !== 'Hard'));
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

test('an exhausted transfer pool never revives a previously attempted check for the same technique', () => {
	const check = checked('fewest-corridors');
	const prior = earlierIntroductions('shortest-routes', 'integer-rules');
	const choices = ['night-bus', 'nearest-marked-station', 'lock-dials', 'borrowed-pass', 'cf-520b-two-buttons'];
	const transfers = choices.map(id => attempt(id, { mode: 'transfer', passed: false, recordedAt: secondDay }));
	const other = attempt('square-flooring', { recordedAt: secondDay });
	const progress = records(...prior, check, ...transfers, other);
	const technique = roundProgress(progress, now).topics.find(item => item.id === '3.02').techniques[0];
	assert.equal(technique.stage, 'solo');
	assert.equal(technique.nextCheck, undefined);
	const options = practiceOptions(progress, other, now);
	assert.ok(options.length > 0);
	assert.ok(options.every(({ kind, question }) => kind !== 'transfer' || !choices.includes(question.id)));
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

test('a stepping stone or a failed variant keeps its family out of blind recommendations', () => {
	for (const [seen, related] of [['next-room-layer', 'nearest-marked-station'], ['two-stamps', 'stamp-value-pairs'],
		['bank-courtyard-bells', 'bell-events']]) {
		for (const passed of [true, false]) {
			const progress = records(attempt(seen, { passed }));
			for (const options of [practiceOptions(progress, undefined, now), practiceOptionsForText(progress, [related], 'partial', now)]) {
				assert.ok(options.every(({ kind, question }) => question.id !== related || !['check', 'transfer'].includes(kind)), seen);
			}
		}
	}
});

test('an older easy review cannot displace demonstrated ability or a targeted repair', () => {
	const older = checked('gaps-between-readings');
	const counting = checked('roll-call-cards');
	const pass = attempt('bank-two-departures', { recordedAt: '2026-12-24T09:00:00.000Z' });
	const asOf = new Date('2026-12-24T10:00:00.000Z');
	const progress = records(older, counting, pass);
	const stale = { questionId:'last-two-digits', basedOnAttemptId:pass.attemptId, picks:['last-two-digits', 'bank-snack-counter'], reason:'Earlier review' };
	const suggestions = choosePracticeRecommendations(progress, stale, asOf);
	assert.equal(suggestions.length, 3);
	assert.ok(codingDifficultyRating(suggestions[0].question.id).score >= 1300);
	assert.ok(suggestions.some(option => codingDifficultyRating(option.question.id).score >= 1400));
	const fail = attempt('gallery-labels', { passed:false, mode:'check', recordedAt:'2026-12-24T09:30:00.000Z' });
	assert.equal(chooseNextExercise(records(older, counting, pass, fail), null, fail, asOf).kind, 'repair');
});
