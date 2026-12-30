import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

async function instance(t, supervisor = false) {
	Object.assign(process.env, {
		AUTH_SESSION_SECRET: randomUUID(), FIREBASE_AUTH_API_KEY: 'test-only', SUPERVISOR_APP: supervisor ? '1' : '',
		SUPERVISOR_SESSION_SECRET: randomUUID(), SUPERVISOR_EMAILS: 'supervisor@example.test', GCP_PROJECT_ID: ''
	});
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	return path => vite.ssrLoadModule('/src/' + path + '.ts');
}

test('browser reports only fixed stages and bounded numbers, once per minute even if delivery fails', async t => {
	const load = await instance(t);
	const { reportFailure } = await load('lib/diagnostics');
	const { handleError } = await load('hooks.client');
	const posts = [];
	t.mock.method(globalThis, 'fetch', (target, request) => {
		posts.push({ target, ...request });
		return Promise.reject(new Error('network down'));
	});
	reportFailure('page.load');
	assert.equal(posts.length, 0, 'no reports during server rendering');
	globalThis.window = {};
	t.after(() => { delete globalThis.window; });
	const now = Date.now();
	t.mock.method(Date, 'now', () => now);
	reportFailure('quality.unknown');
	handleError({ kind: 'framework', error: { status: 404, message: 'missing' } });
	handleError({ kind: 'unknown', error: new DOMException('cancelled', 'AbortError') });
	assert.equal(posts.length, 0);
	const fields = { status: 503, elapsedMs: 42.3, code: 'print(private)', id: 'private', message: 'private' };
	reportFailure('quality.network', fields);
	reportFailure('quality.network', { status: 502 });
	reportFailure('quality.revision', { status: 601, elapsedMs: -10 });
	handleError({ kind: 'unknown', error: new Error('private') });
	handleError({ kind: 'app', error: { status: 503, message: 'private' } });
	await new Promise(setImmediate);
	assert.deepEqual(posts.map(post => JSON.parse(post.body)), [
		{ stage: 'quality.network', status: 503, elapsedMs: 42 },
		{ stage: 'quality.revision' }, { stage: 'page.load' }
	]);
	for (const post of posts) {
		assert.equal(post.target, '/api/diagnostics');
		assert.equal(post.method, 'POST');
		assert.equal(post.mode, 'same-origin');
		assert.equal(post.redirect, 'error');
		assert.equal(post.referrerPolicy, 'origin');
		assert.equal(post.keepalive, true);
	}
	Date.now.mock.mockImplementation(() => now + 60_000);
	reportFailure('quality.network', { elapsedMs: 1e9 });
	assert.deepEqual(JSON.parse(posts.at(-1).body), { stage: 'quality.network', elapsedMs: 600_000 });
	fetch.mock.mockImplementation(() => { throw new Error('unavailable'); });
	assert.doesNotThrow(() => reportFailure('progress.sync'));
});

for (const supervisor of [false, true]) {
	const site = supervisor ? 'supervisor' : 'learner';
	test(site + ' diagnostics require a valid session, same origin and a small, strictly typed report', async t => {
		const load = await instance(t, supervisor);
		const { handle } = await load('hooks.server');
		const { POST } = await load('routes/api/diagnostics/+server');
		const { signAuthCookie } = await load('lib/server/auth/session');
		const url = new URL('https://bio.example.test/api/diagnostics');
		const secret = supervisor ? process.env.SUPERVISOR_SESSION_SECRET : process.env.AUTH_SESSION_SECRET;
		const user = { id: randomUUID(), name: 'Private Name', email: site + '@example.test' };
		const session = signAuthCookie(supervisor ? 'supervisor_session' : 'session', secret, 600, user);
		const valid = { stage: 'quality.timeout', elapsedMs: 14891, status: 504 };
		const logs = [];
		t.mock.method(console, 'warn', line => logs.push(line));
		async function call(value = valid, headers = {}, cookie = session) {
			const request = new Request(url, { method: 'POST', body: typeof value === 'string' ? value : JSON.stringify(value),
				headers: { origin: url.origin, 'content-type': 'application/json', ...headers } });
			const response = await handle({ event: {
				locals: {}, request, url, route: { id: url.pathname }, cookies: { get: () => cookie }
			}, resolve: POST });
			assert.match(response.headers.get('cache-control'), /no-store/);
			return response.status;
		}
		assert.equal(await call(valid, {}, ''), 401);
		assert.equal(await call(valid, { origin: 'https://other.example.test' }), 403);
		assert.equal(await call(valid, { 'content-type': 'text/plain' }), 415);
		assert.equal(await call(valid, { 'content-length': '513' }), 413);
		assert.equal(await call(' '.repeat(512) + JSON.stringify(valid)), 400, 'streamed body over the bound');
		for (const invalid of [
			{ stage: 'quality.other' }, { ...valid, stage: user.email }, { ...valid, message: 'private' },
			{ ...valid, elapsedMs: 600_001 }, { ...valid, status: '503' }, { ...valid, status: 200 }, 'invalid'
		]) assert.equal(await call(invalid), 400);
		assert.equal(logs.length, 0);
		assert.equal(await call(), 204);
		assert.equal(await call({ ...valid, status: 502 }), 204);
		assert.equal(logs.length, 1);
		assert.doesNotMatch(logs[0], /private|example\.test|\/api\//i);
		assert.ok(!logs[0].includes(user.id));
		const log = JSON.parse(logs[0]);
		assert.equal(log.site, site);
		assert.equal(log.stage, 'client.quality.timeout');
		assert.equal(log.elapsedMs, 14891);
		assert.equal(log.status, 504);
		for (let i = 0; i < 24; i++) await call();
		assert.equal(await call(), 429);
		assert.equal(logs.length, 1);
	});
}
