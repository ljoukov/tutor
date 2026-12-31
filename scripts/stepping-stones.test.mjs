import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('stepping stones cover all Medium and Hard problems and connect beginner practice without cycles', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'silent', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const [{ questions, findQuestion }, { codingDifficulty, codingDifficultyRating, difficulties }, { steppingStoneLinks, steppingStonesForQuestion },
		{ trackOneSteppingStones }, { trackTwoSteppingStones }, { trackThreeSteppingStones }] = await Promise.all([
		vite.ssrLoadModule('/src/lib/curriculum/index.ts'),
		vite.ssrLoadModule('/src/lib/curriculum/difficulty.ts'),
		vite.ssrLoadModule('/src/lib/curriculum/stepping-stones.ts'),
		vite.ssrLoadModule('/src/lib/curriculum/stepping-stones/track-one.ts'),
		vite.ssrLoadModule('/src/lib/curriculum/stepping-stones/track-two.ts'),
		vite.ssrLoadModule('/src/lib/curriculum/stepping-stones/track-three.ts')
	]);
	const targetCount = [trackOneSteppingStones, trackTwoSteppingStones, trackThreeSteppingStones]
		.reduce((sum, track) => sum + Object.keys(track).length, 0);
	assert.equal(steppingStoneLinks.size, targetCount, 'a target appears in more than one track');
	const { exerciseYears, practiceLinks, reservedYears } = await vite.ssrLoadModule('/src/lib/papers/reserve.ts');
	const allYears = [...reservedYears(undefined)];
	assert.deepEqual(practiceLinks(steppingStonesForQuestion('symmetric-fragments'), reservedYears({})).map(step => step.id),
		['bank-balanced-load'], 'a new learner needs an alternative while the 2021 paper is protected');

	function hasStep(target, source) {
		assert.ok(steppingStonesForQuestion(target).some(({ id }) => id === source), `${target} needs a link to ${source}`);
	}

	for (const { id, adaptive } of questions) {
		if (['Medium', 'Hard'].includes(codingDifficulty(id))) {
			assert.ok(steppingStoneLinks.has(id), `${id} needs a precise stepping stone`);
		}
		// A targeted repair should also be available before the learner submits.
		for (const target of adaptive?.repairFor ?? []) hasStep(target, id);
	}

	for (const [target, links] of steppingStoneLinks) {
		assert.ok(findQuestion(target), `missing target ${target}`);
		const targetDifficulty = difficulties.indexOf(codingDifficulty(target));
		assert.ok(targetDifficulty >= 0, `unrated target ${target}`);
		assert.ok(links.length && links.length <= 2, `${target} needs one or two direct links`);
		assert.equal(new Set(links.map(([id]) => id)).size, links.length, `duplicate links for ${target}`);
		const related = steppingStonesForQuestion(target);
		assert.equal(related.length, links.length, `all links for ${target} should resolve`);
		const targetScore = codingDifficultyRating(target).score;
		if (codingDifficulty(target) !== 'Easy') {
			// The two protected years change with each learner's history. Withhold every
			// other paper at once to test even the most restrictive set for this target.
			const targetYears = exerciseYears(target);
			const reserved = new Set(allYears.filter(year => !targetYears.includes(year)));
			assert.ok(practiceLinks(related, reserved).some(({ id }) => codingDifficultyRating(id).score < targetScore),
				`${target} needs a lower-rated option whenever the target is available`);
		}
		for (const { id, title, href, reason } of related) {
			assert.notEqual(id, target, `self-link for ${target}`);
			assert.ok(title && reason.trim(), `title and reason required for ${target} → ${id}`);
			assert.equal(href, `/practice/${id}`);
			const sourceDifficulty = difficulties.indexOf(codingDifficulty(id));
			assert.ok(sourceDifficulty >= 0, `unrated stepping stone ${id}`);
			assert.ok(sourceDifficulty <= targetDifficulty, `stepping stone ${id} is harder than ${target}`);
			assert.ok(codingDifficultyRating(id).score <= targetScore, `stepping stone ${id} is rated above ${target}`);
		}
	}

	const visited = new Set();
	function visit(id, ancestors = []) {
		assert.ok(!ancestors.includes(id), `cycle in stepping stones: ${[...ancestors, id].join(' → ')}`);
		if (visited.has(id)) return;
		for (const [source] of steppingStoneLinks.get(id) ?? []) visit(source, [...ancestors, id]);
		visited.add(id);
	}
	for (const target of steppingStoneLinks.keys()) visit(target);

	assert.deepEqual(steppingStonesForQuestion('bank-market-day').map(({ id }) => id), ['longest-run', 'bank-warmest-room']);
	for (const path of [
		['square-flooring', 'packing-trays'],
		['adjacent-colours', 'last-two-digits', 'gaps-between-readings', 'stone-removals'],
		['mirror-change', 'next-mirror', 'mirror-prefix'],
		['mirror-change', 'fewest-coins'],
		['roman-run-counts', 'bank-roman-label'],
		['prime-gap-pairs', 'bank-prime-window-count'],
		['labelled-cube-walk', 'cube-trail'],
		['hex-edge-rounds', 'bank-hex-gate-latches', 'bank-shared-hex-edges'],
		['bank-list-expression', 'bank-list-composition'],
		['bank-museum-drawer', 'counter-queue', 'bank-receipt-strip'],
		['bank-covered-length', 'booked-slots'],
		['tri-state-panel', 'bank-three-state-strip'],
		['jump-corridor', 'bank-shortest-corridor-counts', 'nearest-marked-station', 'next-room-layer'],
		['lc-90-subsets-ii', 'stamp-value-pairs', 'two-stamps'],
		['closed-landing', 'lc-70-climbing-stairs']
	]) {
		for (let i = 1; i < path.length; i++) hasStep(path[i - 1], path[i]);
	}
	for (const start of ['next-ticket', 'read-the-label', 'bank-receipt-strip', 'stepping-stones-small']) {
		assert.deepEqual(steppingStonesForQuestion(start), []);
	}
});
