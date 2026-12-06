import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { FieldValue } from '@google-cloud/firestore';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('progress returns only valid streak-credit dates for the signed-in learner', {
	skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-streak-credit', FIRESTORE_DATABASE_ID: 'tutor' });
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
	t.after(() => vite.close());
	const { GET } = await vite.ssrLoadModule('/src/routes/api/progress/+server.ts');
	const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
	const owner = randomUUID();
	const other = randomUUID();
	const db = getFirestore();
	t.after(() => db.terminate());
	const adjustment = { reason: 'Runtime startup incident', creditedAt: FieldValue.serverTimestamp() };
	await learnerDocument(db, owner).set({ streakCredits: { '2026-12-05': adjustment, '2026-02-30': adjustment } });
	const url = new URL('https://bio.example.test/api/progress');
	const read = (id, expected = id) => GET({
		request: new Request(url, { headers: expected ? { 'x-bio-progress-account': expected } : {} }),
		locals: { user: id ? { id } : null }
	});

	const own = await read(owner);
	assert.equal(own.status, 200);
	assert.match(own.headers.get('cache-control'), /private.*no-store/);
	assert.deepEqual(await own.json(), { progress: {}, streakCredits: ['2026-12-05'] });
	assert.deepEqual(await (await read(other)).json(), { progress: {} });
	assert.equal((await read(other, owner)).status, 409);
	assert.equal((await read(null)).status, 401);
});
