import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { startAskFixture } from './ask-browser-fixture.mjs';

async function captureBank(page, library, path) {
	if (!path) return;
	await library.evaluate((element) => element.scrollIntoView({ block: 'start' }));
	await page.screenshot({ path });
}

test('every coding library result is playable and has examples and independent test cases', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { codingLibrary, searchLibrary } = await vite.ssrLoadModule('/src/lib/curriculum/exercise-library.ts');
	const { practiceSequence } = await vite.ssrLoadModule('/src/lib/curriculum/sequence.ts');
	const playable = new Set(practiceSequence.map(({ question }) => question.id));
	for (const { question } of codingLibrary) {
		assert.ok(playable.has(question.id), question.title);
		assert.ok(question.examples.length && question.tests.length, question.title);
		assert.ok(question.tests.some((item) => !question.examples.some((example) => item.input === example.input)), question.title);
	}
	const platformLibrary = codingLibrary.filter(({ source }) => source);
	assert.ok(platformLibrary.length > 0);
	assert.equal(new Set(platformLibrary.map((item) => item.source.url)).size, platformLibrary.length);
	for (const row of platformLibrary) {
		for (const text of [row.question.title, row.source.platform + ' ' + row.source.id]) {
			assert.ok(searchLibrary(codingLibrary, text).includes(row), text);
		}
	}
});

test('coding problems are searchable by platform and keep their source links', async (t) => {
	const app = await startAskFixture(t);
	const { page, visit, context } = await app.session('exercise-library', { width: 390, height: 844 });
	try {
		await visit('/curriculum#exercises');
		const library = page.getByRole('region', { name: 'Problem bank' });
		const types = library.getByRole('group', { name: 'Problem type' });
		assert.equal(await types.getByRole('button').count(), 2);
		await types.getByRole('button', { name: 'Coding problems', exact: true }).waitFor();
		await types.getByRole('button', { name: 'Text problems', exact: true }).waitFor();
		await captureBank(page, library, process.env.BIO_BANK_CODING_SCREENSHOT);
		const search = library.getByRole('searchbox');
		await search.fill('CF 520B');
		const local = library.locator('a[href="/practice/cf-520b-two-buttons"]');
		await local.waitFor();
		await local.getByText('Two Buttons', { exact: true }).waitFor();
		assert.equal(await library.getByRole('link', { name: /Source for Two Buttons/ }).getAttribute('href'), 'https://codeforces.com/problemset/problem/520/B');

		for (const [searchTerm, title, slug, source] of [
			['LC733', 'Flood Fill', 'lc-733-flood-fill', 'https://leetcode.com/problems/flood-fill/'],
			['CF633A', 'Ebony and Ivory', 'cf-633a-ebony-and-ivory', 'https://codeforces.com/problemset/problem/633/A']
		]) {
			await search.fill(searchTerm);
			const match = library.locator(`a[href="/practice/${slug}"]`);
			await match.getByText(title, { exact: true }).waitFor();
			assert.equal(await library.getByRole('link', { name: 'Source for ' + title }).getAttribute('href'), source);
		}

		await search.fill('LeetCode 1480');
		const runningSum = library.getByRole('link', { name: /Running Sum of 1d Array/ }).filter({ hasText: 'Running Sum of 1d Array' });
		await runningSum.waitFor();
		assert.equal(await runningSum.getAttribute('href'), '/practice/score-after-each-round');
		await runningSum.click();
		await page.getByRole('heading', { name: 'Running Sum of 1d Array', exact: true }).waitFor();
		assert.equal(await page.getByRole('link', { name: 'Test data · NeuLab' }).getAttribute('href'), '/licenses/leetcode-grading-cases.txt');

		await visit('/curriculum#exercises');
		await search.fill('CF339A');
		await library.getByText('No problems match your search.').waitFor();
		assert.equal(await library.getByRole('link').count(), 0);
	} finally {
		await context.close();
	}
});

test('the bank filters difficulty for coding and text problems on a phone', async (t) => {
	const app = await startAskFixture(t);
	const { page, visit, context } = await app.session('exercise-difficulty', { width: 390, height: 844 });
	try {
		await visit('/curriculum?topic=scan-input#exercises');
		await page.waitForFunction(() => {
			const heading = document.querySelector('#bank-heading');
			const navigation = document.querySelector('nav[aria-label="Main navigation"]');
			if (!heading || !navigation) return false;
			const top = heading.getBoundingClientRect().top;
			return top >= navigation.getBoundingClientRect().bottom && top < innerHeight;
		});
		const library = page.getByRole('region', { name: 'Problem bank' });
		const search = library.getByRole('searchbox');
		const difficulty = library.getByRole('combobox', { name: 'Difficulty' });
		assert.deepEqual((await difficulty.locator('option').allTextContents()).map((option) => option.trim()),
			['Any difficulty', 'Easy', 'Medium', 'Hard']);

		await search.fill('Next ticket');
		const ticket = library.locator('a[href="/practice/next-ticket"]');
		await ticket.getByText('Easy', { exact: true }).waitFor();
		await difficulty.selectOption({ label: 'Hard' });
		await page.waitForURL(/difficulty=Hard/);
		await ticket.waitFor({ state: 'hidden' });
		await difficulty.selectOption({ label: 'Easy' });
		await ticket.waitFor();

		await search.fill('Word Rank');
		await difficulty.selectOption({ label: 'Hard' });
		await library.locator('a[href="/practice/word-rank"]').getByText('Hard', { exact: true }).waitFor();

		await difficulty.selectOption({ label: 'Any difficulty' });
		await search.fill('Tray Transfers');
		const tray = library.locator('a[href="/practice/tray-transfers"]');
		await tray.getByText('Tray Transfers', { exact: true }).waitFor();
		await library.getByRole('combobox', { name: 'Skill' }).selectOption('scan-input');
		await library.getByText('No problems match your search.').waitFor();
		await library.getByRole('combobox', { name: 'Skill' }).selectOption('shortest-routes');
		await tray.waitFor();

		await library.getByRole('button', { name: 'Text problems', exact: true }).click();
		await search.fill('Trace the current and best run');
		const written = library.locator('a[href^="/text/foundation-run-trace"]');
		await written.getByText('Easy', { exact: true }).waitFor();
		assert.equal(await library.getByRole('combobox', { name: 'Skill' }).count(), 0);
		await difficulty.selectOption({ label: 'Hard' });
		await library.getByText('No problems match your search.').waitFor();
		await difficulty.selectOption({ label: 'Easy' });
		await written.waitFor();
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'bank fits a phone');
		await captureBank(page, library, process.env.BIO_BANK_TEXT_SCREENSHOT);
	} finally {
		await context.close();
	}
});
