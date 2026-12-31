import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

const questions = [
	'vote-cards', 'square-flooring', 'next-ticket', 'counter-queue', 'nearest-marked-station',
	'separated-picks', 'display-reading', 'longest-run', 'lc-394-decode-string', 'gaps-between-readings'
];

function solve(questionId, i, passed = true) {
	return { questionId, attemptId: questionId + '-' + i, recordedAt: new Date(Date.UTC(2026, 11, 1 + i, 23, 30)).toISOString(),
		utcOffsetMinutes: 60, passed, passedCases: +passed, totalCases: 1 };
}

test('Problem ratings track first solves and can be explored by keyboard, pointer and touch', { timeout: 90_000 }, async t => {
	const app = await startAskFixture(t);
	const { ratedSolves, ratingHistory } = await app.loadModule('/src/lib/progress/rating-history.ts');
	const { addAttempt } = await app.loadModule('/src/lib/progress/model.ts');
	const { questions: all } = await app.loadModule('/src/lib/curriculum/index.ts');
	const progress = {};
	const submit = attempt => { progress[attempt.questionId] = addAttempt(progress[attempt.questionId], attempt); };
	submit(solve('unknown', 2));
	submit(solve('two-baskets', 1, false));
	assert.deepEqual(ratedSolves({ 'packing-trays': addAttempt(undefined, { ...solve('packing-trays', 1), recordedAt: 'invalid' }) }), []);
	submit(solve('vote-cards', 12));
	for (const [i, question] of questions.entries()) submit(solve(question, i));
	submit(solve('vote-cards', 13, false));
	const solves = ratedSolves(progress);
	assert.deepEqual(solves.map(item => item.id), questions);
	assert.equal(solves[0].day, '2026-12-02');
	assert.equal(solves[0].rating.source, 'codeforces');
	assert.equal(solves[2].rating.source, 'bio');
	const history = ratingHistory(solves);
	assert.equal(history.peak, 1400);
	assert.equal(history.recent, 1060);
	assert.equal(history.change, 140);
	assert.equal(history.points[3].averageY, undefined);
	assert.ok(history.points.every(p => p.y >= 0 && p.y <= 100));
	assert.equal(ratingHistory(solves, 3).count, 1);
	assert.equal(ratingHistory(solves, 3).change, undefined);
	assert.equal(ratingHistory([]).recent, undefined);
	const dense = ratingHistory(ratedSolves(Object.fromEntries(all.map(({ id }, i) => [id, addAttempt(undefined, solve(id, i))]))));
	assert.ok(dense.count > 200);
	assert.ok(dense.points.every(p => p.y >= 0 && p.y <= 100 && p.x >= 0 && p.x <= 100));
	for (const width of [320, 390, 1280]) {
		const { page, context } = await app.session('ratings-' + width, { width, height: 915 });
		const sync = Promise.withResolvers();
		try {
			await context.route('**/api/activity/summary', route => route.fulfill({ json: { days: [] } }));
			await context.route('**/api/progress', async route => {
				await sync.promise;
				await route.fulfill({ json: { progress } });
			});
			await page.goto('/progress', { waitUntil: 'domcontentloaded' });
			const chart = page.getByRole('region', { name: 'Problem ratings' });
			await chart.getByText('Loading problem ratings…').waitFor();
			sync.resolve();
			const slider = chart.getByRole('slider');
			const link = chart.getByRole('link');
			await slider.waitFor();
			assert.equal(await link.getAttribute('href'), '/practice/gaps-between-readings');
			await chart.getByText('+140 vs previous 5').waitFor();
			await chart.scrollIntoViewIfNeeded();
			for (const colorScheme of ['light', 'dark']) {
				await page.emulateMedia({ colorScheme });
				assert.ok(await chart.evaluate(node => node.scrollWidth <= node.clientWidth));
				if (process.env.BIO_RATING_SCREENSHOTS) await chart.screenshot({
					path: join(process.env.BIO_RATING_SCREENSHOTS, 'ratings-' + width + '-' + colorScheme + '.png')
				});
			}
			await slider.press('Home');
			assert.equal(await link.getAttribute('href'), '/practice/vote-cards');
			assert.match(await chart.innerText(), /2 Dec 2026 · Q1 · Codeforces/);
			await chart.getByRole('button', { name: 'Next rated solve' }).click();
			assert.equal(await link.getAttribute('href'), '/practice/square-flooring');
			const rect = await slider.boundingBox();
			const target = [rect.x + rect.width * 5/9, rect.y + rect.height / 2];
			if (width < 600) await page.touchscreen.tap(...target);
			else await page.mouse.click(...target);
			assert.equal(await link.getAttribute('href'), '/practice/separated-picks');
			assert.ok(await chart.locator('[data-rating="1400"]').isVisible());
			await slider.press('End');
			await chart.getByRole('button', { name: 'Show highest rated solve, 1400' }).click();
			assert.equal(await link.getAttribute('href'), '/practice/separated-picks');
			await chart.getByRole('button', { name: 'Q3' }).click();
			assert.equal(await link.getAttribute('href'), '/practice/nearest-marked-station');
			assert.equal(await slider.count(), 0);
			assert.match(await chart.innerText(), /BIO estimate/);
		} finally {
			sync.resolve();
			await context.close();
		}
	}
});
