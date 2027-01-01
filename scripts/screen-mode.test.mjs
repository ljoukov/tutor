import test from 'node:test';
import assert from 'node:assert/strict';
import { enterFullscreen, exitFullscreen, readScreenMode } from '../src/lib/focus/screen-mode.ts';

function device(t, options = {}) {
	const { tablet = true, installed = false } = options;
	const screen = { width: 1366, height: 1024, orientation: { type: 'landscape-primary' } };
	const root = { async requestFullscreen() { doc.fullscreenElement = this; } };
	const doc = {
		documentElement: root, fullscreenEnabled: true, fullscreenElement: null,
		async exitFullscreen() { this.fullscreenElement = null; }
	};
	const win = {
		screen, innerWidth: screen.width, innerHeight: screen.height,
		outerWidth: screen.width, outerHeight: screen.height,
		matchMedia: query => ({ matches: query === '(display-mode: standalone)' && installed })
	};
	const navigator = { platform: 'MacIntel', maxTouchPoints: tablet ? 5 : 0 };
	for (const [key, value] of Object.entries({ document: doc, window: win, navigator })) {
		const original = Object.getOwnPropertyDescriptor(globalThis, key);
		Object.defineProperty(globalThis, key, { value, configurable: true });
		t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
	}
	return { doc, win, screen, root, navigator };
}

test('server rendering starts closed', () => {
	assert.deepEqual(readScreenMode(), { fullscreen: false, split: false, available: false, standalone: false, appleMobile: false });
});

test('only document fullscreen qualifies in a desktop browser, including an installed desktop window', async t => {
	const { win, doc, root } = device(t, { tablet: false, installed: true });
	assert.deepEqual(readScreenMode(), { fullscreen: false, split: false, available: true, standalone: false, appleMobile: false });
	doc.fullscreenElement = {};
	assert.equal(readScreenMode().fullscreen, false);
	await enterFullscreen();
	assert.equal(doc.fullscreenElement, root);
	win.innerWidth = 900;
	win.innerHeight = 675;
	assert.equal(readScreenMode().split, false, 'desktop zoom');
	win.outerWidth = 900;
	win.outerHeight = 675;
	assert.equal(readScreenMode().split, false, 'mixed-DPI display');
	win.outerHeight = 1024;
	assert.equal(readScreenMode().split, true, 'narrow full-height window');
	win.outerWidth = win.innerWidth = 1366;
	win.outerHeight = win.innerHeight = 493;
	assert.equal(readScreenMode().split, true, 'short full-width window');
	await exitFullscreen();
	assert.equal(readScreenMode().fullscreen, false);
});

test('Android tablet keyboards keep full width, including with an external mouse', async t => {
	const { win, doc, navigator } = device(t, { tablet: false });
	navigator.userAgent = 'Android';
	await enterFullscreen();
	doc.activeElement = { closest: () => ({}) };
	win.innerHeight = 594;
	assert.equal(readScreenMode().split, false);
	win.innerWidth = 900;
	assert.equal(readScreenMode().split, true, 'a split is still visible while typing');
	await exitFullscreen();
	win.matchMedia = query => ({ matches: query === '(display-mode: standalone)' });
	assert.equal(readScreenMode().standalone, true);
	assert.equal(readScreenMode().split, true, 'an installed app must also fill the display');
	win.innerWidth = 1366;
	assert.equal(readScreenMode().split, false);
	doc.activeElement = null;
	assert.equal(readScreenMode().split, true, 'a persistent short window without a keyboard');
});

test('native document fullscreen cannot support an iPad editor, even when advertised', async t => {
	const { doc, root, navigator } = device(t);
	assert.equal(readScreenMode().available, false);
	await assert.rejects(enterFullscreen(), /unavailable/);
	assert.equal(doc.fullscreenElement, null);
	doc.fullscreenElement = root;
	assert.equal(readScreenMode().fullscreen, false);
	navigator.maxTouchPoints = 0;
	navigator.userAgent = 'Safari iPad';
	assert.equal(readScreenMode().available, false);
	navigator.userAgent = 'Safari';
	navigator.standalone = false;
	assert.equal(readScreenMode().available, false);
});

test('iPad standalone detects split panes without confusing the keyboard with a second window', t => {
	const { win, screen, doc } = device(t, { installed: true });
	win.visualViewport = { width: 683, height: 512, scale: 2 };
	assert.equal(readScreenMode().split, false, 'pinch zoom');
	win.innerWidth = 1093;
	win.innerHeight = 819;
	assert.equal(readScreenMode().split, false, 'proportional page zoom');
	win.innerWidth = 1366;
	win.innerHeight = 630;
	assert.equal(readScreenMode().split, true, 'short window');
	doc.activeElement = { closest: () => ({}) };
	assert.equal(readScreenMode().split, false, 'keyboard resize');
	win.innerWidth = 1024;
	assert.equal(readScreenMode().split, true, 'side-by-side while typing');
	win.innerHeight = 1024;
	screen.width = 1024;
	screen.height = 1366;
	assert.equal(readScreenMode().split, true, 'portrait dimensions on a landscape iPad');
	win.innerWidth = 1366;
	assert.equal(readScreenMode().split, false);
	screen.orientation = undefined;
	win.orientation = -90;
	assert.equal(readScreenMode().split, false, 'legacy rotation');
	win.orientation = 0;
	win.innerWidth = 1024;
	win.innerHeight = 1366;
	assert.equal(readScreenMode().split, false, 'portrait full screen');
});

test('an installed mobile app must still fit the display', async t => {
	const { win, doc, navigator } = device(t, { installed: true });
	doc.fullscreenEnabled = false;
	win.innerHeight -= 40;
	assert.deepEqual(readScreenMode(), { fullscreen: false, split: false, available: false, standalone: true, appleMobile: true });
	win.innerWidth = 672;
	assert.equal(readScreenMode().split, true);
	win.matchMedia = () => ({ matches: false });
	navigator.standalone = true;
	assert.equal(readScreenMode().standalone, true);
	await assert.rejects(enterFullscreen(), /unavailable/);
});

test('prefixed WebKit APIs preserve activation and a refused request stays closed', async t => {
	const { doc, root } = device(t, { tablet: false });
	delete doc.fullscreenEnabled;
	delete root.requestFullscreen;
	delete doc.exitFullscreen;
	doc.webkitFullscreenEnabled = true;
	root.webkitRequestFullscreen = function () { doc.webkitFullscreenElement = this; };
	doc.webkitExitFullscreen = function () { this.webkitFullscreenElement = null; };
	const request = enterFullscreen();
	assert.equal(readScreenMode().fullscreen, true, 'requested in the current user gesture');
	await request;
	await exitFullscreen();
	root.webkitRequestFullscreen = () => Promise.reject(new Error('Denied'));
	await assert.rejects(enterFullscreen(), /Denied/);
	assert.equal(readScreenMode().fullscreen, false);
});
