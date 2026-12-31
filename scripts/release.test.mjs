import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { noteSavedWork, watchRelease } from '../src/lib/release.ts';

function browser(t, version = '5.9.8') {
	t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 100_000 });
	globalThis.window = Object.assign(new EventTarget(), { setInterval, clearInterval });
	globalThis.document = Object.assign(new EventTarget(), { hidden: false });
	navigator.onLine = true;
	const requests = t.mock.method(globalThis, 'fetch', async () => Response.json({ version: '5.10.0' }));
	const observations = [];
	const watcher = watchRelease(version, value => observations.push(value));
	t.after(() => {
		watcher.destroy();
		delete globalThis.window;
		delete globalThis.document;
		delete navigator.onLine;
	});
	return { ...watcher, observations, requests: requests.mock, count: () => requests.mock.callCount() };
}

test('only a strictly newer three-part release is offered across mixed deployments', async t => {
	const { check, observations, requests } = browser(t);
	for (const candidate of [
		'5.9.9', '5.9.10', '5.10.0', '6.0.0', '10.0.0',
		'5.9.8', '5.9.7', '5.8.99', '4.100.100', '1730000000000', '5.10', '5.10.0-rc',
		'5.10.0+dev', 'v6.0.0', '06.0.0', 'NaN.10.10', '9007199254740992.0.0', null, 123, ['6.0.0']
	]) {
		requests.mockImplementation(async () => Response.json({ version: candidate }));
		const expected = ['5.9.9', '5.9.10', '5.10.0', '6.0.0', '10.0.0'].includes(candidate) ? candidate : null;
		assert.equal(await check(), expected, String(candidate));
		assert.equal(observations.at(-1), expected);
	}
	const [url, options] = requests.calls[0].arguments;
	assert.equal(url, '/_app/version.json');
	assert.equal(options.cache, 'no-store');
	assert.equal(options.credentials, 'same-origin');
	assert.equal(options.mode, 'same-origin');
	assert.equal(options.redirect, 'error');
	assert.equal(options.referrerPolicy, 'no-referrer');
});

test('a failed recheck clears a previously offered update and permits retry', async t => {
	const { check, observations, requests } = browser(t);
	for (const fail of [
		() => Promise.reject(new Error('offline')),
		() => new Response('not JSON'),
		() => Response.json({ version: '6.0.0' }, { status: 503 })
	]) {
		assert.equal(await check(), '5.10.0');
		requests.mockImplementationOnce(fail);
		assert.equal(await check(), null);
		assert.equal(observations.at(-1), null);
	}
});

test('saves coalesce, drafts throttle, and a deliberate check bypasses the throttle', async t => {
	const { check, count } = browser(t);
	noteSavedWork('draft');
	noteSavedWork('submission');
	assert.equal(await check(), '5.10.0');
	assert.equal(count(), 1);
	for (let i = 0; i < 4; i++) {
		t.mock.timers.tick(20_000);
		noteSavedWork('draft');
	}
	assert.equal(count(), 1);
	t.mock.timers.tick(20_000);
	noteSavedWork('draft');
	await setImmediate();
	assert.equal(count(), 2);
	t.mock.timers.tick(10_000);
	noteSavedWork('submission');
	await setImmediate();
	noteSavedWork('submission');
	assert.equal(count(), 3);
	await check();
	assert.equal(count(), 4);
});

test('long sessions poll only while visible and connected and resume after restoration', async t => {
	const { check, count, observations } = browser(t);
	t.mock.timers.tick(300_000);
	await setImmediate();
	assert.equal(count(), 1);
	document.hidden = true;
	t.mock.timers.tick(300_000);
	noteSavedWork('draft');
	assert.equal(await check(), null);
	assert.equal(count(), 1);
	document.hidden = false;
	document.dispatchEvent(new Event('visibilitychange'));
	window.dispatchEvent(new Event('focus'));
	await setImmediate();
	assert.equal(count(), 2);
	navigator.onLine = false;
	window.dispatchEvent(new Event('offline'));
	assert.equal(observations.at(-1), null);
	noteSavedWork('submission');
	assert.equal(count(), 2);
	navigator.onLine = true;
	window.dispatchEvent(new Event('online'));
	await setImmediate();
	assert.equal(count(), 3);
	t.mock.timers.tick(60_000);
	window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
	assert.equal(count(), 4);
});

test('tearing down a watcher aborts in-flight checks and ignores a late response', async t => {
	const { check, observations, requests, destroy, count } = browser(t);
	const delayed = Promise.withResolvers();
	requests.mockImplementation(() => delayed.promise);
	const active = check();
	assert.equal(check(), active);
	destroy();
	assert.equal(requests.calls[0].arguments[1].signal.aborted, true);
	delayed.resolve(Response.json({ version: '6.0.0' }));
	assert.equal(await active, null);
	t.mock.timers.tick(600_000);
	window.dispatchEvent(new Event('focus'));
	noteSavedWork('submission');
	assert.equal(count(), 1);
	assert.deepEqual(observations, []);
});
