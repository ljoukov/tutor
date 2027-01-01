import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { learnerReturnTo } from '../src/lib/server/auth/response.ts';
import { clickClientLink, startAskFixture } from './ask-browser-fixture.mjs';

const problem = 'next-ticket';
const attempt = 'accepted-legacy';
const urlFor = (id) => '/practice/' + problem + '/review?attempt=' + id;
const review = { naming: 'clear', readability: 'clear', logic: 'clear', efficiency: 'clear',
	note: 'Reading the ticket as an integer makes the update clear.' };
const text = 'ticket = int(input())\nprint(ticket + 1)';

test('learner sign-in can return to a review on the same site', () => {
	const origin = 'https://bio.example.test';
	assert.equal(learnerReturnTo(urlFor(attempt), origin), urlFor(attempt));
	for (const target of ['//other.test' + urlFor(attempt), '/practice/next-ticket/review/private', '/text/example/review']) {
		assert.equal(learnerReturnTo(target, origin), '/');
	}
});

test('an unverified review cannot open exercise help or start practice time', async t => {
	const app = await startAskFixture(t, { realFullscreen: true });
	const { page, context, visit } = await app.session('review-gate');
	t.after(() => context.close());
	await page.clock.install();
	await context.route('**/api/activity', route => route.fulfill({ json: { ok: true } }));
	await visit(urlFor('not-saved') + '&panel=ask');
	await page.getByText('Couldn’t load your submission.').waitFor();
	assert.equal(await page.getByRole('button', { name: 'Ask', exact: true }).count(), 0);
	assert.equal(await page.locator('#bio-ask, .cm-editor').count(), 0);
	const activity = page.waitForRequest('**/api/activity');
	await page.clock.fastForward(21_000);
	const { slices } = (await activity).postDataJSON();
	assert.deepEqual([...new Set(slices.map(s => s.resource))], ['progress']);
	await page.getByRole('link', { name: 'Back to problem' }).click();
	await page.getByRole('heading', { name: 'Full screen required' }).waitFor();
	assert.equal(await page.locator('#bio-ask, .cm-editor').count(), 0);
});

test('learner review reads only the accepted submission in this account', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requires a loopback Firestore emulator.', timeout: 120_000
}, async (t) => {
	const { loadModule, origin, session } = await startAskFixture(t, { localFirestore: true, realFullscreen: true });
	const { getFirestore, learnerDocument } = await loadModule('/src/lib/server/firestore.ts');
	const { writeAttempt } = await loadModule('/src/lib/server/progress-store.ts');
	const { captureProblemScreen } = await loadModule('/src/lib/server/problem-snapshots.ts');
	const { solutionFingerprint } = await loadModule('/src/lib/server/solution-quality.ts');
	const { progressAccountHeader } = await loadModule('/src/lib/progress/model.ts');
	const { load } = await loadModule('/src/routes/practice/[id]/review/+page.server.ts');
	const endpoint = await loadModule('/src/routes/api/quality/review/+server.ts');
	const db = getFirestore();
	t.after(() => db.terminate());
	// SvelteKit can initialise another Firestore client when handling browser requests.
	const firestore = Object.getPrototypeOf(db);
	const getAll = firestore.getAll;
	const uid = randomUUID(), other = randomUUID();
	const learner = learnerDocument(db, uid);
	const active = learner.collection('paperStatus').doc('active');
	const receipt = { attemptId: attempt, questionId: problem, recordedAt: '2026-12-08T09:13:18.000Z',
		passed: true, passedCases: 6, totalCases: 6, problemSnapshot: captureProblemScreen({ id: problem }) };
	await writeAttempt(uid, receipt, { text });
	await writeAttempt(uid, { ...receipt, attemptId: 'failed', passed: false, passedCases: 0 }, { text: 'print(0)' });
	await writeAttempt(uid, { ...receipt, attemptId: 'partial' }, { text: 'ticket = int(input())', truncated: true });
	await learner.collection('codeQuality').doc(attempt).set({ review });

	const call = (method, { account = uid, header = account, site = origin, id = attempt, question = problem, extra = '', body } = {}) => {
		const url = new URL('/api/quality/review?' + new URLSearchParams({ problem: question, attempt: id }) + extra, origin);
		const request = new Request(url, { method, body, duplex: 'half', headers: { origin: site, [progressAccountHeader]: header } });
		return endpoint[method]({ request, url, locals: { user: account ? { id: account } : null } });
	};
	const read = async ({ account = uid, id = attempt, question = problem, activePaper = null, paperStatusUnavailable = false } = {}) => {
		const data = await load({ locals: { user: account ? { id: account } : null }, url: new URL(urlFor(id), origin),
			params: { id: question }, depends() {}, parent: () => ({ paperStatus: Promise.resolve({ activePaper, paperStatusUnavailable }) }) });
		return data.submission;
	};

	await t.test('both handlers reject unauthorised, ambiguous and mismatched requests', async () => {
		await assert.rejects(read({ account: null }), { status: 401 });
		await assert.rejects(read({ question: 'foundation-run-trace' }), { status: 404 });
		await assert.rejects(read({ id: '../secret' }), { status: 400 });
		await assert.rejects(read({ id: attempt + '&attempt=failed' }), { status: 400 });
		assert.ok(receipt.problemSnapshot);
		assert.deepEqual(await read(), { status: 'accepted', at: Date.parse(receipt.recordedAt), snapshot: { text }, problemSnapshot: receipt.problemSnapshot });
		for (const options of [{ account: other }, { id: 'failed' }, { question: 'longest-run' }]) {
			assert.deepEqual(await read(options), { status: 'missing' });
		}
		for (const method of ['GET', 'POST']) {
			for (const [status, options] of [
				[401, { account: null }], [409, { header: other }], [409, { header: '' }],
				[400, { id: '../secret' }], [400, { question: 'foundation-run-trace' }],
				[400, { extra: '&attempt=failed' }], [400, { extra: '&uid=' + other }],
				[404, { account: other }], [404, { id: 'failed' }], [404, { question: 'longest-run' }]
			]) {
				const result = await call(method, options);
				assert.equal(result.status, status);
				assert.equal(result.headers.get('cache-control'), 'private, no-store');
			}
			assert.deepEqual(await (await call(method, { id: 'partial' })).json(), { status: 'unavailable' });
		}
		assert.equal((await call('POST', { site: 'https://another.test' })).status, 403);
		assert.equal((await call('POST', { site: '' })).status, 403);
		assert.equal((await call('POST', { body: JSON.stringify({ uid: other, code: text }) })).status, 400);
		assert.deepEqual(await (await call('GET')).json(), { status: 'available', review });
		assert.equal((await learner.collection('qualityDetails').get()).size, 0);
	});

	await t.test('empty POST streams work across adapters and payloads are rejected without draining them', async () => {
		const emptyStream = new ReadableStream({ start(controller) { controller.close(); } });
		for (const body of ['', new Uint8Array(), emptyStream]) {
			const response = await call('POST', { body, id: 'partial' });
			assert.equal(response.status, 200);
			assert.deepEqual(await response.json(), { status: 'unavailable' });
		}
		let pulls = 0, cancelled = false;
		const upload = new ReadableStream({
			pull(controller) { controller.enqueue(++pulls === 1 ? new Uint8Array() : Uint8Array.of(1)); },
			cancel() { cancelled = true; }
		}, { highWaterMark: 0 });
		assert.equal((await call('POST', { body: upload, id: 'partial' })).status, 400);
		assert.equal(pulls, 2);
		assert.ok(cancelled);
		const broken = new ReadableStream({ start(controller) { controller.error(new Error('Upload interrupted')); } });
		assert.equal((await call('POST', { body: broken, id: 'partial' })).status, 400);
	});

	await t.test('a live or unconfirmed paper status cannot disclose the submission or review', async (t) => {
		const activePaper = { id: randomUUID(), year: 2024, deadline: Date.now() + 60_000 };
		await active.set(activePaper);
		assert.deepEqual(await read({ activePaper }), { status: 'locked' });
		assert.deepEqual(await read({ paperStatusUnavailable: true }), { status: 'unavailable' });
		for (const method of ['GET', 'POST']) assert.equal((await call(method)).status, 423);
		await active.delete();
		t.mock.method(db, 'getAll', async () => { throw new Error('Storage unavailable'); });
		assert.deepEqual(await read(), { status: 'unavailable' });
		for (const method of ['GET', 'POST']) assert.equal((await call(method)).status, 503);
	});

	await t.test('a pasted link and delayed full reloads only read, then navigation switches the saved work', async (t) => {
		const { page, context, visit } = await session(uid);
		t.after(() => context.close());
		page.setDefaultTimeout(25_000);
		const requests = [];
		page.on('request', request => {
			if (new URL(request.url()).pathname === '/api/quality/review') requests.push(request);
		});
		await visit(urlFor(attempt));
		const source = page.getByRole('region', { name: 'Submitted solution' });
		const ask = page.getByRole('button', { name: 'Ask', exact: true });
		await source.waitFor();
		await ask.waitFor();
		assert.equal(await source.textContent(), text);
		await page.getByRole('button', { name: 'Generate details' }).waitFor();
		assert.equal(requests.length, 1);
		assert.equal(requests[0].headers()[progressAccountHeader], uid);
		const controls = () => page.evaluate(() => Array.from(document.querySelectorAll(
			'.app > header, main a.back, main h1, main h2, .app > header .assistance-slot'
		), item => [item.getBoundingClientRect().x, item.getBoundingClientRect().y]));
		let delayed;
		t.mock.method(firestore, 'getAll', async function (...refs) {
			if (refs.length === 2 && refs[0].path === learner.collection('attempts').doc(attempt).path) {
				delayed.read = true;
				await delayed.promise;
			}
			return getAll.apply(this, refs);
		});
		for (const [width, colorScheme] of [[390, 'dark'], [1280, 'light']]) {
			await page.setViewportSize({ width, height: 850 });
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
			delayed = Promise.withResolvers();
			try {
				await page.reload({ waitUntil: 'commit' });
				await page.getByText('Loading your submission…').waitFor();
				await page.evaluate(async () => {
					await document.fonts.ready;
					await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
					window.shifts = [];
					new PerformanceObserver(list => {
						for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shifts.push(entry.value);
					}).observe({ type: 'layout-shift' });
				});
				const before = await controls();
				assert.equal(before.length, 5);
				assert.ok(delayed.read);
				assert.equal(await ask.count(), 0);
				delayed.resolve();
				await source.waitFor();
				await ask.waitFor();
				await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
				assert.deepEqual(await controls(), before);
				const shifts = await page.evaluate(() => window.shifts);
				assert.ok(shifts.reduce((sum, value) => sum + value, 0) < 0.001, JSON.stringify(shifts));
				assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			} finally { delayed.resolve(); }
		}
		assert.deepEqual(requests.map(request => request.method()), ['GET', 'GET', 'GET']);
		await clickClientLink(page, urlFor('partial'));
		await page.getByText('Saved excerpt').waitFor();
		assert.equal(await ask.count(), 0);
		assert.equal(await source.textContent(), 'ticket = int(input())');
		await clickClientLink(page, urlFor('pending'));
		await page.getByText(/couldn’t find this accepted submission/).waitFor();
		assert.equal(await source.count(), 0);
		assert.equal(await ask.count(), 0);
		await writeAttempt(uid, { ...receipt, attemptId: 'pending' }, { text });
		await page.getByRole('button', { name: 'Try again' }).click();
		await page.getByText('Waiting for the initial assessment').waitFor();
		await ask.waitFor();
		await learner.collection('codeQuality').doc('pending').set({ review });
		await source.waitFor();
		assert.equal(await source.textContent(), text);
		assert.ok(requests.every(request => request.method() === 'GET'));
	});

	await t.test('a deliberate click waits for the save, sends no code and reuses any completed review', async (t) => {
		const detail = { strength: review.note, changes: [{ aspect: 'logic', from: 2, to: 2,
			after: null, explanation: 'The next number is one larger.' }], check: 'For 3, expect 4.' };
		const { page, context, visit, reload } = await session(uid);
		t.after(() => context.close());
		page.setDefaultTimeout(25_000);
		const requests = [];
		await context.route('**/api/quality/review?*', async route => {
			requests.push(route.request());
			if (route.request().method() === 'POST') {
				// Simulate a concurrent reviewer finishing first, keeping the real browser POST and handler.
				await learner.collection('qualityDetails').doc(solutionFingerprint(receipt, text)).set({ review, detail });
			}
			await route.continue();
		});
		await visit('/progress/history');
		const link = page.locator('a[href="' + urlFor(attempt) + '"]');
		await link.waitFor();
		let reads = 0;
		t.mock.method(firestore, 'getAll', function (...refs) {
			if (refs.length === 2 && refs[0].path === learner.collection('attempts').doc(attempt).path && !reads++) {
				refs[0] = this.doc(learner.collection('attempts').doc('not-yet-saved').path);
			}
			return getAll.apply(this, refs);
		});
		const preload = page.waitForResponse(response => response.url().includes('/review/__data.json'));
		await link.hover();
		await preload;
		assert.equal(requests.length, 0);
		await link.click();
		await page.getByText('Loading your submission…').waitFor();
		await page.getByText(detail.check).waitFor();
		assert.equal(reads, 2);
		assert.deepEqual(requests.map(request => request.method()), ['GET', 'POST']);
		assert.equal(requests[1].postData(), null);
		await reload();
		await page.getByText(detail.check).waitFor();
		assert.deepEqual(requests.map(request => request.method()), ['GET', 'POST', 'GET']);
		for (const method of ['GET', 'POST']) {
			const response = await call(method);
			assert.equal(response.headers.get('cache-control'), 'private, no-store');
			assert.deepEqual(await response.json(), { status: 'ready', review, detail });
		}
		await active.set({ id: randomUUID(), year: 2024, deadline: Date.now() + 60_000 });
		const response = await page.reload();
		await page.getByText('Code reviews open after you finish your timed paper.').waitFor();
		assert.doesNotMatch(await response.text(), /ticket = int/);
		assert.equal(requests.length, 3);
		assert.equal(await page.getByRole('region', { name: 'Submitted solution' }).count(), 0);
	});
});
