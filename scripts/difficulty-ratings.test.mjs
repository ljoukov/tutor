import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('difficulty ratings cover every listed problem exactly once', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { difficulties, codingDifficulty, writtenDifficulty } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty.ts');
	const { questions, questionTrack } = await vite.ssrLoadModule('/src/lib/curriculum/index.ts');
	const { codingLibrary, searchLibrary } = await vite.ssrLoadModule('/src/lib/curriculum/exercise-library.ts');
	const { curriculumText } = await vite.ssrLoadModule('/src/lib/curriculum/text-index.ts');
	const { trackOneRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-one.ts');
	const { trackTwoRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-two.ts');
	const { trackThreeRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-three.ts');
	const { writtenRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/written.ts');
	const { textRows, lessonText } = curriculumText(null, { activePaper: null, paperStatusUnavailable: false });

	assert.deepEqual(difficulties, ['Easy', 'Medium', 'Hard']);
	for (const [index, ratings] of [trackOneRatings, trackTwoRatings, trackThreeRatings].entries()) {
		const known = questions.filter((question) => questionTrack(question) === index + 1).map(({ id }) => id);
		assert.deepEqual(Object.values(ratings).flat().sort(), known.sort(), `Coding Q${index + 1}`);
	}
	assert.deepEqual(codingLibrary.map(({ question }) => question.id).sort(), questions.map(({ id }) => id).sort());
	assert.deepEqual(Object.values(writtenRatings).flat().sort(), textRows.map(({ id }) => id).sort());

	for (const row of codingLibrary) {
		assert.ok(difficulties.includes(row.difficulty), row.question.title);
		assert.equal(row.difficulty, codingDifficulty(row.question.id), row.question.title);
		assert.ok(searchLibrary([row], row.difficulty).includes(row), row.question.title);
	}
	for (const row of [...textRows, ...lessonText]) {
		assert.ok(difficulties.includes(row.difficulty), row.title);
		assert.equal(row.difficulty, writtenDifficulty(row.id), row.title);
	}

	assert.equal(codingDifficulty('next-ticket'), 'Easy');
	assert.equal(codingDifficulty('cf-520b-two-buttons'), 'Medium');
	assert.equal(codingDifficulty('word-rank'), 'Hard');
	assert.equal(codingDifficulty('lc-902-digit-set'), 'Hard');
	assert.equal(codingDifficulty('single-drop-rank'), 'Hard');
	assert.equal(writtenDifficulty('foundation-run-trace'), 'Easy');
});
