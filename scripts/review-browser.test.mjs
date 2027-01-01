import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

const code = [
	'text = ""', 'k = 0', 'stack = []', 'for ch in input():',
	'    if ch.isdigit():', '        k = k * 10 + int(ch)', '    elif ch == "[":',
	'        stack.append((text, k))', '        text, k = "", 0', '    elif ch == "]":',
	'        prefix, n = stack.pop()', '        combined = prefix', '        while n:',
	'            combined += text', '            n -= 1', '        text = combined',
	'    else:', '        text += ch', 'print(text)'
].join('\n');

test('learner reviews test the full revision before displaying edits or attaching them to Ask', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 130_000
}, async t => {
	const app = await startAskFixture(t, { localFirestore:true, realFullscreen:true });
	const { getFirestore, learnerDocument } = await app.loadModule('/src/lib/server/firestore.ts');
	const { findQuestion } = await app.loadModule('/src/lib/curriculum/index.ts');
	const { submissionCases } = await app.loadModule('/src/lib/python/submission-cases.ts');
	const questionId = 'lc-394-decode-string';
	const count = submissionCases(findQuestion(questionId)).length;
	const uid = randomUUID();
	const attemptId = randomUUID();
	const learner = learnerDocument(getFirestore(), uid);
	await learner.collection('attempts').doc(attemptId).set({
		attemptId, questionId, recordedAt:new Date().toISOString(), passed:true, passedCases:count, totalCases:count
	});
	await learner.collection('submissionCode').doc(attemptId).set({text:code});
	const url = '/practice/' + questionId + '/review?attempt=' + attemptId;
	const after = '        text = prefix + text * n';
	for (const width of [390, 1280]) {
		const { page, context, visit } = await app.session(uid, { width, height:900 });
		const valid = width === 1280;
		try {
			await page.emulateMedia({colorScheme:valid ? 'light' : 'dark'});
			page.setDefaultTimeout(40_000);
			const bad = '        text = "broken revision"';
			const detail = {
				strength:'Both the previous text and the count survive nested groups.', check:'What does 3[a] print?',
				changes:[{ aspect:'logic', explanation:'Save the previous text and repetition count together.',
					from:8, to:9, after:null }, { aspect:'readability', explanation:'Multiplying a string repeats it the requested number of times.',
					from:12, to:16, after:valid ? after : bad }]
			};
			const review = {naming:'clear', readability:'refine', efficiency:'clear', logic:'clear', note:'Consider using string repetition.'};
			const gate = Promise.withResolvers();
			await page.route('**/api/quality/review?*', route => route.fulfill({json:{status:'ready', gems:2, review, detail}}));
			await page.route('**/runtime/python-worker/*/runner.js', async route => { await gate.promise; await route.continue(); });
			await visit(url);
			const comparison = page.getByRole('region', {name:'Code review', exact:true});
			const chat = page.getByRole('dialog', { name:'Ask' });
			const suggestion = name => chat.getByRole('button', { name, exact:true });
			try {
				await comparison.getByText(/Testing the suggested revision/).waitFor();
				await comparison.getByText('Starting Python', { exact: true }).waitFor();
				assert.equal(await comparison.getByRole('progressbar').getAttribute('max'), String(count));
				await comparison.getByText(/^\d+s$/).waitFor();
				await comparison.getByText(detail.strength, { exact: true }).waitFor();
				assert.equal(await comparison.getByText('Suggested change', {exact:true}).count(), 0);
				assert.equal(await comparison.getByRole('region', {name:'Suggested revision'}).count(), 0);
				await comparison.getByRole('button', {name:'Ask about this review'}).click();
				await suggestion('Explain this review').waitFor();
				assert.equal(await suggestion('Quick review').count(), 0);
				assert.equal(await suggestion('Explain this change').count(), 0);
				await suggestion('Close Ask').click();
			} finally { gate.resolve(); }
			if (valid) {
				await comparison.getByText('Suggested revision passed all ' + count + ' tests.', {exact:false}).waitFor();
				assert.equal(await comparison.getByRole('region', {name:'Suggested change'}).textContent(), after);
				await comparison.getByRole('button', {name:'Ask about these lines'}).click();
				await suggestion('Explain these lines').waitFor();
				await suggestion('Close Ask').click();
				await comparison.getByRole('button', {name:'Ask about this change'}).click();
			} else {
				await comparison.getByText(/didn’t pass every test/).waitFor();
				await comparison.getByRole('button', { name: 'Try another revision' }).waitFor();
				assert.ok(!(await comparison.textContent()).includes('broken revision'));
				assert.equal(await comparison.getByRole('region', {name:'Suggested revision'}).count(), 0);
				await comparison.getByRole('button', {name:'Ask about this review'}).click();
			}
			await chat.getByText(valid ? 'Code review · Lines 12–16' : 'Code review · Accepted solution', {exact:true}).waitFor();
			await suggestion(valid ? 'Explain this change' : 'Explain this review').waitFor();
			if (valid) {
				const change = await comparison.getByRole('region', {name:'Suggested change'}).boundingBox();
				assert.ok(change.x + change.width <= (await chat.boundingBox()).x);
			}
			const composer = chat.getByRole('textbox', { name:'Ask a question' });
			const text = valid ? 'Why is the while loop not needed?' : 'How does my stack work?';
			app.scriptAnswer(text, { reply: 'Read the change alongside your original code.', qualityReview: true });
			await composer.fill(text);
			const sent = page.waitForRequest(req => req.method() === 'POST' && new URL(req.url()).pathname === '/api/tutor');
			await composer.press('Enter');
			const turn = (await sent).postDataJSON();
			await chat.getByText('Read the change alongside your original code.', { exact: false }).waitFor();
			assert.equal(await chat.getByRole('link', { name: 'View full code review' }).count(), 0);
			assert.equal(turn.questionId, questionId);
			assert.equal(turn.scope, 'exercise/' + questionId);
			assert.equal(turn.action, 'ask');
			assert.equal(turn.text, text);
			assert.equal(turn.code, code);
			assert.ok(turn.reviewContext.includes(review.note));
			assert.ok(!turn.reviewContext.includes('broken revision'));
			if (valid) {
				assert.ok(turn.reviewContext.includes(after) && turn.reviewContext.includes('while n:'));
				assert.ok(turn.reviewContext.includes('"selected":true'));
			}
			assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			assert.equal((await learner.collection('submissionCode').doc(attemptId).get()).get('text'), code);
		} finally { await context.close(); }
	}
});
