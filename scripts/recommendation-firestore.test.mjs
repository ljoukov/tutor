import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('each saved submission gets one analysis and only the newest recorded attempt sets the next exercise', {
	skip: !emulator && 'Set FIRESTORE_EMULATOR_HOST to a local emulator.',
	timeout: 100_000
}, async (t) => {
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	process.env.GCP_PROJECT_ID = 'demo-bio-threads';
	process.env.FIRESTORE_DATABASE_ID = 'tutor';
	const { createServer } = await import('vite');
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const load = (name) => vite.ssrLoadModule('/src/lib/server/' + name + '.ts');
	const [{ writeAttempt, readProgress }, store, { processRecommendationJob }, ask, { getFirestore, learnerDocument },
		{ dispatchRecommendation }, { paperQuestions }] = await Promise.all(
		['progress-store', 'recommendation-store', 'recommendation-worker', 'ask-store', 'firestore', 'recommendation-dispatch', 'paper-questions'].map(load));
	const account = 'qa-' + randomUUID();
	const other = 'qa-' + randomUUID();
	const key = store.recommendationJobKey(account);
	const attempt = (questionId, time, passed = true) => ({
		questionId, attemptId: randomUUID(), recordedAt: new Date(time).toISOString(), passed, passedCases: passed ? 3 : 1, totalCases: 3
	});
	const early = attempt('longest-run', 1000);
	const recent = attempt('look-and-say', 2000);
	const offline = attempt('two-stamps', 500);
	assert.equal((await store.readRecommendationState(account)).pending, false);
	async function turn(who, scope, request) {
		const thread = (await ask.readThreadView(who, scope)).threadId;
		const id = randomUUID();
		const { lease } = await ask.beginAskTurn(who, scope, thread, id, request);
		assert.equal(await ask.completeAskTurn(who, scope, thread, id, lease, 'Saved reply.'), true);
	}
	await turn(account, 'general', { page: 'practice', action: 'ask', text: 'My next exercise?' });
	await turn(account, 'exercise/look-and-say', { questionId: 'look-and-say', action: 'ask', text: 'Why?', code: 'print(3)', runOutput: 'Got 3' });
	await turn(account, 'written/qa-part', { writtenId: 'qa-part', action: 'ask', text: 'My explanation?', writtenAnswer: 'Check both endpoints.' });
	await turn(other, 'general', { page: 'practice', action: 'ask', text: 'PRIVATE_OTHER_ACCOUNT' });
	const days = learnerDocument(getFirestore(), account).collection('activityDays');
	const sittings = learnerDocument(getFirestore(), account).collection('paperSittings');
	const otherSittings = learnerDocument(getFirestore(), other).collection('paperSittings');
	const now = Date.now();
	const year = 2025;
	const questions = paperQuestions(year);
	const firstWrittenMarks = Object.fromEntries(questions[0].parts.map(({ id }) => [id, 0]));
	const markedPaper = { year, startedAt: now - 5000, deadline: now - 3000, finishedAt: now - 4000,
		marks: { q1: 3, q2: 0, ...firstWrittenMarks }, answers: { q1: 'PRIVATE_PAPER_ANSWER' } };
	const day = (age) => new Date(Date.now() - age * 86_400_000).toISOString().slice(0, 10);
	await Promise.all([
		sittings.doc('PRIVATE_PAPER_ID').set(markedPaper),
		sittings.doc('active-paper').set({ ...markedPaper, year: 2026, startedAt: now - 2000, deadline: now + 3_600_000, finishedAt: null }),
		otherSittings.doc('other-paper').set({ ...markedPaper, year: 2024 }),
		days.doc(day(0)).set({ resources: { 'look-and-say': { engagedSeconds: 123, runOutcomes: { 'syntax-error': 2 }, seconds: { idle: 999999 }, submitOutcomes: { passed: 1 } } } }),
		days.doc(day(2)).set({ resources: { 'look-and-say': { engagedSeconds: 26, runOutcomes: { passed: 4 } } } }),
		days.doc(day(3)).set({ resources: { 'look-and-say': { engagedSeconds: 10 } } }),
		days.doc(day(28)).set({ resources: { 'look-and-say': { engagedSeconds: 88888 } } })
	]);
	await Promise.all([writeAttempt(account, early), writeAttempt(account, recent, { text: 'print(3)' }), writeAttempt(account, recent, { text: 'print(3)' })]);
	assert.equal((await readProgress(account))['look-and-say'].attempts, 1);
	assert.equal((await store.readRecommendationState(account)).pending, true);
	const due = await store.dueRecommendationJobs(key);
	assert.ok(due.includes(recent.attemptId));
	const [lease1, lease2] = await Promise.all([store.claimDispatch(key, recent.attemptId), store.claimDispatch(key, recent.attemptId)]);
	const dispatch = lease1 || lease2;
	await assert.rejects(dispatchRecommendation(key, recent.attemptId), /admission pending/);
	assert.equal(Number(!!lease1) + Number(!!lease2), 1);
	await store.finishDispatch(key, recent.attemptId, dispatch.lease, false);
	const recentJob = store.analysisJobDocument(getFirestore(), key, recent.attemptId);
	await recentJob.update({ recoverAfter: Date.now() - 1 });
	assert.ok((await store.dueRecommendationJobs(key)).includes(recent.attemptId));
	assert.equal(await store.hasDurableAdmission(key, recent.attemptId), false);
	const recovered = await store.claimDispatch(key, recent.attemptId);
	await store.finishDispatch(key, recent.attemptId, recovered.lease, true);
	assert.equal(await store.hasDurableAdmission(key, recent.attemptId), true);
	await dispatchRecommendation(key, recent.attemptId);
	const visited = [];
	function reply(evidence) {
		visited.push(evidence.attempt.attemptId);
		return { source: 'model', picks: ['two-stamps'], focus: 'Pairs', rationale: 'Count pairs directly.' };
	}
	const paused = Promise.withResolvers();
	const release = Promise.withResolvers();
	const earlierJob = processRecommendationJob(key, early.attemptId, async (evidence) => {
		paused.resolve();
		await release.promise;
		return reply(evidence);
	});
	await paused.promise;
	assert.equal(await processRecommendationJob(key, early.attemptId, reply), 'busy');
	assert.equal(await processRecommendationJob(key, recent.attemptId, async (evidence) => {
		assert.equal(evidence.attempt.questionId, recent.questionId);
		assert.equal(evidence.submittedCode.get(recent.attemptId).text, 'print(3)');
		assert.deepEqual(evidence.paperEvidence, [{ year, endedAt: now - 4000, score: null, maximum: 100, exposure: 'unknown', paused: false,
			questions: questions.map(({ number, codeMarks, parts }) => ({ number,
				parts: [{ part:'a', score: number === 1 ? 3 : number === 2 ? 0 : null, maximum: codeMarks },
					...parts.map(({ part, marks }) => ({ part, score: number === 1 ? 0 : null, maximum: marks }))],
				coding: { score: number === 1 ? 3 : number === 2 ? 0 : null, maximum: codeMarks },
				written: { score: number === 1 ? 0 : null, maximum: parts.reduce((sum, part) => sum + part.marks, 0) }
			}))
		}]);
		assert.doesNotMatch(JSON.stringify(evidence.paperEvidence), /PRIVATE_PAPER/);
		assert.deepEqual(evidence.activity, [{ questionId: 'look-and-say', activeSeconds: 159, runs: { 'syntax-error': 2, passed: 4 }, submissions: { passed: 1 } }]);
		assert.deepEqual(evidence.conversations.map(({ scope }) => scope).sort(), ['exercise/look-and-say', 'general', 'written/qa-part']);
		assert.match(JSON.stringify(evidence.conversations), /Got 3/);
		assert.match(JSON.stringify(evidence.conversations), /Check both endpoints/);
		assert.doesNotMatch(JSON.stringify(evidence), /PRIVATE_OTHER_ACCOUNT/);
		return reply(evidence);
	}), 'completed');
	release.resolve();
	assert.equal(await earlierJob, 'completed');
	await writeAttempt(account, offline);
	assert.equal(await processRecommendationJob(key, offline.attemptId, reply), 'completed');
	assert.equal(await processRecommendationJob(key, recent.attemptId, reply), 'finished');
	assert.deepEqual(visited.sort(), [early.attemptId, recent.attemptId, offline.attemptId].sort());
	assert.equal((await store.readRecommendationState(account)).recommendation.basedOnAttemptId, recent.attemptId);
	assert.equal((await store.readRecommendationState(other)).recommendation, null);
	const failed = attempt('longest-run', 3000, false);
	await writeAttempt(account, failed);
	let runs = 0;
	const outage = async () => { runs++; throw new Error('simulated provider outage'); };
	for (let i = 0; i < 2; i++) await assert.rejects(processRecommendationJob(key, failed.attemptId, outage), /temporarily unavailable/);
	assert.equal((await store.readRecommendationState(account)).recommendation.basedOnAttemptId, recent.attemptId);
	assert.equal(await processRecommendationJob(key, failed.attemptId, outage), 'completed');
	const saved = await store.readRecommendationState(account);
	assert.equal(runs, 3);
	assert.equal(saved.recommendation.source, 'fallback');
	assert.equal(saved.recommendation.basedOnAttemptId, failed.attemptId);
	assert.equal(saved.pending, false);
	assert.equal((await store.dueRecommendationJobs(key)).length, 0);
});
