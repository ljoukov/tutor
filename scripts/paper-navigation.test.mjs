import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Round One papers keep the original questions and their practice separate', { timeout: 180_000 }, async t => {
	const app = await startAskFixture(t);
	const { paperNavigation } = await app.loadModule('/src/lib/server/paper-navigation.ts');
	const { paperCoverage } = await app.loadModule('/src/lib/curriculum/coverage/index.ts');
	const { paperPartHref, paperSourceLabels } = await app.loadModule('/src/lib/papers/navigation.ts');
	const { findQuestion } = await app.loadModule('/src/lib/curriculum/index.ts');
	const { findWrittenSubject } = await app.loadModule('/src/lib/curriculum/written.ts');
	const { textProblemContext } = await app.loadModule('/src/lib/curriculum/text-problems.ts');

	await t.test('all 215 parts retain their marks and lead to the original task', async () => {
		const destinations = new Set();
		assert.equal(Object.keys(paperNavigation).length, 20);
		assert.doesNotMatch(JSON.stringify(paperNavigation), /"(?:answer|prompt|tests|writtenPractice|answerUrl)":/);
		for (const { year, track, parts } of paperCoverage) {
			const entry = paperNavigation[year].find(q => q.number === track);
			assert.deepEqual(entry.parts, parts.map(({ part, marks }) => ({ part, marks })));
			assert.ok(entry.practice.length > 0);
			for (const exercise of entry.practice) {
				assert.ok(findQuestion(exercise.id).sourceRefs.flatMap(paperSourceLabels)
					.includes(`${year} Q${track}(a)`), year + ' ' + exercise.id);
			}
			for (const { part } of parts) {
				const href = paperPartHref(year, track, part);
				destinations.add(href);
				if (part === 'a') {
					assert.equal(href, `/curriculum/papers/${year}/q${track}`);
				} else {
					const id = new URL(href, app.origin).pathname.split('/').at(-1);
					assert.equal(findWrittenSubject(id).kind, 'paper');
					assert.equal(id, `paper-${year}-q${track}${part}`);
				}
			}
		}
		assert.equal(destinations.size, 215);
		assert.equal(textProblemContext(findWrittenSubject('paper-2026-q1c')).coding.id, 'tile-frontier');
		assert.equal(textProblemContext(findWrittenSubject('paper-2023-q3c')).coding.id, 'shunting-rounds');
	});

	await t.test('original and adapted written practice both return to the coding exercise', async () => {
		const { load } = await app.loadModule('/src/routes/text/[id]/+page.server.ts');
		const parent = () => ({ paperStatus: { activePaper: null, paperStatusUnavailable: false } });
		for (const id of ['2023-q3c', 'paper-2023-q3c']) {
			const url = new URL('/text/' + id + '?from=practice&exercise=shunting-rounds&topic=3.03', app.origin);
			const data = await load({ params: { id }, url, parent, locals: {} });
			assert.equal(data.textBack.href, '/practice/shunting-rounds?topic=3.03');
			assert.equal(data.paperLinks, null);
			assert.equal(new URL(data.relatedHref, app.origin).searchParams.get('exercise'), 'shunting-rounds');
		}
	});

	await t.test('invalid and locked questions cannot open as a separate reader', async () => {
		const { load } = await app.loadModule('/src/routes/curriculum/papers/[year]/[question]/+page.server.ts');
		const read = (year, question, paperStatus) => load({ params: { year, question }, parent: () => ({ paperStatus }) });
		await assert.rejects(read('2002', 'q1'), { status:404 });
		await assert.rejects(read('2026', 'q4'), { status:404 });
		await assert.rejects(read('2026', 'q2', { activePaper: { year:2026 } }),
			{ status:303, location:'/curriculum/papers/sit/2026' });
		await assert.rejects(read('2025', 'q3', { activePaper: { year:2026 } }),
			{ status:303, location:'/curriculum/papers/sit/2026' });
		await assert.rejects(read('2026', 'q1', { paperStatusUnavailable:true }), { status:503 });
	});

	const source = await app.browser.newPage();
	await source.setContent([1,2,3,4,5].map(n => '<p style="break-after:page">Sample ' + n + '</p>').join(''));
	const pdf = await source.pdf();
	await source.close();
	for (const width of [390, 1280]) {
		await t.test('same-year links, practice, and scratchpad at ' + width + 'px', async () => {
			const { page, visit, context } = await app.session('paper-nav-' + width, { width, height:900 });
			try {
				const errors = [];
				page.on('pageerror', e => errors.push(e.message));
				await page.route('**/api/text-completions*', route => route.fulfill({ json:{ completion:null } }));
				await page.route('**/curriculum/papers/source/*', route => route.fulfill({ contentType:'application/pdf', body:pdf }));
				await page.emulateMedia({colorScheme:width < 600 ? 'dark' : 'light'});
				await visit('/curriculum/papers');
				const current = page.locator('#paper-2026');
				const nav = page.getByRole('navigation', { name:'2026 paper questions' });
				const link = (parent, part) => parent.getByRole('link', {name:'Open 2026 Q' + part, exact:true});
				const checkNavigation = async part => {
					await nav.locator(`a[aria-current="page"][aria-label="Open 2026 Q${part}"]`).waitFor();
					assert.equal(await nav.locator('a').count(), 11);
					assert.equal(await link(nav, part).getAttribute('aria-current'), 'page');
					assert.equal(await nav.locator('[aria-current="page"]').count(), 1);
					assert.ok(await nav.evaluate(node => node.scrollWidth <= node.clientWidth && document.documentElement.scrollWidth <= innerWidth));
				};
				await link(current, '2(d)').waitFor();
				for (const year of [2021, 2018]) {
					const reserved = page.locator('#paper-' + year);
					await page.getByRole('button', { name: 'Show reserved ' + year + ' paper' }).click();
					await page.waitForURL(url => url.hash === '#paper-' + year);
					await reserved.getByRole('link', { name: 'Start ' + year + ' timed paper' }).waitFor();
					assert.equal(await reserved.locator('li, a[aria-label^="Open "]').count(), 0);
					assert.ok(!(await reserved.innerText()).includes(paperNavigation[year][0].title));
					await reserved.getByRole('button', { name: 'Reveal ' + year + ' for practice' }).click();
					await reserved.getByRole('link', { name: 'Open ' + year + ' Q1(a)' }).waitFor();
				}
				assert.equal(await page.locator('.papers a[aria-label^="Open "]').count(), 215);
				assert.equal(await current.getByRole('link', { name:'Open 2026 Q1(d)' }).count(), 0);
				await page.getByRole('searchbox').fill('2026 Q2(d)');
				assert.equal(await current.locator('li').count(), 1);
				await link(current, '2(d)').click();
				await checkNavigation('2(d)');
				assert.equal(await page.getByRole('link', { name:'Next · Q3(a)', includeHidden:true }).getAttribute('href'), '/curriculum/papers/2026/q3');
				await link(nav, '1(a)').click();
				await checkNavigation('1(a)');
				await page.getByText('Sample 2', { exact:true }).waitFor({ state:'attached' });
				const toggle = page.getByRole('button', { name:'Python scratchpad', exact:true });
				await toggle.click();
				const editor = page.getByRole('textbox', { name:'Python editor' });
				await editor.fill('print(42)');
				await link(nav, '3(a)').click();
				await checkNavigation('3(a)');
				await page.getByText('Sample 5', { exact:true }).waitFor({ state:'attached' });
				if (await toggle.isVisible()) await toggle.click();
				assert.equal((await editor.innerText()).trim(), '');
				await link(nav, '1(a)').click();
				await checkNavigation('1(a)');
				if (await toggle.isVisible()) await toggle.click();
				await editor.getByText('print(42)').waitFor();
				await page.getByRole('navigation', {name:'Related coding practice'}).locator('a').first().click();
				const sources = page.locator('.paper-references');
				await sources.waitFor();
				assert.match(await sources.innerText(), /2026 Q1\(a\).*2026 Q1\(b\)/);
				assert.equal(await page.locator('main a[href^="/curriculum/papers"]').count(), 0);
				await page.goBack();
				await checkNavigation('1(a)');
				await link(nav, '1(b)').click();
				await checkNavigation('1(b)');
				await page.getByRole('link', {name:'Practice variant', exact:true}).click();
				await page.waitForURL('**/text/2026-q1b?**');
				await page.getByText(/Practice variant of/).waitFor();
				assert.equal(await nav.count(), 0);
				assert.deepEqual(errors, []);
			} finally { await context.close(); }
		});
	}
});
