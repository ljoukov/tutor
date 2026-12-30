import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';
import { readReview, retryRevisionHeader, reviewStreamType } from '../src/lib/supervisor/review-stream.ts';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const supervisor = { email: 'supervisor@example.test' };
const site = 'https://supervisor.example.test';
const workerURL = 'https://bio.eviworld.com/api/quality/details';
const stream = { accept: reviewStreamType };
const retry = { ...stream, [retryRevisionHeader]: '1' };

test('only an authorized supervisor can request details for the exact accepted submission', {
	skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, {
		GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'quality-detail-routes',
		SUPERVISOR_APP: '1', SUPERVISOR_EMAILS: supervisor.email, FEEDBACK_SUPERVISOR_IDENTITY: 'acme/supervisor/prj_good'
	});
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const student = await vite.ssrLoadModule('/src/routes/student/[uid]/problem/[id]/quality/+server.ts');
	const worker = await vite.ssrLoadModule('/src/routes/api/quality/details/+server.ts');
	const { streamReview } = await vite.ssrLoadModule('/src/lib/server/review-response.ts');
	const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
	const { writeAttempt } = await vite.ssrLoadModule('/src/lib/server/progress-store.ts');
	const { solutionFingerprint } = await vite.ssrLoadModule('/src/lib/server/solution-quality.ts');
	const db = getFirestore();
	t.after(() => db.terminate());
	const uid = randomUUID(), other = randomUUID(), problemId = 'next-ticket', attemptId = 'legacy-accepted';
	const input = { uid, problemId, attemptId };
	const learner = learnerDocument(db, uid);
	await learner.set({ identity: { name: 'Example student' } });
	await learnerDocument(db, other).set({ identity: { name: 'Another student' } });
	const review = { naming: 'clear', readability: 'refine', logic: 'clear', efficiency: 'clear',
		note: 'Simplify the repeated update.' };
	const attempt = { questionId: problemId, attemptId, recordedAt: '2026-12-06T11:00:00.000Z',
		passed: true, passedCases: 6, totalCases: 6 };
	const text = 'n = int(input())\nn = n + 1\nprint(n)';
	await writeAttempt(uid, attempt, { text });
	await learner.collection('codeQuality').doc(attemptId).set({ review });
	await writeAttempt(uid, { ...attempt, attemptId: 'failed', passed: false, passedCases: 0 }, { text: 'print(0)' });
	await writeAttempt(uid, { ...attempt, attemptId: 'partial' }, { text: 'n = int(input())', truncated: true });

	const { publicKey, privateKey } = await generateKeyPair('RS256');
	const jwk = { ...await exportJWK(publicKey), kid: randomUUID(), alg: 'RS256' };
	const sign = (project_id) => new SignJWT({ project_id, environment: 'production' })
		.setProtectedHeader({ alg: 'RS256', kid: jwk.kid }).setIssuer('https://oidc.vercel.com/acme')
		.setAudience('https://vercel.com/acme').setSubject('owner:acme:project:supervisor:environment:production')
		.setIssuedAt().setExpirationTime('5m').sign(privateKey);
	const token = await sign('prj_good');
	process.env.VERCEL_OIDC_TOKEN = token;
	const posts = [];
	const detail = { status: 'ready', review, detail: {
		strength: 'The input is converted to an integer.',
		changes: [{ aspect: 'readability', explanation: 'Print the next value directly.', from: 2, to: 3, after: 'print(n + 1)' }],
		check: 'For input zero, expect one.'
	} };
	let respond = () => Response.json(detail);
	t.mock.method(globalThis, 'fetch', async (resource, options) => {
		const target = String(resource?.url ?? resource);
		if (target === 'https://oidc.vercel.com/acme/.well-known/jwks') return Response.json({ keys: [jwk] });
		const headers = new Headers(options.headers);
		posts.push({ target, method: options.method, body: JSON.parse(options.body), redirect: options.redirect,
			authorized: headers.get('authorization') === 'Bearer ' + token,
			accept: headers.get('accept'), retry: headers.get(retryRevisionHeader) });
		return respond();
	});
	const request = (method, { user = supervisor, origin = site, studentId = uid, id = problemId, attempt = attemptId, headers } = {}) => {
		const url = new URL('/student/' + studentId + '/problem/' + id + '/quality', site);
		url.searchParams.set('attempt', attempt);
		return student[method]({ locals: { user }, params: { uid: studentId, id }, url,
			request: new Request(url, { method, headers: { origin, ...headers } }) });
	};
	const call = (data, credentials = token, headers) => worker.POST({ request: new Request(workerURL, {
		method: 'POST', headers: { authorization: 'Bearer ' + credentials, 'content-type': 'application/json', ...headers },
		body: JSON.stringify(data)
	}) });

	await assert.rejects(request('GET', { user: null }), { status: 303 });
	await assert.rejects(request('POST', { user: { email: 'learner@example.test' } }), { status: 303 });
	assert.equal((await request('POST', { origin: 'https://elsewhere.test' })).status, 403);
	assert.equal((await request('POST', { origin: '' })).status, 403);
	assert.equal((await request('GET', { id: 'foundation-run-trace' })).status, 400);
	assert.equal((await request('POST', { attempt: '../other' })).status, 400);
	assert.equal((await request('POST', { attempt: 'failed' })).status, 404);
	assert.equal((await request('GET', { id: 'longest-run' })).status, 404);
	assert.equal((await request('POST', { studentId: other })).status, 404);
	const truncated = await request('POST', { attempt: 'partial' });
	assert.equal((await truncated.json()).status, 'unavailable');
	const read = await request('GET');
	assert.equal(read.status, 200);
	assert.equal(read.headers.get('cache-control'), 'private, no-store');
	const state = await read.json();
	assert.equal(state.status, 'available');
	assert.deepEqual(state.review, review);
	assert.doesNotMatch(JSON.stringify(state), /int\(input/);

	assert.equal((await call(input, 'forged')).status, 403);
	assert.equal((await call(input, await sign('prj_wrong'))).status, 403);
	for (const data of [{ uid: 'invalid/student' }, { problemId: 'foundation-run-trace' },
		{ attemptId: '../../elsewhere' }, { code: 'print(42)' }, { attemptId: 'x'.repeat(1024) }]) {
		assert.equal((await call({ ...input, ...data })).status, 400);
	}
	assert.equal((await call({ ...input, uid: other })).status, 404);
	assert.equal((await call({ ...input, problemId: 'longest-run' })).status, 404);
	assert.equal((await call({ ...input, attemptId: 'failed' })).status, 404);
	const partial = await call({ ...input, attemptId: 'partial' });
	assert.equal(partial.headers.get('cache-control'), 'private, no-store');
	assert.equal((await partial.json()).status, 'unavailable');
	assert.equal(posts.length, 0, 'reads, rejected requests and incomplete submissions must not start generation');

	const response = await request('POST');
	assert.equal(response.status, 200);
	assert.equal(response.headers.get('cache-control'), 'private, no-store');
	assert.deepEqual(await response.json(), detail);
	const expected = { target: workerURL, method: 'POST', body: input, redirect: 'error', authorized: true };
	assert.deepEqual(posts, [{ ...expected, accept: null, retry: null }]);
	for (const [status, reply] of [
		[404, () => new Response('Internal info', { status: 404 })],
		[503, () => new Response('Internal info', { status: 500 })],
		[503, () => new Response('<html>Sign in</html>')],
		[503, () => { throw new Error('Internal info'); }]
	]) {
		respond = reply;
		const result = await request('POST');
		assert.equal(result.status, status);
		assert.equal(result.headers.get('cache-control'), 'private, no-store');
		assert.doesNotMatch(await result.text(), /Internal info|Sign in/);
	}

	await t.test('the supervisor forwards progress before the worker finishes and never retries a new review', async () => {
		const finish = Promise.withResolvers(), started = Promise.withResolvers();
		respond = () => streamReview(async show => {
			show('planning');
			return finish.promise;
		});
		const response = await request('POST', { headers: retry });
		assert.deepEqual(posts.at(-1), { ...expected, accept: reviewStreamType, retry: null });
		assert.equal(response.headers.get('content-type'), reviewStreamType);
		assert.equal(response.headers.get('cache-control'), 'private, no-store');
		assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
		const stages = [];
		const reading = readReview(response, stage => {
			stages.push(stage);
			if (stage === 'planning') started.resolve();
		});
		await started.promise;
		assert.deepEqual(stages, ['loading', 'planning']);
		finish.resolve(detail);
		assert.deepEqual(await reading, detail);
	});

	const before = posts.length;
	const cached = learner.collection('qualityDetails').doc(solutionFingerprint(attempt, text));
	await cached.set({ review, detail: detail.detail });
	assert.deepEqual(await (await request('GET')).json(), detail);
	assert.deepEqual(await (await request('POST')).json(), detail);
	assert.deepEqual(await (await call(input)).json(), detail);
	assert.equal(posts.length, before, 'reopening cached feedback does not trigger another model request');

	await t.test('only an explicit streamed retry for a previously uncorrected edit reaches the worker', async () => {
		const workerReply = await call(input, token, stream);
		assert.equal(workerReply.headers.get('content-type'), reviewStreamType);
		assert.deepEqual(await readReview(workerReply, () => {}), detail);
		assert.equal((await call(input, 'forged', retry)).status, 403);
		for (const [method, headers] of [['GET', retry], ['POST', stream], ['POST', { [retryRevisionHeader]: '1' }]]) {
			assert.deepEqual(await (await request(method, { headers })).json(), detail);
		}
		assert.equal(posts.length, before);
		const updated = { ...detail, regenerated: true };
		respond = () => streamReview(async () => updated);
		const response = await request('POST', { headers: retry });
		assert.deepEqual(posts.at(-1), { ...expected, accept: reviewStreamType, retry: '1' });
		assert.deepEqual(await readReview(response, () => {}), updated);
		await cached.update({ regenerated: true });
		assert.deepEqual(await (await request('POST', { headers: retry })).json(), updated);
		const unchanged = { ...detail.detail, changes: [{ ...detail.detail.changes[0], after: null }] };
		await cached.set({ review, detail: unchanged });
		assert.deepEqual(await (await request('POST', { headers: retry })).json(), { ...detail, detail: unchanged });
		assert.equal(posts.length, before + 1);
	});

	await t.test('starting a timed paper after the learner POST suppresses even a cached review', async t => {
		const learnerApi = await vite.ssrLoadModule('/src/routes/api/quality/review/+server.ts');
		const { progressAccountHeader } = await vite.ssrLoadModule('/src/lib/progress/model.ts');
		const url = new URL('/api/quality/review?' + new URLSearchParams({ problem: problemId, attempt: attemptId }), site);
		const post = () => learnerApi.POST({ locals: { user: { id: uid } }, url, request: new Request(url, {
			method: 'POST', body: new Uint8Array(), headers: { ...stream, origin: site, [progressAccountHeader]: uid }
		}) });
		const active = learner.collection('paperStatus').doc('active');
		const getAll = db.getAll.bind(db);
		t.mock.method(db, 'getAll', async (...refs) => {
			if (refs.some(ref => ref.path === cached.path)) {
				await active.set({ id: randomUUID(), year: 2024, deadline: Date.now() + 60_000 });
			}
			return getAll(...refs);
		});
		const reply = await post();
		assert.equal(reply.status, 200);
		assert.equal(reply.headers.get('content-type'), reviewStreamType);
		assert.deepEqual((await reply.text()).trim().split('\n').map(line => JSON.parse(line)),
			[{ stage: 'loading' }, { error: 'paper_active' }]);
		assert.equal((await post()).status, 423);
	});
});
