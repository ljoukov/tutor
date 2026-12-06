import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const authSecret = randomUUID();
let vite;

before(async () => {
	Object.assign(process.env, { AUTH_SESSION_SECRET: authSecret, FIREBASE_AUTH_API_KEY: 'python-run-test', SUPERVISOR_APP: '0' });
	if (emulator) {
		assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
		Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-python-run', FIRESTORE_DATABASE_ID: 'tutor', FIRESTORE_SERVICE_ACCOUNT_JSON: '' });
	}
	vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
});

after(() => vite?.close());

const url = new URL('https://bio.example.test/api/python/run');
const body = { code: 'print(input())', cases: [{ input: 'hello', output: 'hello', explanation: 'UI only' }] };
const success = { status: 'passed', stdout: 'hello\n', stderr: '', durationMs: 8 };

function event({ user = 'learner-one', json = body, signal, headers = {} } = {}) {
	return {
		url,
		locals: { user: user ? { id: user } : null },
		request: new Request(url, {
			method: 'POST', signal, body: JSON.stringify(json),
			headers: { 'x-bio-python-account': user, origin: url.origin, 'content-type': 'application/json', ...headers }
		})
	};
}

test('Python run validates identity and byte limits before contacting Daytona', async () => {
	const { handlePythonRun } = await vite.ssrLoadModule('/src/lib/server/python-run-request.ts');
	const { DaytonaPythonError } = await vite.ssrLoadModule('/src/lib/server/daytona-python.ts');
	const { PythonAdmissionError } = await vite.ssrLoadModule('/src/lib/server/python-run-admission.ts');
	const background = [];
	let reserved = 0;
	let released = 0;
	const services = {
		configured: () => true,
		reserve: async (account) => {
			assert.equal(account, 'learner-one');
			reserved++;
			return async () => { released++; };
		},
		run: async (code, cases, signal, onStartup) => {
			assert.equal(code, body.code);
			assert.deepEqual(cases, [{ input: 'hello', output: 'hello' }]);
			assert.equal(signal.aborted, false);
			onStartup(1234.5);
			return [{ ...success, input: cases[0].input, expected: cases[0].output }];
		},
		waitUntil: (promise) => { background.push(promise); }
	};
	assert.equal((await handlePythonRun(event({ user: '' }), services)).status, 401);
	assert.equal((await handlePythonRun(event({ headers: { origin: 'https://other.example.test' } }), services)).status, 403);
	assert.equal((await handlePythonRun(event({ headers: { 'x-bio-python-account': 'learner-two' } }), services)).status, 409);
	assert.equal((await handlePythonRun(event({ headers: { 'content-type': 'text/plain' } }), services)).status, 415);
	assert.equal((await handlePythonRun(event({ json: { ...body, code: '  ' } }), services)).status, 400);
	assert.equal((await handlePythonRun(event({ json: { ...body, cases: Array(33).fill(body.cases[0]) } }), services)).status, 400);
	assert.equal((await handlePythonRun(event({ json: { ...body, cases: [{ input: 'a'.repeat(768 * 1024), output: '' }] } }), services)).status, 400);
	assert.equal((await handlePythonRun(event({ json: { ...body, code: 'å'.repeat(40 * 1024) } }), services)).status, 413);
	const unconfigured = await handlePythonRun(event(), { ...services, configured: () => false });
	assert.equal(unconfigured.status, 503);
	assert.deepEqual(await unconfigured.json(), { error: 'runner_unavailable', message: 'Cloud Python is unavailable right now.' });
	assert.equal(reserved, 0);

	const normal = await handlePythonRun(event(), services);
	assert.equal(normal.status, 200);
	assert.match(normal.headers.get('cache-control'), /private.*no-store/);
	assert.deepEqual(await normal.json(), { startupMs: 1234.5, results: [success] });
	assert.equal(reserved, 1);
	assert.equal(released, 1);

	const busy = await handlePythonRun(event(), {
		...services, reserve: async () => { throw new PythonAdmissionError('busy', 'Run already active.'); }
	});
	assert.equal(busy.status, 429);
	assert.equal(busy.headers.get('retry-after'), '3');
	const unavailable = await handlePythonRun(event(), {
		...services, run: async () => { throw new DaytonaPythonError('unavailable', 'private upstream error'); }
	});
	assert.equal(unavailable.status, 503);
	assert.deepEqual(await unavailable.json(), { error: 'runner_unavailable', message: 'Cloud Python could not complete this run. Try again.' });
	assert.equal(released, 2);

	const controller = new AbortController();
	const cancelled = await handlePythonRun(event({ signal: controller.signal }), {
		...services, run: async (_code, _cases, signal) => {
			controller.abort();
			signal.throwIfAborted();
			throw new Error('Expected the client abort.');
		}
	});
	assert.equal(cancelled.status, 499);
	assert.equal(released, 3);
	await Promise.all(background);
});

test('successful Cloud Python POSTs append Server-Timing across authentication and resolution', async () => {
	const { handle } = await vite.ssrLoadModule('/src/hooks.server.ts');
	const { setLearner } = await vite.ssrLoadModule('/src/lib/server/auth/session.ts');
	const stored = new Map();
	let authStarted;
	let responseReady;
	const cookies = {
		set: (name, value) => stored.set(name, value),
		get: (name) => {
			authStarted = performance.now();
			return stored.get(name);
		}
	};
	setLearner(cookies, url, authSecret, { id: 'learner-one', email: 'learner@example.test', name: 'Learner One' });
	const makeEvent = (pathname, method) => {
		const target = new URL(pathname, url);
		return { cookies, url: target, route: { id: pathname }, request: new Request(target, { method }), locals: {} };
	};
	const resolve = async (event, status = 200) => {
		assert.equal(event.locals.user.id, 'learner-one');
		await delay(10);
		const response = Response.json({ results: [success] }, { status, headers: { 'server-timing': 'other;dur=0.5' } });
		responseReady = performance.now();
		return response;
	};
	const response = await handle({ event: makeEvent(url.pathname, 'POST'), resolve });
	const timing = /^other;dur=0\.5, bio-python;dur=(\d+\.\d{2})$/.exec(response.headers.get('server-timing'));
	assert.ok(timing);
	assert.ok(Number(timing[1]) >= responseReady - authStarted - 0.01);
	assert.deepEqual(await response.json(), { results: [success] });
	for (const [path, method, status] of [[url.pathname, 'GET', 200], [url.pathname, 'POST', 503], ['/api/session', 'POST', 200]]) {
		const response = await handle({ event: makeEvent(path, method), resolve: event => resolve(event, status) });
		assert.equal(response.headers.get('server-timing'), 'other;dur=0.5');
	}
	stored.clear();
	const signedOut = await handle({ event: makeEvent(url.pathname, 'POST'), resolve: () => assert.fail('Unauthenticated request resolved.') });
	assert.equal(signedOut.status, 401);
	assert.equal(signedOut.headers.get('server-timing'), null);
});

test('Python run leases bound concurrency and UTC-day usage in Firestore', {
	skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
	const { reservePythonRun } = await vite.ssrLoadModule('/src/lib/server/python-run-admission.ts');
	const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
	const db = getFirestore();
	const global = db.collection('tutorRuntime').doc('daytonaPython');
	const accounts = Array.from({ length: 5 }, () => randomUUID());
	t.after(async () => {
		await global.delete();
		await Promise.all(accounts.map((id) => learnerDocument(db, id).collection('pythonRuntime').doc('usage').delete()));
		await db.terminate();
	});
	await global.delete();
	const first = await reservePythonRun(accounts[0]);
	await assert.rejects(reservePythonRun(accounts[0]), { code: 'busy' });
	const rest = [];
	for (const account of accounts.slice(1, 4)) rest.push(await reservePythonRun(account));
	await assert.rejects(reservePythonRun(accounts[4]), { code: 'busy' });
	await first();
	const last = await reservePythonRun(accounts[4]);
	await last();
	for (const release of rest) await release();

	const today = new Date().toISOString().slice(0, 10);
	const exhaustedDay = { day: today, runs: 300, active: [{ id: randomUUID(), account: accounts[0], until: Date.now() - 1 }] };
	await global.set(exhaustedDay);
	await assert.rejects(reservePythonRun(accounts[0]), { code: 'rate_limited' });
	await global.update({ day: '2000-01-01' });
	const fresh = await reservePythonRun(accounts[0]);
	assert.equal((await global.get()).get('runs'), 1);
	await fresh();
	const learner = learnerDocument(db, accounts[0]).collection('pythonRuntime').doc('usage');
	await learner.set({ day: today, runs: 75 });
	await assert.rejects(reservePythonRun(accounts[0]), { code: 'rate_limited' });
});
