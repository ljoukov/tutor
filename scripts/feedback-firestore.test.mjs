import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { generateKeyPair, SignJWT } from 'jose';
import { createServer } from 'vite';

test('the summary worker accepts only the configured production supervisor identity', async (t) => {
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const { isFeedbackSupervisor } = await vite.ssrLoadModule('/src/lib/server/feedback-authorization.ts');
	const { publicKey, privateKey } = await generateKeyPair('RS256');
	const identity = 'acme/supervisor/prj_good';
	async function token({ project = 'prj_good', sub = 'owner:acme:project:supervisor:environment:production', environment = 'production',
		issuer = 'https://oidc.vercel.com/acme', audience = 'https://vercel.com/acme', expiration = '2m' } = {}) {
		return new SignJWT({ project_id: project, environment })
			.setProtectedHeader({ alg: 'RS256' }).setIssuer(issuer).setAudience(audience)
			.setSubject(sub).setIssuedAt().setExpirationTime(expiration).sign(privateKey);
	}
	const check = async (options) => isFeedbackSupervisor(await token(options), identity, () => publicKey);
	assert.equal(await check(), true);
	assert.equal(await check({ issuer: 'https://oidc.vercel.com' }), true);
	for (const options of [
		{ project: 'prj_bad' }, { sub: 'owner:acme:project:tutor:environment:production' },
		{ environment: 'preview' }, { audience: 'https://vercel.com/other' },
		{ issuer: 'https://oidc.vercel.com/malicious' }, { expiration: '-3s' }
	]) assert.equal(await check(options), false);
	assert.equal(await isFeedbackSupervisor('', identity, () => publicKey), false);
});

test('Ask feedback survives retries and themes count distinct students across batches', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requires a loopback Firestore emulator.',
	timeout: 35_000
}, async (t) => {
	assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-feedback', FIRESTORE_DATABASE_ID: 'feedback-' + randomUUID().slice(0, 12) });
	const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
	t.after(() => vite.close());
	const ask = await vite.ssrLoadModule('/src/lib/server/ask-store.ts');
	const store = await vite.ssrLoadModule('/src/lib/server/feedback-store.ts');
	const { readFeedbackDashboard, readStudentFeedback } = await vite.ssrLoadModule('/src/lib/server/supervisor-feedback.ts');
	const { getFirestore, learnerDocument } = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
	const db = getFirestore();
	t.after(() => db.terminate());
	const first = randomUUID(), second = randomUUID();
	const scope = 'exercise/longest-run';
	const turnId = randomUUID();
	async function queue(account, turn, text) {
		const { threadId } = await ask.readThreadView(account, scope);
		const request = { action:'ask', questionId:'longest-run', text };
		const { lease } = await ask.beginAskTurn(account, scope, threadId, turn, request);
		await ask.completeAskTurn(account, scope, threadId, turn, lease, 'Thanks for telling us.');
		assert.equal((await ask.beginAskTurn(account, scope, threadId, turn, request)).kind, 'answered');
		return threadId;
	}
	const thread = await queue(first, turnId, 'The Submit button disappears when I switch tabs. My email is private@example.com.');
	await queue(first, randomUUID(), 'What should I trace first?');
	await queue(second, turnId, 'The Submit button disappears on the code tab.');
	const generate = async (request) => {
		assert.match(request.instructions, /unverified/);
		assert.doesNotMatch(request.input, /private@example\.com|student account id/);
		const input = JSON.parse(request.input);
		return { value: { feedback: input.filter(({ text }) => /Submit button/.test(text))
			.map(({ key }) => ({ message: key, kind: 'bug', summary: 'Student reported a disappearing Submit button.' })) } };
	};

	await assert.rejects(store.extractStudentFeedback(first, async () => { throw new Error('transient failure'); }));
	assert.equal((await readStudentFeedback(first)).length, 0);
	assert.equal(await store.extractStudentFeedback(first, generate), 'complete');
	assert.equal(await store.extractStudentFeedback(first, generate), 'empty');
	assert.equal(await store.extractStudentFeedback(second, generate), 'complete');
	const [item] = await readStudentFeedback(first);
	assert.equal(item.turnId, turnId);
	assert.equal(item.threadId, thread);
	assert.equal(item.themeId, null);
	assert.equal((await readStudentFeedback(second)).length, 1);
	assert.notEqual(item.id, (await readStudentFeedback(second))[0].id);
	assert.equal(await store.backfillFeedbackMessage(learnerDocument(db, first), { scope, threadId:thread, turnId, at:item.at }, 'Same turn.'), false);

	const initial = await readFeedbackDashboard(0, null);
	assert.equal(initial.pending, 2);
	assert.equal(initial.reports.length, 2);
	await assert.rejects(store.summarizeStudentFeedback(async () => ({ value: { themes: [] } })), /Incomplete/);
	assert.equal((await readFeedbackDashboard(0, null)).pending, 2);
	const aggregate = async (request) => {
		const { newReports, existingThemes } = JSON.parse(request.input);
		assert.doesNotMatch(request.input, new RegExp(first + '|' + second));
		return { value: { themes: [{ existingTheme: existingThemes[0]?.key ?? null,
			items: newReports.map(({ key }) => key), title: 'Submit hides on tab switch',
			finding: 'Students reported losing the control when switching tabs.', nextStep: 'Try reproducing on the code tab.' }] } };
	};
	assert.equal(await store.summarizeStudentFeedback(aggregate), 'complete');
	const summarized = await readFeedbackDashboard(0, null);
	assert.equal(summarized.pending, 0);
	assert.equal(summarized.themes[0].reports, 2);
	assert.equal(summarized.themes[0].students, 2);
	await queue(first, randomUUID(), 'The Submit button disappears again.');
	await store.extractStudentFeedback(first, generate);
	await store.summarizeStudentFeedback(aggregate);
	const detail = await readFeedbackDashboard(0, summarized.themes[0].id);
	assert.equal(detail.themes.length, 1);
	assert.equal(detail.themes[0].reports, 3);
	assert.equal(detail.themes[0].students, 2);
	assert.equal(detail.reports.length, 3);
});
