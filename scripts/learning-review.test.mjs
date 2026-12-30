import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const email = 'supervisor@example.test';

test('learning review respects job leases, preserves observations on failure and ties status to the latest submission', {
	skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 60_000
}, async (t) => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, {
		GCP_PROJECT_ID: 'demo-bio-threads', FIRESTORE_DATABASE_ID: 'learning-review',
		SUPERVISOR_APP: '1', SUPERVISOR_EMAILS: email, FEEDBACK_SUPERVISOR_IDENTITY: 'acme/supervisor/prj_good'
	});
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const load = (name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
	const store = await load('recommendation-store');
	const { getFirestore, learnerDocument } = await load('firestore');
	const { writeAttempt } = await load('progress-store');
	const { sessionAnalysisVersion } = await vite.ssrLoadModule('/src/lib/progress/session-analysis.ts');
	const worker = await vite.ssrLoadModule('/src/routes/api/recommendations/refresh/+server.ts');
	const supervisor = await vite.ssrLoadModule('/src/routes/student/[uid]/learning-review/+server.ts');
	const db = getFirestore();
	t.after(() => db.terminate());
	const uid = randomUUID();
	const learner = learnerDocument(db, uid);
	const key = store.recommendationJobKey(uid);
	const header = store.recommendationDocument(db, key);
	const job = (revision) => store.analysisJobDocument(db, key, revision);
	const url = new URL('https://supervisor.example.test/student/' + uid + '/learning-review');
	const request = (method, origin = url.origin, user = { email }) => supervisor[method]({
		locals: { user }, url, params: { uid }, request: new Request(url, { method, headers: { origin } })
	});
	const read = async () => {
		const response = await request('GET');
		assert.equal(response.status, 200);
		assert.match(response.headers.get('cache-control'), /private, no-store/);
		return response.json();
	};
	await assert.rejects(request('POST', url.origin, { email: 'student@example.test' }), { status: 303 });
	assert.equal((await request('POST', 'https://elsewhere.test')).status, 403);
	assert.equal((await request('POST')).status, 404);
	await learner.set({ identity: { name: 'Sample student' } });
	assert.equal((await read()).status, 'empty');
	assert.equal(await store.refreshSessionAnalysis(uid, true), null);

	const recordedAt = '2026-12-05T11:00:00.000Z';
	const attempt = { questionId: 'longest-run', attemptId: randomUUID(), recordedAt, passed: true, passedCases: 4, totalCases: 4 };
	await writeAttempt(uid, attempt);
	const original = job(attempt.attemptId);
	assert.equal((await read()).status, 'queued');
	assert.equal((await read()).qualityPending, true);
	assert.equal(await store.refreshSessionAnalysis(uid, true), null);
	const dispatch = await store.claimDispatch(key, attempt.attemptId);
	const claim = await store.claimRecommendationWork(key, attempt.attemptId);
	assert.equal((await read()).status, 'running');
	await store.saveRecommendationResult(key, attempt.attemptId, claim.lease);
	await store.finishDispatch(key, attempt.attemptId, dispatch.lease, true);
	assert.equal((await read()).status, 'retrying');
	assert.ok((await original.get()).get('recoverAfter') < Date.now() + 70_000, 'late admission must not extend the retry');
	await original.update({ recoverAfter: Date.now() - 1 });
	const stalled = await read();
	assert.equal(stalled.status, 'stalled');
	assert.equal(stalled.pending, false);
	assert.equal(await store.refreshSessionAnalysis(uid, true), attempt.attemptId);
	assert.equal((await original.get()).get('refreshHistory'), true);
	assert.equal(await store.refreshSessionAnalysis(uid, true), null, 'a second click joins the recovered job');
	const replacement = await store.claimDispatch(key, attempt.attemptId);
	assert.notEqual(replacement.dispatchId, dispatch.dispatchId, 'a stale workflow hook cannot acknowledge a new manual run');
	await store.finishDispatch(key, attempt.attemptId, replacement.lease, false);
	await original.update({ recoverAfter: Date.now() - 1 });
	const ambiguousRetry = await store.claimDispatch(key, attempt.attemptId);
	assert.equal(ambiguousRetry.dispatchId, replacement.dispatchId, 'an ambiguous admission retry retains its hook');
	await store.finishDispatch(key, attempt.attemptId, ambiguousRetry.lease, true);
	await original.update({ recoverAfter: Date.now() - 1 });
	const automatic = await store.claimDispatch(key, attempt.attemptId);
	assert.notEqual(automatic.dispatchId, replacement.dispatchId, 'automatic recovery also replaces an expired confirmed run');

	const assessment = {
		version: 9, coaching: 'probe', covered: { from: recordedAt, to: recordedAt, coding: 1, written: 0, ask: 0 },
		observation: { text: 'A boundary case passed.', comparison: 'observation',
			evidence: [{ problemId: attempt.questionId, at: recordedAt, event: 'saved-' + attempt.attemptId, label: 'Accepted submission' }] },
		nextCheck: { questionId: attempt.questionId, successCheck: 'Trace it.', ifBlocked: 'Try a small case.' }
	};
	const recommendation = {
		questionId: attempt.questionId, picks: [attempt.questionId], reason: 'Trace', focus: 'Trace', rationale: 'Trace',
		basedOnAttemptId: attempt.attemptId, source: 'model', analysis: assessment, updatedAt: '2026-12-05T11:01:00.000Z'
	};
	const retry = await store.claimRecommendationWork(key, attempt.attemptId);
	await store.saveRecommendationResult(key, attempt.attemptId, retry.lease, recommendation);
	await header.update({ 'recommendation.analysis.version': sessionAnalysisVersion });
	const stillReviewing = await read();
	assert.equal(stillReviewing.status, 'ready');
	assert.equal(stillReviewing.qualityPending, true, 'the separate quality step can finish after the recommendation');
	assert.equal(stillReviewing.quality, undefined);
	assert.equal(await store.refreshSessionAnalysis(uid, true), null);
	await original.update({ qualityPending: false });
	assert.equal((await read()).quality[0].attemptId, attempt.attemptId);
	await header.update({ 'recommendation.analysis.version': 10, analysisVersion: 10 });
	assert.equal((await read()).assessmentAt, recommendation.updatedAt, 'keep the previous curriculum review visible during refresh');
	await header.update({ 'recommendation.analysis.version': 9 });
	await header.update({ analysisVersion: 9 });
	const outdated = await read();
	assert.equal(outdated.status, 'outdated');
	assert.equal(outdated.pending, false);
	assert.equal(outdated.latestAt, recordedAt);
	assert.equal(outdated.assessmentAt, recommendation.updatedAt);
	assert.equal(outdated.evidence[0].problem.id, attempt.questionId);
	assert.equal(outdated.picksAdjusted, true);
	assert.equal(outdated.assessment.nextCheck, null);
	const refreshes = await Promise.all([store.refreshSessionAnalysis(uid), store.refreshSessionAnalysis(uid, true)]);
	assert.equal(refreshes.filter(Boolean).length, 1, 'a manual request and prompt upgrade share one job');
	const upgraded = refreshes.find(Boolean);
	assert.ok(upgraded && upgraded !== attempt.attemptId);
	assert.equal(await store.refreshSessionAnalysis(uid), null);
	const queued = await read();
	assert.equal(queued.qualityPending, true);
	assert.equal(queued.quality, undefined);
	assert.equal(queued.assessmentAt, recommendation.updatedAt);
	assert.equal(queued.pending, true);

	const run = await store.claimRecommendationWork(key, upgraded);
	const { analysis: ignored, ...fallback } = recommendation;
	await store.saveRecommendationResult(key, upgraded, run.lease, {
		...fallback, source: 'fallback', updatedAt: '2026-12-07T11:00:00.000Z'
	});
	const failed = await read();
	assert.equal(failed.status, 'fallback');
	assert.equal(failed.assessmentAt, recommendation.updatedAt);
	assert.notEqual(failed.updatedAt, failed.assessmentAt);
	assert.equal(failed.assessment.observation.text, assessment.observation.text);
	assert.equal(failed.assessment.nextCheck, null);
	assert.equal(await store.refreshSessionAnalysis(uid, true), null, 'quality still running');
	await job(upgraded).update({ qualityUntil: Date.now() - 1 });
	assert.equal((await read()).qualityPending, false);
	assert.equal((await read()).qualityIncomplete, true);

	const { publicKey, privateKey } = await generateKeyPair('RS256');
	const jwk = { ...await exportJWK(publicKey), kid: randomUUID(), alg: 'RS256' };
	const token = await new SignJWT({ project_id: 'prj_good', environment: 'production' })
		.setProtectedHeader({ alg: 'RS256', kid: jwk.kid }).setIssuer('https://oidc.vercel.com/acme')
		.setAudience('https://vercel.com/acme').setSubject('owner:acme:project:supervisor:environment:production')
		.setIssuedAt().setExpirationTime('5m').sign(privateKey);
	process.env.VERCEL_OIDC_TOKEN = token;
	const workerUrl = 'https://bio.eviworld.com/api/recommendations/refresh';
	let refresh;
	t.mock.method(globalThis, 'fetch', async (input, init) => {
		const target = String(input?.url ?? input);
		if (target === 'https://oidc.vercel.com/acme/.well-known/jwks') return Response.json({ keys: [jwk] });
		assert.equal(target, workerUrl);
		assert.equal(init.method, 'POST');
		assert.equal(init.headers.authorization, 'Bearer ' + token);
		assert.deepEqual(JSON.parse(init.body), { uid });
		// Simulate workflow admission locally. Never dispatch paid work in this test.
		refresh = await store.refreshSessionAnalysis(uid, true);
		return new Response(null, { status: 202 });
	});
	const call = (body, auth) => worker.POST({ request: new Request(workerUrl, {
		method: 'POST', headers: { authorization: 'Bearer ' + auth }, body: JSON.stringify(body)
	}) });
	assert.equal((await call({ uid }, 'forged')).status, 403);
	assert.equal((await call({ uid: 'invalid/student' }, token)).status, 400);
	const response = await request('POST');
	assert.equal(response.status, 200);
	assert.equal((await response.json()).status, 'queued');
	assert.ok(refresh && refresh !== upgraded);
	assert.equal((await call({ uid }, token)).status, 204, 'duplicate request joins the active job');
	const current = await store.claimRecommendationWork(key, refresh);
	await store.saveRecommendationResult(key, refresh, current.lease, {
		...recommendation, analysis: { ...assessment, version: sessionAnalysisVersion }
	});
	await job(refresh).update({ qualityPending: false });
	const ready = await read();
	assert.equal(ready.status, 'ready');
	assert.equal(ready.picksAdjusted, true);
	assert.equal(ready.pending, false, 'eligibility changes do not indicate queued work');
	assert.equal(ready.quality[0].attemptId, attempt.attemptId);
	assert.equal((await header.get()).get('previousAssessment'), undefined);

	const written = { attemptId: randomUUID(), kind: 'text', questionId: 'foundation-run-trace',
		recordedAt: '2026-12-10T11:00:00.000Z', answer: 'Three' };
	// The first sync after an upgrade can be an older offline coding receipt.
	const legacy = randomUUID();
	await learnerDocument(db, legacy).collection('textCompletions').doc(written.questionId).set(written);
	await writeAttempt(legacy, attempt);
	const legacyKey = store.recommendationJobKey(legacy);
	assert.equal((await store.recommendationDocument(db, legacyKey).get()).get('revision'), written.attemptId);
	assert.equal((await store.readSupervisorReview(legacy)).status, 'queued');
	assert.deepEqual(new Set(await store.dueRecommendationJobs(legacyKey)), new Set([written.attemptId, attempt.attemptId]));
	await learner.collection('textAttempts').doc(written.attemptId).set(written);
	assert.equal((await read()).status, 'outdated');
	const latest = await store.refreshSessionAnalysis(uid, true);
	assert.equal((await job(latest).get()).get('attempt.attemptId'), written.attemptId);
	const lateClaim = await store.claimRecommendationWork(key, latest);
	const newer = { ...attempt, attemptId: randomUUID(), recordedAt: '2026-12-11T11:00:00.000Z' };
	await writeAttempt(uid, newer);
	await store.saveRecommendationResult(key, latest, lateClaim.lease, recommendation);
	assert.equal((await header.get()).get('revision'), newer.attemptId);
	assert.equal((await read()).status, 'queued');
});
