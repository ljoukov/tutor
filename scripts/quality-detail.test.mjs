import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const questionId = 'next-ticket';
const code = 'n = int(input())\r\ntickets = [n]\r\nfor t in tickets:\r\n    print(t + 1)\r\n';
const review = { naming: 'clear', readability: 'refine', logic: 'clear', efficiency: 'clear',
	note: 'Remove the single-item list and loop.' };
const remove = { aspect: 'readability', before: 'tickets = [n]', after: '', explanation: 'There is only one ticket.' };
const simplify = { aspect: 'readability', before: 'for t in tickets:\n    print(t + 1)', after: 'print(n + 1)',
	explanation: 'Print the next number directly.' };
const response = (...changes) => ({ value: { strength: 'The input is read once.', changes, check: 'Input 3 should give 4.' } });
const unexpected = () => assert.fail('Unexpected model request');

test('supervisor details expand the saved assessment without delaying or changing the award', {
	skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-quality', FIRESTORE_DATABASE_ID: 'quality-detail' });
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const load = (name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
	const { writeAttempt } = await load('progress-store');
	const { analysisJobDocument, recommendationJobKey } = await load('recommendation-store');
	const { getFirestore, learnerDocument } = await load('firestore');
	const { rateSolution, readSolutionQuality, solutionFingerprint } = await load('solution-quality');
	const { generateQualityDetail, readQualityDetail, explainSolution } = await load('quality-detail');
	const { revisedSolution } = await vite.ssrLoadModule('/src/lib/supervisor/quality-detail.ts');
	const db = getFirestore();
	t.after(() => db.terminate());
	const uid = randomUUID();
	const learner = learnerDocument(db, uid);
	async function save(account, snapshot, passed = true, queued = false) {
		const attempt = { questionId, attemptId: randomUUID(), recordedAt: new Date().toISOString(),
			passed, passedCases: passed ? 6 : 0, totalCases: 6 };
		await writeAttempt(account, attempt, snapshot);
		if (!queued) await analysisJobDocument(db, recommendationJobKey(account), attempt.attemptId).delete();
		return attempt.attemptId;
	}

	await t.test('the second prompt receives the first prompt, input, ratings and note exactly once', async () => {
		const id = await save(uid, { text: code }, true, true);
		const details = (generate = unexpected) => generateQualityDetail(uid, questionId, id, generate);
		assert.equal((await details()).status, 'pending', 'immediate review must wait for the queued award');
		const requests = [];
		await rateSolution(uid, id, false, async (request) => {
			requests.push(request);
			assert.equal((await details()).status, 'pending');
			return { value: review };
		});
		assert.equal(requests.length, 1);
		const award = { status: 'rated', gems: 2, earned: 2 };
		assert.deepEqual(await readSolutionQuality(uid, id), award);
		assert.deepEqual(await readQualityDetail(uid, questionId, id), { status: 'available', review, gems: 2 });
		const ready = await details(async (request) => {
			requests.push(request);
			assert.equal((await details()).status, 'generating', 'a second viewer joins the same generation');
			return response(simplify, remove);
		});
		assert.equal(requests.length, 2);
		const [quick, full] = requests;
		assert.equal(JSON.parse(quick.input).code, code);
		assert.ok(full.instructions.includes(quick.instructions));
		assert.deepEqual(JSON.parse(full.input), { ...JSON.parse(quick.input), review, score: 2 });
		assert.equal(ready.status, 'ready');
		assert.deepEqual(ready.review, review);
		assert.deepEqual(ready.detail.changes.map(({ from, to }) => [from, to]), [[2, 2], [3, 4]]);
		assert.equal(revisedSolution(code, ready.detail.changes), 'n = int(input())\nprint(n + 1)\n');
		assert.deepEqual(await details(), ready);
		assert.deepEqual(await generateQualityDetail(uid, questionId, await save(uid, { text: code }), unexpected), ready);
		assert.deepEqual(await readSolutionQuality(uid, id), award);
		assert.equal((await learner.collection('submissionCode').doc(id).get()).get('text'), code);
	});

	await t.test('only complete accepted work from the requested learner and problem is eligible', async () => {
		const id = await save(uid, { text: code });
		assert.equal(await generateQualityDetail(randomUUID(), questionId, id, unexpected), null);
		assert.equal(await generateQualityDetail(uid, 'counter-queue', id, unexpected), null);
		assert.equal(await generateQualityDetail(uid, questionId, await save(uid, { text: code }, false), unexpected), null);
		for (const snapshot of [undefined, { text: code, truncated: true }]) {
			const result = await generateQualityDetail(uid, questionId, await save(uid, snapshot), unexpected);
			assert.equal(result.status, 'unavailable');
		}
	});

	await t.test('legacy work gets both prompts once without issuing or changing historical awards', async () => {
		for (const previouslyRated of [false, true]) {
			const account = randomUUID();
			const id = await save(account, { text: code });
			const records = learnerDocument(db, account);
			const grade = records.collection('solutionQualityReviews').doc(solutionFingerprint({ questionId }, code));
			const award = previouslyRated ? { gems: 3, award: { attemptId: id, earned: 3 } } : undefined;
			if (award) await grade.set(award);
			const calls = [];
			const ready = await generateQualityDetail(account, questionId, id, (request) => {
				calls.push(JSON.parse(request.input));
				return calls.length === 1 ? { value: review } : response(remove, simplify);
			});
			assert.equal(calls.length, 2);
			assert.deepEqual(calls[1], { ...calls[0], review, score: 2 });
			assert.equal(ready.gems, award?.gems);
			assert.deepEqual((await grade.get()).data(), award);
			assert.deepEqual((await records.collection('codeQuality').doc(id).get()).get('review'), review);
			assert.deepEqual(await generateQualityDetail(account, questionId, id, unexpected), ready);
		}
	});

	await t.test('a legacy detail retry reuses its assessment until the real grade supersedes it', async () => {
		const account = randomUUID();
		await save(account, { text: 'print(int(input()) + 1)' });
		const id = await save(account, { text: code });
		const details = (generate = unexpected) => generateQualityDetail(account, questionId, id, generate);
		const calls = [];
		await assert.rejects(details(async ({ input }) => {
			calls.push(JSON.parse(input));
			if (calls.length === 1) return { value: review };
			assert.deepEqual(await details(), { status: 'generating', review });
			throw new Error('Interrupted detail prompt');
		}), /Interrupted detail prompt/);
		assert.deepEqual(await readQualityDetail(account, questionId, id), { status: 'available', review });
		const ready = await details(({ input }) => {
			calls.push(JSON.parse(input));
			return response(remove, simplify);
		});
		assert.equal(ready.status, 'ready');
		assert.equal(calls.length, 3);
		assert.deepEqual(calls[2], calls[1]);
		const updated = { ...review, note: 'Simplify the loop over one ticket.' };
		await rateSolution(account, id, false, async () => {
			assert.deepEqual(await details(), { status: 'pending' });
			return { value: updated };
		});
		assert.deepEqual(await readQualityDetail(account, questionId, id), { status: 'available', review: updated, gems: 2 });
		const refreshed = await details(({ input }) => {
			assert.deepEqual(JSON.parse(input).review, updated);
			return response(remove, simplify);
		});
		assert.equal(refreshed.status, 'ready');
		assert.deepEqual(await details(), refreshed);
	});

	await t.test('a grade starting during a legacy explanation takes precedence over its cached result', async () => {
		const account = randomUUID();
		const id = await save(account, { text: code });
		const records = learnerDocument(db, account);
		const grade = records.collection('solutionQualityReviews').doc(solutionFingerprint({ questionId }, code));
		const result = await generateQualityDetail(account, questionId, id, async ({ input }) => {
			if (!JSON.parse(input).review) return { value: review };
			await grade.set({ lease: randomUUID(), until: Date.now() + 60_000 });
			return response(remove, simplify);
		});
		assert.deepEqual(result, { status: 'pending' });
		assert.equal((await records.collection('codeQuality').doc(id).get()).exists, false);
		const updated = { ...review, naming: 'refine' };
		await grade.set({ review: updated, gems: 2 });
		assert.deepEqual(await readQualityDetail(account, questionId, id), { status: 'available', review: updated, gems: 2 });
	});

	await t.test('bad edits release their lease and a clear solution keeps its original code', async () => {
		const text = 'print(int(input()) + 1)';
		const id = await save(uid, { text });
		const clear = { ...review, readability: 'clear', note: 'One direct update.' };
		await rateSolution(uid, id, false, () => ({ value: clear }));
		const details = (generate) => generateQualityDetail(uid, questionId, id, generate);
		await assert.rejects(details(() => response(simplify)), /Unmatched source/);
		assert.equal((await readQualityDetail(uid, questionId, id)).status, 'available');
		const ready = await details(() => response({ aspect: 'logic', before: text, after: null, explanation: clear.note }));
		assert.equal(ready.status, 'ready');
		assert.equal(revisedSolution(text, ready.detail.changes), text);
	});

	await t.test('ambiguous, overlapping, contradictory and invalid edits are rejected', async () => {
		const explain = (text, ...changes) => explainSolution({ code: text }, review, () => response(...changes));
		await assert.rejects(explain(code + 'tickets = [n]', remove), /Unmatched source/);
		await assert.rejects(explain(code, simplify, { ...simplify, before: '    print(t + 1)' }), /Overlapping/);
		await assert.rejects(explain(code, { ...simplify, aspect: 'logic' }), /Unexpected source edit/);
		await assert.rejects(explain(code, { ...simplify, after: 'print(' }), /Invalid Python/);
	});

	await t.test('the review streams stages only and retries a mismatched excerpt once', async () => {
		const account = randomUUID();
		const id = await save(account, { text: code });
		await rateSolution(account, id, false, () => ({ value: review }));
		const stages = [];
		let calls = 0;
		const ready = await generateQualityDetail(account, questionId, id, request => {
			request.onEvent({ type: 'delta', channel: 'thought', text: 'private' });
			request.onEvent({ type: 'delta', channel: 'response', text: '{"strength":"Good","cha' });
			request.onEvent({ type: 'delta', channel: 'response', text: 'nges":[{"before":"code"}],' });
			request.onEvent({ type: 'delta', channel: 'response', text: '"check":' });
			if (++calls === 1) return response({ ...remove, before: 'wrong' });
			return response(remove, simplify);
		}, stage => stages.push(stage));
		assert.equal(ready.status, 'ready');
		assert.equal(calls, 2);
		assert.deepEqual(stages, ['planning', 'strength', 'edits', 'trace', 'validate', 'repair',
			'strength', 'edits', 'trace', 'validate', 'save']);
	});

	await t.test('a failed revision can be replaced once without regrading, exposing a partial edit or losing the first result', async () => {
		const account = randomUUID();
		const id = await save(account, { text: code });
		await rateSolution(account, id, false, () => ({ value: review }));
		const bad = await generateQualityDetail(account, questionId, id, () => response({ ...simplify, after: 'print(0)' }));
		const retry = generate => generateQualityDetail(account, questionId, id, generate, () => {}, true);
		await assert.rejects(retry(() => { throw new Error('offline'); }));
		assert.deepEqual(await readQualityDetail(account, questionId, id), bad);
		const fixed = await retry(async () => {
			assert.equal((await retry(unexpected)).status, 'generating');
			return response(remove, simplify);
		});
		assert.equal(fixed.regenerated, true);
		assert.equal(fixed.gems, bad.gems);
		assert.deepEqual(fixed.review, bad.review);
		assert.deepEqual(await retry(unexpected), fixed);
	});
});
