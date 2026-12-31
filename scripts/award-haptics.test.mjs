import assert from 'node:assert/strict';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

// Browser tests exercise activation, scope and accessibility. They cannot sense a physical vibration.
test('award feedback is optional, motion-aware and limited to its own buttons', { timeout: 90_000 }, async t => {
	const app = await startAskFixture(t);
	for (const phone of ['android', 'iphone']) {
		await t.test(phone, async t => {
			const { context, page, visit, reload } = await app.session('awards-' + phone, { width: 375, height: 800 });
			t.after(() => context.close());
			await context.addInitScript(phone => {
				window.pulses = [];
				Object.defineProperty(navigator, 'vibrate', { value: phone === 'android' ? pattern => window.pulses.push(pattern) : undefined });
				if (phone === 'iphone') {
					Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' });
					Object.defineProperty(HTMLInputElement.prototype, 'switch', { value: false });
				}
			}, phone);
			await context.route('**/api/activity/summary', route => route.fulfill({ json: { days: [] } }));
			await context.route('**/api/settings', route => {
				assert.equal(route.request().method(), 'GET', 'device preference must not change the Python runtime');
				return route.fulfill({ json: { runtime: 'browser', daytonaAvailable: true } });
			});
			await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: phone === 'iphone' ? 'dark' : 'light' });
			await visit('/progress#trophies');
			if (phone === 'iphone') {
				const trophy = page.getByRole('button', { name: 'Solo solve, locked' });
				await trophy.scrollIntoViewIfNeeded();
				const box = await trophy.boundingBox();
				await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
				assert.equal(await trophy.getAttribute('aria-pressed'), 'true');
				assert.equal(await trophy.locator('+ input[switch]').isChecked(), true);
			}
			await page.evaluate(async () => {
				window.awards = await import('/src/lib/progress/award-haptics.ts');
				// Keep the exercise independent of trophy names and the user's history.
				const box = document.createElement('div');
				box.style.cssText = 'position:fixed;inset:auto 20px 20px;z-index:20;display:grid;justify-items:center;';
				const button = document.createElement('button');
				button.textContent = 'Tap test';
				button.style.cssText = 'width:192px;height:52px;margin-top:14px;border-radius:16px;';
				window.presses = 0;
				button.onclick = () => { window.presses++; };
				box.append(button);
				document.body.append(box);
				window.cleanup = () => { window.awardAction.destroy(); box.remove(); };
				window.awardAction = window.awards.hapticTap(button);
			});
			const tap = page.getByRole('button', { name: 'Tap test' });
			const control = tap.locator('+ input[switch]');
			const bounds = await tap.boundingBox();
			if (phone === 'iphone') {
				assert.deepEqual(await control.boundingBox(), bounds);
				assert.equal(await control.getAttribute('aria-hidden'), 'true');
				assert.equal(await control.getAttribute('tabindex'), '-1');
				assert.equal(await control.evaluate(input => {
					const { x, y } = input.getBoundingClientRect();
					return document.elementFromPoint(x + 1, y + 1) === input;
				}), false, 'the switch does not extend into rounded corners');
				await tap.evaluate(button => { button.disabled = true; });
				assert.equal(await control.count(), 0);
				await tap.evaluate(button => { button.disabled = false; });
				await control.waitFor({ state: 'attached' });
			} else {
				await page.evaluate(() => {
					for (const kind of ['solve', 'badge', 'trophy', 'gem']) window.awards.celebrateTouch(kind);
				});
				const patterns = await page.evaluate(() => window.pulses);
				assert.equal(patterns.length, 4);
				assert.ok(patterns.every(p => p.reduce((a, b) => a + b, 0) <= 200));
				assert.equal(new Set(patterns.map(p => p.join(','))).size, 4);
			}
			await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
			if (phone === 'iphone') assert.equal(await control.isChecked(), true, 'the tap reached the native switch');
			await tap.press('Enter');
			assert.equal(await page.evaluate(() => window.presses), 2);
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await control.waitFor({ state: 'detached' });
			const before = await page.evaluate(() => window.pulses.length);
			await page.evaluate(() => window.awards.celebrateTouch('badge'));
			await tap.tap();
			assert.equal(await page.evaluate(() => window.pulses.length), before);
			await page.emulateMedia({ reducedMotion: 'no-preference' });
			if (phone === 'iphone') await control.waitFor({ state: 'attached' });
			const show = async () => {
				await page.getByLabel(/^Account for /).click();
				await page.getByRole('button', { name: 'Settings', exact: true }).click();
				const dialog = page.getByRole('dialog', { name: 'Settings' });
				await dialog.waitFor();
				assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth));
				if (process.env.BIO_HAPTIC_OUTPUT)
					await page.screenshot({ path: process.env.BIO_HAPTIC_OUTPUT + '/' + phone + '.png' });
				return dialog;
			};
			const dialog = await show();
			const setting = dialog.getByRole('checkbox', { name: 'Award haptics' });
			await setting.uncheck();
			await dialog.getByRole('button', { name: 'Save' }).click();
			await dialog.waitFor({ state: 'hidden' });
			await control.waitFor({ state: 'detached' });
			await page.evaluate(() => window.awards.celebrateTouch('trophy'));
			await tap.tap();
			assert.equal(await page.evaluate(() => window.pulses.length), before);
			await page.evaluate(() => window.cleanup());
			await reload();
			await show();
			assert.equal(await setting.isChecked(), false);
			await page.evaluate(() => {
				const unavailable = () => { throw new Error('storage blocked'); };
				Object.defineProperty(window, 'localStorage', { get: unavailable });
			});
			assert.equal(await page.evaluate(async () => {
				const feedback = await import('/src/lib/progress/award-haptics.ts');
				feedback.setAwardHaptics(false);
				return feedback.awardHapticsEnabled();
			}), false);
		});
	}
});
