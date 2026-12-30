import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { startAskFixture } from './ask-browser-fixture.mjs';

const bankPage = '/curriculum?view=bank';
const codingLink = (scope, id) => scope.locator(`a[href^="/practice/${id}?"]`);

async function captureBank(page, library, path) {
	if (!path) return;
	await library.evaluate((element) => element.scrollIntoView({ block: 'start' }));
	await page.screenshot({ path });
}

test('all bank rows have a question type and topic, and coding results have runnable cases', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { codingLibrary, searchLibrary } = await vite.ssrLoadModule('/src/lib/curriculum/exercise-library.ts');
	const { roundTopics } = await vite.ssrLoadModule('/src/lib/curriculum/round-one/index.ts');
	const { curriculumText } = await vite.ssrLoadModule('/src/lib/curriculum/text-index.ts');
	const { paperCoverage } = await vite.ssrLoadModule('/src/lib/curriculum/coverage/index.ts');
	const paperParts = new Set(paperCoverage.flatMap(({ year, track, parts }) =>
		parts.map(({ part }) => `${year} Q${track}(${part})`)));
	const { practiceSequence } = await vite.ssrLoadModule('/src/lib/curriculum/sequence.ts');
	const playable = new Set(practiceSequence.map(({ question }) => question.id));
	const topics = new Set(roundTopics.map(({ id }) => id));
	assert.equal(topics.size, 37);
	for (const { question, track, skillId, skillIds } of codingLibrary) {
		assert.ok(playable.has(question.id), question.title);
		assert.ok(question.examples.length && question.tests.length, question.title);
		assert.ok(question.tests.some((item) => !question.examples.some((example) => item.input === example.input)), question.title);
		assert.ok([1, 2, 3].includes(track), question.title);
		assert.equal(skillId, skillIds[0]);
		assert.ok(skillIds.length && skillIds.every(id => topics.has(id)), question.title);
		assert.equal(new Set(skillIds).size, skillIds.length, question.title + ' appears once per topic');
		for (const ref of question.sourceRefs.filter(({ year }) => year)) {
			assert.ok(paperParts.has(`${ref.year} ${ref.question}`), `Unknown paper reference for ${question.id}`);
		}
	}
	const { textRows } = curriculumText(null, { activePaper: null, paperStatusUnavailable: false });
	for (const { id, track, skillIds } of textRows) {
		assert.ok([1, 2, 3].includes(track), id);
		assert.ok(skillIds.length && skillIds.every((skillId) => topics.has(skillId)), id);
	}
	const platformLibrary = codingLibrary.filter(({ source }) => source);
	assert.ok(platformLibrary.length > 0);
	assert.equal(new Set(platformLibrary.map((item) => item.source.url)).size, platformLibrary.length);
	for (const row of platformLibrary) {
		for (const text of [row.question.title, row.source.platform + ' ' + row.source.id]) {
			assert.ok(searchLibrary(codingLibrary, text).includes(row), text);
		}
	}
	for (const [term, id, label] of [
		['CSES1069', 'longest-run', 'CSES 1069'],
		['IPSC 2009 A', 'ipsc-left-to-right-calculator', 'Adapted from IPSC 2009 A'],
		['CF 279B Books', 'bank-radio-window', 'Related problem · Codeforces 279B'],
		['CF1000C', 'bank-covered-length', 'Inspired by Codeforces 1000C'],
		['CF1061C', 'bank-divisible-builds', 'Adapted from Codeforces 1061C']
	]) {
		const row = searchLibrary(codingLibrary, term).find(({ question }) => question.id === id);
		assert.equal(row?.source?.label, label, term);
		assert.ok(row.question.sourceRefs.some((ref) => ref.url === row.source.url && ref.label === row.source.description));
		assert.equal(row.rating.source, 'bio');
	}
	assert.ok(searchLibrary(codingLibrary, 'BIO 2016 Q2(a) Migration').some(({ question }) => question.id === 'relief-cascade'));
	for (const term of ['BIO 2023 Q2(d)', 'BIO 2023 Q2d']) {
		assert.deepEqual(searchLibrary(codingLibrary, term).map(({ question }) => question.id), ['shape-cavities']);
	}
});

test('Explore returns before the timed-paper check and filters protected text when it resolves', { timeout: 10_000 }, async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { load } = await vite.ssrLoadModule('/src/routes/curriculum/+page.server.ts');
	const { load: loadArchive } = await vite.ssrLoadModule('/src/routes/curriculum/papers/+page.server.ts');
	const { promise, resolve } = Promise.withResolvers();
	const parent = async () => ({ paperStatus: promise });
	const initial = await load({ url: new URL('https://bio.invalid/curriculum?view=bank'), parent });
	assert.ok(initial.written instanceof Promise);

	const legacy = loadArchive({ url: new URL('https://bio.invalid/curriculum/papers?written=2024-q1b'), parent });
	const redirect = assert.rejects(legacy, { status: 303, location: '/curriculum/papers/sit/2024' });
	const archive = await loadArchive({
		url: new URL('https://bio.invalid/curriculum/papers'),
		parent: () => assert.fail('The archive shell does not depend on parent status')
	});
	assert.ok(archive.paperNavigation[2024][0].parts.some(({ part }) => part === 'b'));

	resolve({ activePaper: { id: 'sitting', year: 2024, deadline: Date.now() + 600_000 }, paperStatusUnavailable: false });
	const rows = (await initial.written).textRows;
	assert.ok(!rows.some(({ id }) => id.startsWith('2024-')));
	assert.ok(rows.some(({ id }) => id.startsWith('2025-')));
	await redirect;

	const unavailable = await load({
		url: new URL('https://bio.invalid/curriculum?view=bank&kind=written'),
		parent: async () => ({ paperStatus: { activePaper: null, paperStatusUnavailable: true } })
	});
	assert.equal(unavailable.written.unavailable, true);
	assert.ok(unavailable.written.textRows.some(({ id }) => id.startsWith('foundation-')));
	assert.ok(unavailable.written.textRows.every(({ id }) => !/^\d{4}-/.test(id)));
});

test('coding problems are searchable by platform and keep their source links', async (t) => {
	const app = await startAskFixture(t);
	const { page, visit, context } = await app.session('exercise-library', { width: 390, height: 844 });
	try {
		await visit(bankPage);
		const library = page.getByRole('region', { name: 'Problem bank' });
		const types = library.getByRole('group', { name: 'Problem type' });
		assert.equal(await types.getByRole('button').count(), 2);
		await types.getByRole('button', { name: 'Coding problems', exact: true }).waitFor();
		await types.getByRole('button', { name: 'Text problems', exact: true }).waitFor();
		await captureBank(page, library, process.env.BIO_BANK_CODING_SCREENSHOT);
		const search = library.getByRole('searchbox');
		await search.fill('BIO 2016 Q2(a) Migration');
		await codingLink(library, 'relief-cascade').waitFor();
		await library.getByText('BIO 2016 Q2(a)', { exact: true }).first().waitFor();
		assert.equal(await library.locator('a[href^="/curriculum/papers"], a[href^="/text/paper-"]').count(), 0);
		await search.fill('CF 520B');
		const local = codingLink(library, 'cf-520b-two-buttons');
		await local.waitFor();
		await local.getByText('Two Buttons', { exact: true }).waitFor();
		assert.equal(await local.locator('[data-rating]').innerText(), '1400');
		assert.equal(await library.getByRole('link', { name: /Source for Two Buttons/ }).getAttribute('href'), 'https://codeforces.com/problemset/problem/520/B');
		await search.fill('CF279B');
		const related = library.getByRole('link', { name: /Radio window · Related problem · Codeforces 279B/ });
		assert.equal(await related.innerText(), 'Related problem · Codeforces 279B');
		assert.equal(await related.getAttribute('href'), 'https://codeforces.com/problemset/problem/279/B');
		assert.equal(await codingLink(library, 'bank-radio-window').locator('[data-rating]').getAttribute('title'),
			'Estimated Codeforces-scale coding difficulty');

		for (const [searchTerm, title, slug, source] of [
			['LC733', 'Flood Fill', 'lc-733-flood-fill', 'https://leetcode.com/problems/flood-fill/'],
			['CF633A', 'Ebony and Ivory', 'cf-633a-ebony-and-ivory', 'https://codeforces.com/problemset/problem/633/A']
		]) {
			await search.fill(searchTerm);
			const match = codingLink(library, slug);
			await match.getByText(title, { exact: true }).waitFor();
			assert.equal(await library.getByRole('link', { name: 'Source for ' + title }).getAttribute('href'), source);
		}

		await search.fill('LeetCode 1480');
		const runningSum = library.getByRole('link', { name: /Running Sum of 1d Array/ }).filter({ hasText: 'Running Sum of 1d Array' });
		await runningSum.waitFor();
		await page.waitForURL((url) => url.searchParams.get('q') === 'LeetCode 1480');
		const bankUrl = new URL(page.url());
		const workspace = new URL(await runningSum.getAttribute('href'), app.origin);
		assert.equal(workspace.pathname, '/practice/score-after-each-round');
		assert.equal(workspace.searchParams.get('fromBank'), bankUrl.pathname + bankUrl.search);
		await runningSum.click();
		await page.getByRole('heading', { name: 'Running Sum of 1d Array', exact: true }).waitFor();
		assert.equal(await page.getByRole('link', { name: 'Test data · NeuLab' }).getAttribute('href'), '/licenses/leetcode-grading-cases.txt');
		await page.getByLabel('BIO navigation', { exact: true }).click();
		await page.getByRole('link', { name: 'Problem bank', exact: true }).click();
		await page.waitForURL(bankUrl.href);
		assert.equal(await search.inputValue(), 'LeetCode 1480');

		await visit(bankPage);
		await search.fill('CF339A');
		await library.getByText('No problems match your filters.').waitFor();
		assert.equal(await library.locator('a[href^="/practice/"]').count(), 0);
		await library.getByRole('button', { name: 'Clear filters', exact: true }).click();
		await page.waitForURL(new URL(bankPage, app.origin).href);
		await codingLink(library, 'next-ticket').waitFor();
		assert.equal(await search.inputValue(), '');

		const problemLinks = library.locator('a[href^="/practice/"]');
		assert.equal(await problemLinks.count(), 12);
		await library.getByRole('button', { name: 'Show more', exact: true }).click();
		await page.waitForURL((url) => url.searchParams.get('pages') === '2');
		await problemLinks.nth(23).waitFor();
		assert.equal(await problemLinks.count(), 24);
		const moreUrl = page.url();
		const moreProblem = problemLinks.nth(12);
		const path = new URL(await moreProblem.getAttribute('href'), app.origin).pathname;
		await moreProblem.click();
		await page.waitForURL((url) => url.pathname === path);
		await page.getByLabel('BIO navigation', { exact: true }).click();
		await page.getByRole('link', { name: 'Problem bank', exact: true }).click();
		await page.waitForURL(moreUrl);
		await moreProblem.waitFor();
	} finally {
		await context.close();
	}
});

test('the bank combines question, topic and difficulty filters for coding and text problems on a phone', async (t) => {
	const app = await startAskFixture(t);
	const { page, visit, context } = await app.session('exercise-difficulty', { width: 390, height: 844 });
	try {
		await visit(bankPage);
		await page.waitForFunction(() => {
			const heading = document.querySelector('main h1');
			const header = document.querySelector('header:has(> .bar)');
			if (!heading || !header) return false;
			const top = heading.getBoundingClientRect().top;
			return top >= header.getBoundingClientRect().bottom && top < innerHeight;
		});
		const library = page.getByRole('region', { name: 'Problem bank' });
		const search = library.getByRole('searchbox');
		const difficulty = library.getByRole('combobox', { name: 'Difficulty' });
		const topic = library.getByRole('combobox', { name: 'Topic' });
		const track = library.getByRole('combobox', { name: 'BIO question' });
		assert.deepEqual((await difficulty.locator('option').allTextContents()).map((option) => option.trim()),
			['Any difficulty', 'Easy', 'Medium', 'Hard']);

		await search.fill('Next ticket');
		const ticket = codingLink(library, 'next-ticket');
		await ticket.getByText('Easy', { exact: true }).waitFor();
		await difficulty.selectOption({ label: 'Hard' });
		await page.waitForURL(/difficulty=Hard/);
		await ticket.waitFor({ state: 'hidden' });
		await difficulty.selectOption({ label: 'Easy' });
		await ticket.waitFor();

		await search.fill('Word Rank');
		await difficulty.selectOption({ label: 'Hard' });
		await codingLink(library, 'word-rank').getByText('Hard', { exact: true }).waitFor();

		await difficulty.selectOption({ label: 'Any difficulty' });
		await search.fill('Tray Transfers');
		const tray = codingLink(library, 'tray-transfers');
		await tray.getByText('Tray Transfers', { exact: true }).waitFor();
		assert.equal(await topic.locator('option').count(), 38, 'all 37 topics and the unfiltered option');
		await topic.selectOption('1.01');
		await library.getByText('No problems match your filters.').waitFor();
		await topic.selectOption('3.04');
		await tray.getByText('Counting arrangements and groups', { exact: true }).waitFor();
		await topic.selectOption('3.01');
		await tray.getByText('States and legal moves', { exact: true }).waitFor();
		await track.selectOption('3');
		await page.waitForURL((url) => url.searchParams.get('track') === '3' && url.searchParams.get('skill') === '3.01');
		await tray.waitFor();
		await track.selectOption('1');
		await page.waitForURL((url) => url.searchParams.get('track') === '1');
		await tray.waitFor({ state: 'hidden' });
		assert.equal(await topic.inputValue(), '', 'a question change clears an incompatible topic');
		assert.equal(await topic.locator('option[value="3.01"]').count(), 0, 'topics reflect the selected question');
		await page.goBack();
		await page.waitForURL((url) => url.searchParams.get('track') === '3');
		await tray.waitFor();
		assert.equal(await topic.inputValue(), '3.01');
		await page.goForward();
		await page.waitForURL((url) => url.searchParams.get('track') === '1');
		await track.selectOption('');
		await page.waitForURL((url) => !url.searchParams.has('track'));
		await topic.selectOption('3.01');
		await page.waitForURL((url) => url.searchParams.get('skill') === '3.01' && !url.searchParams.has('track'));
		await tray.waitFor();

		await track.selectOption('1');
		await page.waitForURL((url) => url.searchParams.get('track') === '1');
		assert.equal(await topic.locator('option').count(), 13, 'only the 12 Q1 topics and the unfiltered option');
		await topic.selectOption('1.09');
		await search.fill('LC90');
		const subsets = codingLink(library, 'lc-90-subsets-ii');
		await subsets.getByText('Choosing groups without double counting', { exact: true }).waitFor();
		await subsets.getByText('Q1', { exact: true }).waitFor();
		await topic.selectOption('1.02');
		await library.getByRole('button', { name: 'Text problems', exact: true }).click();
		await search.fill('Trace the current and best run');
		const written = library.locator('a[href^="/text/foundation-run-trace"]');
		await written.getByText('Easy', { exact: true }).waitFor();
		assert.equal(await written.locator('[data-rating]').innerText(), '800');
		assert.equal(await topic.inputValue(), '1.02');
		assert.equal(await track.inputValue(), '1');
		assert.equal(await library.getByRole('combobox', { name: 'Status' }).count(), 0);
		await difficulty.selectOption({ label: 'Hard' });
		await library.getByText('No problems match your filters.').waitFor();
		await difficulty.selectOption({ label: 'Easy' });
		await written.waitFor();
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'bank fits a phone');
		await captureBank(page, library, process.env.BIO_BANK_TEXT_SCREENSHOT);
	} finally {
		await context.close();
	}
});
