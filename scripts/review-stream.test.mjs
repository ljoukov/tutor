import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { readReview, reviewStreamType } from '../src/lib/supervisor/review-stream.ts';

const review = { status: 'available', review: {
	naming: 'clear', readability: 'refine', logic: 'clear', efficiency: 'clear',
	note: 'A loop isn’t needed. Try “ab” × 3.'
} };
const headers = { 'content-type': reviewStreamType + '; charset=utf-8' };

test('the reader handles split UTF-8, batched lines, unknown stages and cached JSON', async () => {
	const bytes = new TextEncoder().encode(JSON.stringify({ result: review }) + '\n');
	const response = new Response(new ReadableStream({
		start(controller) {
			controller.enqueue(new TextEncoder().encode('{"stage":"loa'));
			controller.enqueue(new TextEncoder().encode('ding"}\r\n\n{"stage":"constructor"}\n{"stage":"edits"}\n'));
			for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
			controller.close();
		}
	}), { headers });
	const stages = [];
	assert.deepEqual(await readReview(response, stage => stages.push(stage)), review);
	assert.deepEqual(stages, ['loading', 'edits']);
	assert.deepEqual(await readReview(Response.json(review), assert.fail), review);
});

test('the reader rejects missing, interrupted and overlong streams and stops at a terminal event', async () => {
	await assert.rejects(readReview(new Response(null, { headers }), assert.fail), /Missing review stream/);
	for (const body of ['{"result":', ' '.repeat(1_000_001)]) {
		await assert.rejects(readReview(new Response(body, { headers }), assert.fail), /Incomplete review stream/);
	}
	for (const error of ['paper_active', 'not_found', 'unavailable']) {
		let cancelled = false;
		const response = new Response(new ReadableStream({
			start(controller) {
				controller.enqueue(new TextEncoder().encode(JSON.stringify({ error }) + '\n{"stage":"save"}\n'));
			},
			cancel() { cancelled = true; }
		}), { headers });
		await assert.rejects(readReview(response, assert.fail), /Review unavailable/);
		assert.ok(cancelled);
	}
});

test('review streaming publishes only progress until generation and the last paper check finish', { timeout: 30_000 }, async t => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { streamReview } = await vite.ssrLoadModule('/src/lib/server/review-response.ts');
	const events = async response => (await response.text()).trim().split('\n').map(line => JSON.parse(line));

	await t.test('stages arrive before the result is ready', async () => {
		const finish = Promise.withResolvers(), started = Promise.withResolvers();
		const response = streamReview(async show => {
			show('planning');
			await finish.promise;
			show('save');
			return review;
		}, async () => false);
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
		finish.resolve();
		assert.deepEqual(await reading, review);
		assert.deepEqual(stages, ['loading', 'planning', 'save']);
	});

	await t.test('a paper started during generation blocks the completed result', async () => {
		let locked = false;
		const response = streamReview(async show => {
			show('edits');
			locked = true;
			return review;
		}, async () => locked);
		assert.deepEqual(await events(response), [{ stage: 'loading' }, { stage: 'edits' }, { error: 'paper_active' }]);
		assert.deepEqual(await events(streamReview(async () => null)), [{ stage: 'loading' }, { error: 'not_found' }]);
	});

	await t.test('closing the page does not interrupt saving a review already in progress', async () => {
		const finish = Promise.withResolvers(), saved = Promise.withResolvers();
		const response = streamReview(async show => {
			await finish.promise;
			show('save');
			saved.resolve();
			return review;
		});
		const reader = response.body.getReader();
		assert.deepEqual(JSON.parse(new TextDecoder().decode((await reader.read()).value)), { stage: 'loading' });
		await reader.cancel();
		finish.resolve();
		await saved.promise;
		assert.equal((await reader.read()).done, true);
	});

	await t.test('provider errors cannot disclose learner work to the stream or log', async t => {
		const logs = [];
		t.mock.method(console, 'warn', (...args) => logs.push(args));
		const response = streamReview(async show => {
			show('strength');
			throw new Error('private-input: print(learner_code)');
		});
		assert.deepEqual(await events(response), [{ stage: 'loading' }, { stage: 'strength' }, { error: 'unavailable' }]);
		assert.match(JSON.stringify(logs), /quality\.stream/);
		assert.doesNotMatch(JSON.stringify(logs), /private-input|learner_code/);
	});
});
