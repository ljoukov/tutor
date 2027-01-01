import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('difficulty ratings and explanations cover every listed problem exactly once', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { difficulties, codingDifficulty, codingDifficultyRating, writtenDifficulty, writtenDifficultyRating } =
		await vite.ssrLoadModule('/src/lib/curriculum/difficulty.ts');
	const { questions, questionTrack } = await vite.ssrLoadModule('/src/lib/curriculum/index.ts');
	const { codingLibrary, searchLibrary } = await vite.ssrLoadModule('/src/lib/curriculum/exercise-library.ts');
	const { curriculumText } = await vite.ssrLoadModule('/src/lib/curriculum/text-index.ts');
	const { trackOneRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-one.ts');
	const { trackTwoRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-two.ts');
	const { trackThreeRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/track-three.ts');
	const { writtenRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/written.ts');
	const { paperWrittenRatings } = await vite.ssrLoadModule('/src/lib/curriculum/difficulty-ratings/paper-written.ts');
	const { writtenSubjects } = await vite.ssrLoadModule('/src/lib/curriculum/written.ts');
	const { textRows, lessonText } = curriculumText(null, { activePaper: null, paperStatusUnavailable: false });

	assert.deepEqual(difficulties, ['Easy', 'Medium', 'Hard']);
	const ratedIds = (ratings) => Object.values(ratings).flatMap((problems) => Object.keys(problems)).sort();
	for (const [index, ratings] of [trackOneRatings, trackTwoRatings, trackThreeRatings].entries()) {
		const known = questions.filter((question) => questionTrack(question) === index + 1).map(({ id }) => id);
		assert.deepEqual(ratedIds(ratings), known.sort(), `Coding Q${index + 1}`);
	}
	assert.deepEqual(codingLibrary.map(({ question }) => question.id).sort(), questions.map(({ id }) => id).sort());
	assert.deepEqual(ratedIds(writtenRatings), textRows.map(({ id }) => id).sort());
	const subjects = writtenSubjects();
	assert.deepEqual(ratedIds(writtenRatings), subjects.filter(({ kind }) => kind === 'practice').map(({ id }) => id).sort());
	const officialIds = subjects.filter(({ kind }) => kind === 'paper').map(({ id }) => id).sort();
	assert.deepEqual(Object.keys(paperWrittenRatings).map((id) => 'paper-' + id).sort(), officialIds);
	function checkReason(reason, id) {
		assert.ok(reason?.trim() && reason.length <= 200, id);
		assert.doesNotMatch(reason, /^(?:why|difficulty|(?:this problem is )?(?:easy|medium|hard) because)\b/iu, id);
	}
	function checkScore(rating, id) {
		assert.ok(rating && Number.isInteger(rating.score) && rating.score >= 800 && rating.score % 100 === 0, id);
	}

	const codingScores = new Map(difficulties.map((difficulty) => [difficulty, new Set()]));
	for (const row of codingLibrary) {
		const { id, title } = row.question;
		const rating = codingDifficultyRating(id);
		assert.ok(difficulties.includes(row.difficulty), title);
		assert.equal(row.difficulty, codingDifficulty(id), title);
		checkReason(rating?.reason, id);
		checkScore(rating, id);
		codingScores.get(row.difficulty).add(rating.score);
		assert.ok(rating.source === 'bio' || (rating.source === 'codeforces' && row.source?.platform === 'Codeforces'), id);
		assert.ok(searchLibrary([row], row.difficulty).includes(row), title);
		assert.ok(searchLibrary([row], String(rating.score)).includes(row), title);
	}
	assert.ok([...codingScores.values()].every((scores) => scores.size >= 3));
	for (const row of [...textRows, ...lessonText]) {
		const rating = writtenDifficultyRating(row.id);
		assert.ok(difficulties.includes(row.difficulty), row.title);
		assert.equal(row.difficulty, writtenDifficulty(row.id), row.title);
		checkReason(rating?.reason, row.id);
		checkScore(rating, row.id);
		assert.equal(rating.source, 'written', row.id);
	}
	for (const id of officialIds) {
		const rating = writtenDifficultyRating(id);
		checkReason(rating?.reason, id);
		checkScore(rating, id);
		assert.equal(rating.source, 'written', id);
	}
	assert.equal(writtenDifficultyRating('2019-q3d')?.score, 900);
	assert.equal(writtenDifficultyRating('paper-2019-q3d')?.score, 1500);

	// Published scores apply only to equivalent tasks with comparable limits.
	const published = { '231A': 800, '4A': 800, '1A': 1000, '71A': 800, '266A': 800, '266B': 800,
		'144A': 800, '633A': 1100, '520B': 1400 };
	assert.deepEqual(Object.fromEntries(codingLibrary.filter(({ rating }) => rating.source === 'codeforces')
		.map(({ source, rating }) => [source.id, rating.score])), published);
	assert.equal(codingDifficultyRating('bank-radio-window')?.source, 'bio');
	// Both schedules in Depot openings repeat within 50 × 50 minutes of arrival.
	// Two departures also has offsets, longer periods and a deadline.
	assert.ok(codingDifficultyRating('bank-depot-openings').score < codingDifficultyRating('bank-two-departures').score);
	// Counting every joint event adds a second constraint to finding the first.
	assert.ok(codingDifficultyRating('bank-two-departures').score < codingDifficultyRating('seal-press-timings').score);
	// Sparse endpoints and timed interval restrictions are adapted tasks, with local estimates.
	for (const id of ['bank-covered-length', 'bank-channel-calibration']) {
		assert.equal(codingDifficultyRating(id).source, 'bio');
		assert.ok(codingDifficultyRating(id).score > codingDifficultyRating('bank-reservoir-readings').score);
	}
	const { adaptiveExercise } = await vite.ssrLoadModule('/src/lib/curriculum/skills.ts');
	assert.equal(adaptiveExercise('bank-signal-patterns').context, adaptiveExercise('roll-call-cards').context);
	assert.equal(codingDifficulty('bank-signal-patterns'), codingDifficulty('roll-call-cards'));
	assert.equal(codingDifficultyRating('bank-signal-patterns').score, codingDifficultyRating('roll-call-cards').score);
	assert.equal(codingDifficulty('next-ticket'), 'Easy');
	assert.equal(codingDifficulty('cf-520b-two-buttons'), 'Medium');
	assert.equal(codingDifficulty('word-rank'), 'Hard');
	assert.equal(codingDifficulty('lc-902-digit-set'), 'Hard');
	assert.equal(codingDifficulty('single-drop-rank'), 'Hard');
	assert.equal(writtenDifficulty('foundation-run-trace'), 'Easy');
});
