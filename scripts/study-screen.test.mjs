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

function simulateIPad(standalone) {
	Object.defineProperty(navigator, 'platform', {value: 'MacIntel'});
	Object.defineProperty(navigator, 'maxTouchPoints', {value: 5});
	Object.defineProperty(navigator, 'standalone', {value: standalone});
	Object.defineProperty(screen, 'width', {value: 1366});
	Object.defineProperty(screen, 'height', {value: 1024});
	Object.defineProperty(screen.orientation, 'type', {value: 'landscape-primary', configurable:true});
}

const sitting = '/curriculum/papers/sit/2025';
const emptyPaper = route => route.fulfill({ json: { active: null, sitting: null, now: Date.now() } });

test('practice and timed papers require full screen across direct links and in-app navigation', {timeout: 180_000}, async t => {
	const app = await startAskFixture(t, { realFullscreen: true });
	for (const width of [390, 1280]) await t.test('reload and resume at ' + width, async () => {
		const { page, context, visit } = await app.session('screen-' + width, { width, height: 844 });
		try {
			await context.route('**/api/papers/sitting*', emptyPaper);
			await context.route('**/api/activity/summary', route => route.fulfill({json:{days:[]}}));
			await page.addInitScript(() => {
				window.shifts = [];
				new PerformanceObserver(list => {
					for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shifts.push(entry.value);
				}).observe({ type:'layout-shift', buffered:true });
			});
			const button = page.getByRole('button', { name: 'Enter fullscreen', exact: true });
			for (const path of [sitting, '/practice/next-ticket']) for (const colorScheme of ['light','dark']) {
				await page.emulateMedia({ colorScheme });
				const release = Promise.withResolvers();
				await page.route('**/api/progress', async route => { await release.promise; await route.fulfill({json:{progress:{}}}); }, { times: 1 });
				const loading = visit(path);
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
					await photo(page, (path === sitting ? 'paper-' : 'practice-') + width + '-' + colorScheme);
				} finally { release.resolve(); }
			}
			await clickClientLink(page, sitting);
			await page.waitForURL('**' + sitting);
			await enter(page).click();
			await page.getByRole('button', { name: 'Start paper', exact: true }).waitFor();
			await page.getByRole('button', { name: 'Exit fullscreen', exact: true }).click();
			await pick(page).waitFor();
			assert.equal(await page.getByRole('button', { name: 'Start paper', exact: true }).count(), 0);
			await photo(page, 'paused-' + width);
			await button.click();
			await page.waitForFunction(() => Boolean(document.fullscreenElement));
			assert.equal(await pick(page).isVisible(), true, 'header must not bypass the question');
			await resumeStudy(page);
			await page.getByRole('button', { name: 'Start paper', exact: true }).waitFor();
			await page.evaluate(() => document.exitFullscreen());
			await pick(page).waitFor();
			await clickClientLink(page, '/progress');
			await page.waitForURL('**/progress');
			assert.equal(await pick(page).count(), 0);
			assert.equal(await gate(page).count(), 0);
			await clickClientLink(page, sitting);
			await pick(page).waitFor();
			await resumeStudy(page, {fullscreen:false});
			await page.evaluate(() => window.dispatchEvent(new Event('blur')));
			await pick(page).waitFor();
			await page.evaluate(() => window.dispatchEvent(new Event('focus')));
			assert.equal(await page.getByRole('button', { name: 'Start paper', exact: true }).count(), 0);
			await resumeStudy(page);
		} finally { await context.close(); }
	});

	await t.test('Safari points to the Home Screen app before any editor opens', async () => {
		const { context, page, visit } = await app.session('tablet-browser', { width: 1366, height: 1024 });
		try {
			await context.route('**/api/papers/sitting*', emptyPaper);
			await page.addInitScript(simulateIPad, false);
			for (const path of ['/practice/next-ticket', '/text/foundation-run-trace', sitting]) {
				await visit(path);
				await page.getByRole('heading', { name: 'Open BIO from your Home Screen' }).waitFor();
				assert.equal(await page.getByRole('button', {name:/Enter full ?screen/}).count(), 0);
				assert.equal(await page.locator('.cm-editor, [data-answer-editor]').count(), 0);
				assert.equal(await page.getByRole('button', {name:'Start paper'}).count(), 0);
			}
			await photo(page, 'tablet-install');
		} finally { await context.close(); }
	});

	await t.test('installed iPad practice tolerates typing and rotation, then pauses for a split window', async () => {
		const { context, page, visit } = await app.session('tablet-practice', { width: 1366, height: 1024 });
		try {
			await context.route('**/api/papers/sitting*', emptyPaper);
			await context.route('**/api/python/draft*', route => route.fulfill({json:{draft:null, assisted:false}}));
			await context.route('**/api/text-completions?*', route => route.fulfill({json:{completion:null}}));
			const interruptions = [];
			page.on('request', request => {
				if (request.url().endsWith('/api/activity') && request.method() === 'POST') {
					for (const {kind, outcome, resource} of request.postDataJSON().events) {
						if (kind === 'interruption') interruptions.push([resource, outcome]);
					}
				}
			});
			await page.addInitScript(simulateIPad, true);
			await visit('/practice/next-ticket');
			const editor = page.getByRole('textbox', { name: 'Python editor' });
			await editor.focus();
			await page.keyboard.insertText('print(');
			await page.setViewportSize({width:1366, height:580});
			await page.evaluate(() => {
				window.dispatchEvent(new Event('blur'));
				window.dispatchEvent(new Event('resize'));
				window.dispatchEvent(new Event('focus'));
			});
			await page.waitForTimeout(350);
			await page.keyboard.insertText('42)');
			assert.equal((await editor.innerText()).trim(), 'print(42)');
			assert.equal(await pick(page).count(), 0);
			await page.setViewportSize({width:670, height:580});
			await pick(page).waitFor();
			assert.equal(await editor.isVisible(), false);
			await page.setViewportSize({width:1366, height:1024});
			await resumeStudy(page);
			await editor.and(page.locator(':focus')).waitFor();
			assert.equal((await editor.innerText()).trim(), 'print(42)');
			await clickClientLink(page, '/text/foundation-run-trace');
			const answer = page.getByRole('textbox', { name: 'Your answer', exact: true });
			await answer.fill('Written');
			await page.evaluate(() => {
				Object.defineProperty(screen.orientation, 'type', {value: 'portrait-primary'});
				screen.orientation.dispatchEvent(new Event('change'));
			});
			await page.setViewportSize({width:1024, height:1366});
			await page.waitForTimeout(250);
			await page.setViewportSize({width:1024, height:800});
			await page.waitForTimeout(250);
			await page.keyboard.insertText(' answer');
			assert.equal(await answer.inputValue(), 'Written answer');
			assert.equal(await pick(page).count(), 0);
			await page.setViewportSize({width:650, height:800});
			await pick(page).waitFor();
			assert.equal(await answer.isVisible(), false);
			await page.setViewportSize({width:1024, height:1366});
			await resumeStudy(page);
			assert.equal(await answer.inputValue(), 'Written answer');
			await answer.focus();
			await page.setViewportSize({width:1024, height:800});
			await answer.blur();
			await page.setViewportSize({width:1024, height:1050});
			await page.waitForTimeout(225);
			await page.setViewportSize({width:1024, height:1366});
			await page.waitForTimeout(325);
			assert.equal(await pick(page).count(), 0, 'keyboard dismissal may resize in stages');
			await answer.focus();
			await page.setViewportSize({width:1024, height:800});
			await answer.blur();
			await answer.focus();
			await page.waitForTimeout(550);
			assert.equal(await pick(page).count(), 0, 'typing resumed while the keyboard stayed up');
			await answer.blur();
			await pick(page).waitFor({timeout:3000});
			assert.equal(await answer.isVisible(), false, 'a persistent short pane requires no second resize event');
			await page.setViewportSize({width:1024, height:1366});
			await resumeStudy(page);
			assert.deepEqual(interruptions, [['next-ticket', 'split'], ['written:foundation-run-trace', 'split'], ['written:foundation-run-trace', 'split']]);
		} finally { await context.close(); }
	});

	await t.test('interactive original papers require full screen before loading a question or scratchpad', async () => {
		const {context, page, visit} = await app.session('reader');
		try {
			await context.route('**/curriculum/papers/source/**', route => route.fulfill({status: 502, body:''}));
			await visit('/curriculum/papers/2025/q2');
			await gate(page).waitFor();
			const scratch = page.getByRole('button', { name: 'Python scratchpad' });
			assert.equal(await scratch.count(), 0);
			await enter(page).click();
			await page.getByText(/Couldn’t load the question paper/).waitFor();
			await scratch.click();
			const editor = page.getByRole('textbox', { name: 'Python editor' });
			await editor.waitFor();
			await page.evaluate(() => document.exitFullscreen());
			await pick(page).waitFor();
			assert.equal(await editor.isVisible(), false);
			await resumeStudy(page, {fullscreen:false});
			await editor.waitFor();
		} finally { await context.close(); }
	});

	await t.test('a tablet in a split window stays covered, including in stand-alone mode', async () => {
		const { context, page, visit } = await app.session('split-screen', { width: 1366, height: 1024 });
		try {
			await page.addInitScript(simulateIPad, true);
			await context.route('**/api/papers/sitting*', emptyPaper);
			await visit(sitting);
			const start = page.getByRole('button', { name: 'Start paper', exact: true });
			await start.waitFor();
			await page.setViewportSize({width: 670, height: 1024});
			await pick(page).waitFor();
			assert.equal(await start.isVisible(), false);
			await pick(page).selectOption('other');
			const resume = page.getByRole('button', { name:'Resume', exact:true });
			assert.equal(await resume.isDisabled(), true);
			await photo(page, 'split-tablet');
			await page.setViewportSize({width:1366, height:1024});
			await resume.click();
			await start.waitFor();
		} finally { await context.close(); }
	});

	await t.test('a refused request stays closed and a different browser can be suggested', async () => {
		const { context, page, visit } = await app.session('no-fullscreen');
		try {
			await page.addInitScript(() => {
				Element.prototype.requestFullscreen = () => Promise.reject(new Error('Denied'));
			});
			await context.route('**/api/papers/sitting*', emptyPaper);
			await context.route('**/api/python/draft?*', route => route.fulfill({json:{draft:null,assisted:false}}));
			await visit(sitting);
			await enter(page).click();
			await page.getByText(/Allow full screen/).waitFor();
			assert.equal(await page.locator('[data-protected-statement], .cm-editor').count(), 0);
			await page.evaluate(() => {
				Object.defineProperty(document,'fullscreenEnabled',{value:false});
				window.dispatchEvent(new Event('resize'));
			});
			await page.getByText(/Home Screen/).waitFor();
			assert.equal(await enter(page).count(), 0);
			assert.equal(await page.getByRole('button', {name:'Enter fullscreen'}).isDisabled(), true);
			await visit('/practice/next-ticket');
			await gate(page).waitFor();
			await page.getByRole('button', { name: 'Enter fullscreen', exact: true }).click();
			await page.getByText(/Allow full screen/).waitFor();
			assert.equal(await page.locator('.cm-editor').count(), 0);
			assert.equal(await pick(page).count(), 0);
		} finally { await context.close(); }
	});
});

test('marking stays open while starting a new timed paper requires full screen', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 120_000
}, async t => {
	const app = await startAskFixture(t, { realFullscreen:true, localFirestore:true });
	const {context, page, visit} = await app.session('exam-screen-' + randomUUID(), {width: 1280, height: 900});
	try {
		await context.route('**/curriculum/papers/source/**', route => route.fulfill({status: 502, body:''}));
		await context.route('**/api/papers/feedback?*', route => route.fulfill({json:{grade:null}}));
		await visit(sitting);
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
