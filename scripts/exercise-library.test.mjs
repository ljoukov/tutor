import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('every coding library result is playable and has examples and independent test cases', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false } });
	t.after(() => vite.close());
	const { pythonLibrary, platformLibrary, searchLibrary } = await vite.ssrLoadModule('/src/lib/curriculum/exercise-library.ts');
	const { practiceSequence } = await vite.ssrLoadModule('/src/lib/curriculum/sequence.ts');
	const playable = new Set(practiceSequence.map(({ question }) => question.id));
	for (const { question } of pythonLibrary) {
		assert.ok(playable.has(question.id), question.title);
		assert.ok(question.examples.length && question.tests.length, question.title);
		assert.ok(question.tests.some((item) => !question.examples.some((example) => item.input === example.input)), question.title);
	}
	assert.ok(platformLibrary.length > 0);
	assert.equal(new Set(platformLibrary.map((item) => item.source.url)).size, platformLibrary.length);
	for (const row of platformLibrary) {
		for (const text of [row.question.title, row.source.platform + ' ' + row.source.id]) {
			for (const collection of [platformLibrary, pythonLibrary]) assert.ok(searchLibrary(collection, text).includes(row), text);
		}
	}
});

test('a platform task opens locally from both filters and keeps its original source', async (t) => {
	const app = await startAskFixture(t);
	const { page, visit, context } = await app.session('exercise-library', { width: 390, height: 844 });
	try {
		await visit('/curriculum#exercises');
		const library = page.getByRole('region', { name: 'Problem bank' });
		const search = library.getByRole('searchbox');
		await search.fill('CF 520B');
		const local = library.getByRole('link', { name: /Two Buttons/ }).filter({ hasText: 'Two Buttons' });
		await local.waitFor();
		assert.equal(await local.getAttribute('href'), '/practice/cf-520b-two-buttons');
		await library.getByRole('button', { name: 'LeetCode & Codeforces' }).click();
		assert.equal(await search.inputValue(), 'CF 520B');
		assert.equal(await local.count(), 1);
		assert.equal(await library.getByRole('link', { name: /Source for Two Buttons/ }).getAttribute('href'), 'https://codeforces.com/problemset/problem/520/B');

		for (const [searchTerm, title, slug, source] of [
			['LC733', 'Flood Fill', 'lc-733-flood-fill', 'https://leetcode.com/problems/flood-fill/'],
			['CF633A', 'Ebony and Ivory', 'cf-633a-ebony-and-ivory', 'https://codeforces.com/problemset/problem/633/A']
		]) {
			await search.fill(searchTerm);
			const match = library.getByRole('link', { name: new RegExp(title) }).filter({ hasText: title });
			await match.waitFor();
			assert.equal(await match.getAttribute('href'), '/practice/' + slug);
			assert.equal(await library.getByRole('link', { name: 'Source for ' + title }).getAttribute('href'), source);
		}

		await search.fill('LeetCode 1480');
		const runningSum = library.getByRole('link', { name: /Running Sum of 1d Array/ }).filter({ hasText: 'Running Sum of 1d Array' });
		await runningSum.waitFor();
		assert.equal(await runningSum.getAttribute('href'), '/practice/score-after-each-round');
		await library.getByRole('button', { name: 'Python', exact: true }).click();
		await search.fill('running sum of 1d array');
		await runningSum.click();
		await page.getByRole('heading', { name: 'Running Sum of 1d Array', exact: true }).waitFor();
		assert.equal(await page.getByRole('link', { name: 'Test data · NeuLab' }).getAttribute('href'), '/licenses/leetcode-grading-cases.txt');

		await visit('/curriculum#exercises');
		await library.getByRole('button', { name: 'LeetCode & Codeforces' }).click();
		await search.fill('CF339A');
		await library.getByText('No problems match your search.').waitFor();
		assert.equal(await library.getByRole('link').count(), 0);

		await visit('/curriculum?topic=scan-input#exercises');
		await search.fill('Tray Transfers');
		const tray = library.getByRole('link', { name: /Tray Transfers/i });
		await tray.waitFor();
		await library.getByRole('combobox', { name: 'Skill' }).selectOption('scan-input');
		await page.waitForURL(/skill=scan-input/);
		await library.getByText('No problems match your search.').waitFor();
		await library.getByRole('combobox', { name: 'Skill' }).selectOption('shortest-routes');
		await page.waitForURL(/skill=shortest-routes/);
		await tray.waitFor();
		await library.getByRole('combobox', { name: 'Difficulty' }).selectOption('Core');
		await page.waitForURL(/difficulty=Core/);
		await library.getByText('No problems match your search.').waitFor();
		await library.getByRole('combobox', { name: 'Difficulty' }).selectOption('Stretch');
		await page.waitForURL(/difficulty=Stretch/);
		await tray.waitFor();
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'bank fits a phone');
	} finally {
		await context.close();
	}
});
