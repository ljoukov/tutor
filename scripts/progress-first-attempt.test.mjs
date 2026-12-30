import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

function attempt(questionId, attemptId, minute, passed) {
	return { questionId, attemptId, recordedAt: new Date(Date.UTC(2026, 11, 1, 9, minute)).toISOString(),
		passed, passedCases: passed ? 4 : 2, totalCases: 4, utcOffsetMinutes: -60 };
}

test('legacy first attempts come from the signed-in learner’s receipts', {
	skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async t => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-first-attempt', FIRESTORE_DATABASE_ID: 'tutor',
		FIRESTORE_SERVICE_ACCOUNT_JSON: '', GCP_WORKLOAD_IDENTITY_POOL_ID: '' });
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
	t.after(() => vite.close());
	const load = name => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
	const { getFirestore, learnerDocument } = await load('firestore');
	const { readProgress, writeAttempt } = await load('progress-store');
	const db = getFirestore();
	t.after(() => db.terminate());
	const uid = randomUUID();
	const learner = learnerDocument(db, uid);
	const summary = id => learner.collection('questions').doc(id);
	const receipt = item => learner.collection('attempts').doc(item.attemptId);
	const seed = async (record, receipts) => {
		const batch = db.batch();
		batch.set(summary(record.best.questionId), record);
		for (const item of receipts) batch.set(receipt(item), item);
		await batch.commit();
	};
	const solved = (firstSolved, latest = firstSolved) => ({
		attempts: 2, solved: true, best: firstSolved, latest, firstSolved,
		bestQuality: { attemptId: firstSolved.attemptId, gems: 3 }
	});
	const id = 'next-ticket';
	const early = { ...attempt(id, 'z', 1, false), problemSnapshot: 'original', assessment: { mode: 'check', assistance: 'used' } };
	const pass = attempt(id, 'a', 2, true);
	const original = solved(pass);
	await seed(original, [pass, early]);
	await learnerDocument(db, randomUUID()).collection('attempts').doc('other').set(attempt(id, 'other', 0, true));

	await t.test('read-only access never triggers a repair', async () => {
		assert.deepEqual((await readProgress(uid, { repairLegacy: false }))[id], original);
		assert.deepEqual((await summary(id).get()).data(), original);
	});

	await t.test('repairs first submissions once, without changing a solve or inventing a failed start', async () => {
		const other = 'packing-trays';
		const direct = attempt(other, 'direct', 1, true);
		const retry = attempt(other, 'retry', 2, false);
		await seed(solved(direct, retry), [retry, direct]);
		const tie = 'display-reading';
		const tiePass = attempt(tie, 'tie-b', 3, true);
		const tieFail = attempt(tie, 'tie-a', 3, false);
		await seed(solved(tiePass), [tiePass, tieFail]);
		const legacy = 'two-baskets';
		const old = attempt(legacy, 'old', 1, true);
		const later = attempt(legacy, 'later', 5, true);
		await seed({ attempts: 2, solved: true, best: later, latest: later }, [later, old]);
		const gap = 'longest-run';
		const missing = solved(attempt(gap, 'missing', 4, true));
		await seed(missing, [attempt(gap, 'partial', 1, false)]);
		const uncertain = 'vote-cards';
		const unknown = solved(attempt(uncertain, 'unknown-result', 3, true));
		const incomplete = attempt(uncertain, 'unmarked', 1, false);
		delete incomplete.passed;
		await seed(unknown, [incomplete, unknown.firstSolved]);
		const single = 'two-even-piles';
		const justOne = { ...solved(attempt(single, 'only', 3, true)), attempts: 1 };
		await seed(justOne, [justOne.firstSolved]);

		const progress = await readProgress(uid);
		assert.deepEqual(progress[id], { ...original, firstAttempt: early });
		assert.deepEqual((await summary(id).get()).data(), progress[id]);
		assert.deepEqual(progress[other], { ...solved(direct, retry), firstAttempt: direct });
		assert.deepEqual(progress[tie].firstAttempt, tieFail);
		assert.deepEqual(progress[legacy].firstAttempt, old);
		assert.deepEqual(progress[legacy].firstSolved, old);
		assert.deepEqual(progress[gap], missing, 'a partial history cannot establish the first submission');
		assert.deepEqual(progress[uncertain], unknown, 'a missing verdict is not a failed submission');
		assert.deepEqual(progress[single], justOne);
		const { solveMilestones } = await vite.ssrLoadModule('/src/lib/progress/solve-milestones.ts');
		const fixes = solveMilestones(progress).find(group => group.kind === 'debug');
		assert.equal(fixes.count, 1, 'only the verified failure strictly before acceptance earns a fix');
		assert.equal(fixes.badges[0].attemptId, pass.attemptId);
		assert.equal(fixes.badges[0].earnedAt, pass.recordedAt);
		assert.deepEqual((await receipt(early).get()).data(), early);
		const spy = t.mock.method(db, 'runTransaction');
		try {
			assert.deepEqual(await readProgress(uid), progress);
			assert.equal(spy.mock.callCount(), 0, 'a refresh reads only the summaries');
		} finally {
			spy.mock.restore();
		}
	});

	await t.test('a new write before the first refresh repairs in the same transaction and respects offline order', async () => {
		const q = 'counter-queue';
		const failed = attempt(q, 'first-failure', 3, false);
		const accepted = attempt(q, 'accepted', 5, true);
		const repeat = attempt(q, 'repeat', 7, true);
		await seed(solved(accepted), [accepted, failed]);
		const written = await writeAttempt(uid, repeat);
		assert.equal(written.attempts, 3);
		assert.deepEqual(written.firstAttempt, failed);
		assert.deepEqual(written.firstSolved, accepted);
		assert.deepEqual(written.bestQuality, solved(accepted).bestQuality);
		assert.deepEqual(await writeAttempt(uid, repeat), written);
		const delayed = attempt(q, 'delayed', 1, false);
		const updated = await writeAttempt(uid, delayed);
		assert.equal(updated.attempts, 4);
		assert.deepEqual(updated.firstAttempt, delayed);
		assert.deepEqual(updated.firstSolved, accepted);
		assert.deepEqual((await readProgress(uid))[q], updated);
	});

	await t.test('solving an older unfinished question recovers the earlier failures', async () => {
		const q = 'numbered-dial';
		const first = attempt(q, 'dial-first', 1, false);
		const last = attempt(q, 'dial-last', 2, false);
		const answer = attempt(q, 'dial-correct', 3, true);
		await seed({ attempts: 2, solved: false, best: last, latest: last }, [last, first]);
		const written = await writeAttempt(uid, answer);
		assert.deepEqual(written.firstAttempt, first);
		assert.deepEqual(written.firstSolved, answer);
		assert.equal(written.attempts, 3);
	});

	await t.test('repair batches cover more than one query and never combine different questions', async () => {
		const batch = db.batch();
		const ids = Array.from({ length: 32 }, (_, n) => 'archive-' + n);
		for (const key of ids) {
			const failed = attempt(key, key + '-first', 1, false);
			const pass = attempt(key, key + '-pass', 2, true);
			batch.set(summary(key), solved(pass));
			batch.set(receipt(failed), failed);
			batch.set(receipt(pass), pass);
		}
		await batch.commit();
		const repaired = await readProgress(uid);
		for (const key of ids) assert.equal(repaired[key].firstAttempt.attemptId, key + '-first');
	});
});
