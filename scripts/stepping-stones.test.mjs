import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('stepping stones cover the intermediate and advanced bank without cycles or dangling links', async (t) => {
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

	for (const { id } of questions) {
		if (['Medium', 'Hard'].includes(codingDifficulty(id))) {
			assert.ok(steppingStoneLinks.has(id), `${id} needs a precise stepping stone`);
		}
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
			assert.ok(related.some(({ id }) => codingDifficultyRating(id).score < targetScore), `${target} needs a lower-rated option`);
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
	assert.ok(steppingStonesForQuestion('bank-hex-gate-latches').some(({ id }) => id === 'bank-shared-hex-edges'));
	assert.ok(steppingStonesForQuestion('hex-edge-rounds').some(({ id }) => id === 'bank-hex-gate-latches'));
	assert.ok(steppingStonesForQuestion('tri-state-panel').some(({ id }) => id === 'bank-three-state-strip'));
	assert.ok(steppingStonesForQuestion('roman-run-counts').some(({ id }) => id === 'bank-roman-label'));
	assert.ok(steppingStonesForQuestion('bank-list-expression').some(({ id }) => id === 'bank-list-composition'));
	assert.ok(steppingStonesForQuestion('prime-gap-pairs').some(({ id }) => id === 'bank-prime-window-count'));
	assert.ok(steppingStonesForQuestion('jump-corridor').some(({ id }) => id === 'bank-shortest-corridor-counts'));
});
