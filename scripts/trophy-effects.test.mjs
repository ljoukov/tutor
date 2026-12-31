import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { transformWithOxc } from 'vite';

test('only visible trophies load and animate, with the poster available until the first complete pose', async t => {
	const file = 'src/lib/components/trophy-effects.ts';
	const { code } = await transformWithOxc(await readFile(file, 'utf8'), file);
	const browser = await chromium.launch({ channel: 'chrome' });
	t.after(() => browser.close());
	const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
	await page.setContent('<div style="margin-top:150vh"><canvas width="0" height="0" style="width:180px;height:180px"></canvas></div>');
	await page.evaluate(async source => {
		const { playTrophy } = await import(source);
		// Give every pose a distinct colour in the corner, outside the glints.
		const atlas = document.createElement('canvas');
		atlas.width = 6 * 256;
		atlas.height = 4 * 256;
		const brush = atlas.getContext('2d');
		for (let i = 0; i < 24; i++) {
			brush.fillStyle = 'rgb(' + (i * 10) + ',70,120)';
			brush.fillRect(i % 6 * 256, Math.floor(i / 6) * 256, 256, 256);
		}
		const canvas = document.querySelector('canvas');
		const ctx = canvas.getContext('2d', { willReadFrequently: true });
		const sheet = atlas.toDataURL();
		window.loads = 0;
		window.Image = class extends Image { constructor() { super(); window.loads++; } };
		window.requestAnimationFrame = paint => { window.paint = paint; return 1; };
		window.cancelAnimationFrame = () => { window.paint = undefined; };
		window.start = reveal => { window.dispose = playTrophy(canvas, sheet, 'solo', reveal); };
		window.step = ms => {
			window.paint(ms);
			return ctx.getImageData(253, 253, 1, 1).data[0] / 10;
		};
		window.start(false);
	}, 'data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
	const active = () => page.locator('[data-playing]').count();
	const loaded = () => page.waitForFunction(() => Boolean(window.paint), null, { polling: 10, timeout: 3000 });
	const turn = duration => page.evaluate(d => [0, .25, .5, .75, 1].map(t => window.step(100 + t * d)), duration);
	await page.locator('canvas').scrollIntoViewIfNeeded();
	assert.equal(await page.evaluate(() => window.loads), 0);
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await loaded();
	assert.equal(await active(), 0);
	assert.deepEqual(await turn(1680), [0, 6, 12, 18, 0]);
	assert.equal(await active(), 1);
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.waitForFunction(() => !window.paint, null, { polling: 10, timeout: 3000 });
	await page.evaluate(() => { window.dispose(); window.start(true); });
	assert.equal(await active(), 0);
	assert.equal(await page.evaluate(() => window.loads), 1);
	await page.locator('canvas').scrollIntoViewIfNeeded();
	await loaded();
	assert.deepEqual(await turn(1120), [0, 6, 12, 18, 0]);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.waitForFunction(() => !window.paint, null, { polling: 10, timeout: 3000 });
	assert.equal(await active(), 0);
	assert.equal(await page.evaluate(() => document.querySelector('canvas').width), 0);
});
