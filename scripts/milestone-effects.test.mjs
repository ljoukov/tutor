import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { transformWithOxc } from 'vite';

test('milestone celebrations draw distinct scenes and release the canvas on completion or interruption', async t => {
	const file = 'src/lib/components/milestone-effects.ts';
	const { code } = await transformWithOxc(await readFile(file, 'utf8'), file);
	const browser = await chromium.launch({ channel: 'chrome' });
	t.after(() => browser.close());
	const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
	await page.setContent('<canvas width="0" height="0" style="width:100vw;height:100vh"></canvas>');
	await page.evaluate(async source => {
		const { playMilestone } = await import(source);
		const canvas = document.querySelector('canvas');
		window.start = kind => { window.stopAnimation = playMilestone(canvas, kind, 'receipt'); };
	}, 'data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

	const start = new Date('2026-01-01T00:00:00Z');
	await page.clock.install({ time: start });
	await page.clock.pauseAt(new Date(start.getTime() + 1000));
	const size = () => page.evaluate(() => document.querySelector('canvas').width);
	const scenes = new Set();
	for (const kind of ['solve', 'bonus', 'streak', 'solves', 'challenge', 'debug', 'days', 'range', 'trophy']) {
		await page.evaluate(k => window.start(k), kind);
		await page.clock.fastForward(20);
		await page.clock.fastForward(700);
		const pixels = await page.evaluate(() => {
			const canvas = document.querySelector('canvas');
			const frame = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
			let count = 0, fingerprint = 0;
			for (let i = 3; i < frame.data.length; i += 4) {
				if (frame.data[i]) {
					count++;
					fingerprint += i * frame.data[i];
				}
			}
			return { count, fingerprint };
		});
		assert.ok(pixels.count > 100, kind);
		scenes.add(pixels.fingerprint);
		await page.clock.fastForward(4000);
		assert.equal(await size(), 0, kind);
	}
	assert.equal(scenes.size, 9);

	for (const interrupt of ['unmount', 'hidden']) {
		await page.evaluate(() => window.start('trophy'));
		await page.clock.fastForward(20);
		assert.equal(await size(), 390);
		await page.evaluate(reason => {
			if (reason === 'hidden') document.dispatchEvent(new Event('visibilitychange'));
			else window.stopAnimation();
		}, interrupt);
		await page.clock.fastForward(100);
		assert.equal(await size(), 0);
	}
	await page.evaluate(() => window.start('trophy'));
	await page.clock.fastForward(20);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.waitForFunction(() => document.querySelector('canvas').width === 0, null, { timeout: 3000 });
	await page.evaluate(() => window.start('trophy'));
	await page.clock.fastForward(100);
	assert.equal(await size(), 0);
});
