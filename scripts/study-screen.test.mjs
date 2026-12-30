import assert from 'node:assert/strict';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { clickClientLink, resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

const gate = page => page.getByRole('heading', { name: 'Full screen required' });
const enter = page => page.getByRole('button', { name: 'Enter full screen', exact: true });
const pick = page => page.getByRole('combobox', { name: 'What interrupted you?' });
const waitFrame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const photo = (page, name) => process.env.BIO_SCREEN_SHOTS && page.screenshot({ path: join(process.env.BIO_SCREEN_SHOTS, name + '.png') });

test('full screen is required only for work, across direct links and in-app navigation', {timeout: 180_000}, async t => {
	const app = await startAskFixture(t, { realFullscreen: true });
	for (const width of [390, 1280]) await t.test('reload and resume at ' + width, async () => {
		const { page, context, visit } = await app.session('screen-' + width, { width, height: 844 });
		try {
			await context.route('**/api/python/draft?*', route => route.fulfill({json:{draft:null,assisted:false}}));
			await page.addInitScript(() => {
				window.shifts = [];
				new PerformanceObserver(list => {
					for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shifts.push(entry.value);
				}).observe({ type:'layout-shift', buffered:true });
			});
			const button = page.getByRole('button', { name: 'Enter fullscreen', exact: true });
			for (const colorScheme of ['light','dark']) {
				await page.emulateMedia({ colorScheme });
				const release = Promise.withResolvers();
				await page.route('**/api/progress', async route => { await release.promise; await route.fulfill({json:{progress:{}}}); }, { times: 1 });
				const loading = visit('/practice/next-ticket');
				try {
					await gate(page).waitFor({timeout:60_000});
					await page.evaluate(() => document.fonts.ready);
					await waitFrame(page);
					const before = await button.boundingBox();
					const prompt = await enter(page).boundingBox();
					release.resolve();
					await loading;
					await waitFrame(page);
					assert.deepEqual(await button.boundingBox(), before);
					assert.deepEqual(await enter(page).boundingBox(), prompt);
					assert.ok(await page.evaluate(() => window.shifts.reduce((a,b) => a+b,0) < .02 && document.documentElement.scrollWidth <= innerWidth));
					assert.equal(await page.locator('[data-protected-statement], .cm-editor').count(), 0);
					await photo(page, 'full-screen-' + width + '-' + colorScheme);
				} finally { release.resolve(); }
			}
			await enter(page).click();
			await page.getByRole('heading', { name: 'Next ticket' }).waitFor();
			await page.getByRole('button', { name: 'Exit fullscreen', exact: true }).click();
			await pick(page).waitFor();
			assert.equal(await page.locator('[data-protected-statement]:visible').count(), 0);
			await photo(page, 'paused-' + width);
			await button.click();
			await page.waitForFunction(() => Boolean(document.fullscreenElement));
			assert.equal(await pick(page).isVisible(), true, 'header must not bypass the question');
			await resumeStudy(page);
			await page.getByRole('heading', { name: 'Next ticket' }).waitFor();
			await page.evaluate(() => document.exitFullscreen());
			await pick(page).waitFor();
			await clickClientLink(page, '/progress');
			await page.waitForURL('**/progress');
			assert.equal(await pick(page).count(), 0);
			assert.equal(await gate(page).count(), 0);
			await clickClientLink(page, '/practice/next-ticket');
			await pick(page).waitFor();
			await resumeStudy(page, {fullscreen:false});
			await clickClientLink(page, '/text/paper-2023-q3c');
			await page.getByRole('navigation', { name: '2023 paper questions' }).waitFor();
			await page.evaluate(() => window.dispatchEvent(new Event('blur')));
			await pick(page).waitFor();
			await page.evaluate(() => window.dispatchEvent(new Event('focus')));
			assert.equal(await page.getByRole('navigation', { name: '2023 paper questions' }).count(), 0);
			await resumeStudy(page);
		} finally { await context.close(); }
	});

	await t.test('a tablet in a split window stays covered, including in stand-alone mode', async () => {
		const { context, page, visit } = await app.session('split-screen', { width: 1366, height: 1024 });
		try {
			await page.addInitScript(() => {
				Object.defineProperty(navigator, 'standalone', {value: true});
				Object.defineProperty(screen, 'width', {value: 1366});
				Object.defineProperty(screen, 'height', {value: 1024});
				Object.defineProperty(screen.orientation, 'type', {value:'landscape-primary'});
			});
			await visit('/practice/next-ticket');
			const heading = page.getByRole('heading', { name: 'Next ticket' });
			await heading.waitFor();
			await page.setViewportSize({width: 670, height: 1024});
			await pick(page).waitFor();
			assert.equal(await heading.isVisible(), false);
			await pick(page).selectOption('other');
			const resume = page.getByRole('button', { name:'Resume', exact:true });
			assert.equal(await resume.isDisabled(), true);
			await photo(page, 'split-tablet');
			await page.setViewportSize({width:1366, height:1024});
			await resume.click();
			await heading.waitFor();
		} finally { await context.close(); }
	});

	await t.test('a refused request stays closed and a different browser can be suggested', async () => {
		const { context, page, visit } = await app.session('no-fullscreen');
		try {
			await page.addInitScript(() => {
				Element.prototype.requestFullscreen = () => Promise.reject(new Error('Denied'));
			});
			await visit('/practice/next-ticket');
			await enter(page).click();
			await page.getByText(/Allow full screen/).waitFor();
			assert.equal(await page.locator('[data-protected-statement], .cm-editor').count(), 0);
			await page.evaluate(() => {
				Object.defineProperty(document,'fullscreenEnabled',{value:false});
				window.dispatchEvent(new Event('resize'));
			});
			await page.getByText(/Home Screen/).waitFor();
			assert.equal(await enter(page).count(), 0);
		} finally { await context.close(); }
	});
});

test('original questions and exam attempts start covered, marking a completed paper stays open', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 120_000
}, async t => {
	const app = await startAskFixture(t, { realFullscreen:true, localFirestore:true });
	const {context, page, visit} = await app.session('exam-screen-' + randomUUID(), {width: 1280, height: 900});
	try {
		let requests = 0;
		await context.route('**/curriculum/papers/source/**', route => {
			requests++;
			return route.fulfill({status: 502, body:''});
		});
		await visit('/curriculum/papers/2025/q2');
		await gate(page).waitFor();
		assert.equal(requests, 0);
		await enter(page).click();
		await page.getByText(/Couldn’t load the question paper/).waitFor();
		assert.equal(requests, 1);
		await visit('/curriculum/papers/sit/2025');
		await gate(page).waitFor();
		const start = page.getByRole('button',{name:'Start paper', exact:true});
		assert.equal(await start.isVisible(), false);
		await enter(page).click();
		await start.click();
		await page.getByRole('button', {name:'Q2(b)'}).click();
		await page.getByRole('textbox', {name:'Q2(b)'}).fill('A saved answer');
		await page.getByRole('button',{name:'Hand in',exact:true}).click();
		await page.getByRole('button',{name:'Confirm hand-in'}).click();
		await page.getByRole('link',{name:'Official mark scheme'}).waitFor();
		await page.evaluate(() => document.exitFullscreen());
		await waitFrame(page);
		assert.equal(await pick(page).count(), 0, 'a marking session has no running clock');
		await page.getByRole('button',{name:'Start another sitting'}).click();
		await page.getByRole('timer').waitFor();
		assert.ok(await page.evaluate(() => document.fullscreenElement === document.documentElement));
	} finally { await context.close(); }
});
