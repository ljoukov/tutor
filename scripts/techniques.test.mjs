import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('Round One maps every marked part and keeps stepping stones separate from direct checks', async t => {
	const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
	t.after(() => vite.close());
	const load = path => vite.ssrLoadModule('/src/lib/curriculum/' + path + '.ts');
	const { techniques } = await load('techniques/index');
	const { roundTopics, isRoundCheck } = await load('round-one/index');
	const { contests } = await load('techniques/codeforces');
	const { paperCoverage } = await load('coverage/index');
	const { questions, findQuestion } = await load('index');
	const { writtenBank } = await load('course.server');
	const { textProblemsForQuestion } = await load('text-problems');
	assert.ok(textProblemsForQuestion('shunting-rounds').some(row => row.id === 'paper-2023-q3c'));
	assert.ok(textProblemsForQuestion('tile-frontier').some(row => row.id === 'paper-2026-q1c'));
	const { codingDifficultyRating, writtenDifficultyRating } = await load('difficulty');
	const archive = new Set(paperCoverage.flatMap(({ year, track, parts }) =>
		parts.map(({ part }) => year + '-q' + track + part)));
	assert.equal(archive.size, 215);
	assert.equal(new Set(techniques.map(({ id }) => id)).size, techniques.length);
	const mapped = new Set();
	for (const entry of techniques) {
		const { id, track, papers, practice, exercises } = entry;
		assert.ok(id.startsWith('q' + track + '-'), id);
		for (const key of ['title', 'recognise', 'method', 'example', 'check', 'answer']) assert.ok(entry[key].trim(), id + ' ' + key);
		assert.ok(practice.length && new Set(exercises).size === exercises.length, id);
		for (const problem of exercises) {
			assert.ok(findQuestion(problem)?.tests.length && codingDifficultyRating(problem), id + ' → ' + problem);
		}
		assert.ok(papers.length, id);
		for (const [year, parts] of papers) {
			assert.match(parts, /^[a-f]+$/);
			for (const part of parts) {
				const target = year + '-q' + track + part;
				assert.ok(archive.has(target), id + ' → ' + target);
				if (part !== 'a') assert.ok(writtenBank.some(row => row.id === target) && writtenDifficultyRating(target) && writtenDifficultyRating('paper-' + target), target);
				mapped.add(target);
			}
		}
	}
	assert.deepEqual(archive, mapped);
	for (const { id, url, technique, rating } of contests) {
		assert.ok(techniques.some(row => row.id === technique), id);
		assert.equal(url, 'https://codeforces.com/problemset/problem/' + id.slice(0, -1) + '/' + id.slice(-1));
		assert.equal(rating.source, 'codeforces');
	}
	const parts = new Set();
	const links = new Set();
	const checked = new Set();
	const topics = new Set();
	const actions = new Set();
	assert.deepEqual([1, 2, 3].map(q => roundTopics.filter(t => t.track === q).length), [12, 13, 12]);
	for (const topic of roundTopics) {
		assert.ok(!topics.has(topic.id) && topic.id.startsWith(topic.track + '.'), topic.id);
		assert.ok(topic.title.trim() && topic.aim.trim(), topic.id);
		for (const prerequisite of topic.prerequisites) {
			assert.ok(topics.has(prerequisite), topic.id + ' has unknown or later prerequisite ' + prerequisite);
		}
		topics.add(topic.id);
		assert.ok(topic.techniques.length >= 5 && topic.techniques.length <= 10, topic.id);
		for (const { id, title, criterion, guide, practice, steps, checks, parts: references } of topic.techniques) {
			assert.ok(id.startsWith(topic.id) && !actions.has(id), id);
			actions.add(id);
			assert.ok(title.trim() && criterion.trim() && references.length, id);
			if (guide) assert.ok(techniques.some(row => row.id === guide && row.track === topic.track), id + ' → ' + guide);
			for (const key of references) {
				const [, year, letter] = /^\d-(\d{4})([a-f])$/.exec(key) ?? [];
				assert.equal(key[0], String(topic.track), key);
				const part = year + '-q' + topic.track + letter;
				assert.ok(archive.has(part), id + ' → ' + key);
				parts.add(part);
			}
			const exercises = [...practice, ...steps];
			assert.equal(new Set(exercises).size, exercises.length, id + ' must distinguish steps and direct problems');
			for (const key of exercises) {
				assert.ok(findQuestion(key)?.tests.length && codingDifficultyRating(key), id + ' → ' + key);
				links.add(key);
			}
			for (const key of checks) {
				assert.ok(practice.includes(key), id + ' cannot be checked by a stepping stone');
				checked.add(key);
			}
		}
	}
	assert.equal(actions.size, 242);
	assert.deepEqual(parts, archive);
	assert.deepEqual(links, new Set(questions.map(q => q.id)), 'all exercises are reachable');
	for (const { id } of questions) assert.equal(isRoundCheck(id), checked.has(id), id);
	const exact = roundTopics.find(t => t.id === '3.03').techniques.find(a => a.id === '3.03a');
	assert.ok(exact.checks.includes('shunting-rounds') && exact.parts.includes('3-2023c'));
	assert.ok(exact.steps.includes('tray-neighbours'));
});

test('Explore connects methods, examples, ratings and written practice at both widths', async t => {
	const app = await startAskFixture(t);
	for (const width of [390, 1280]) {
		const { page, visit, context } = await app.session('guide-' + width, { width, height:900 });
		try {
			page.setDefaultTimeout(20_000);
			await page.addInitScript(() => {
				window.guideShifts = [];
				new PerformanceObserver(list => {
					for (const entry of list.getEntries()) if (!entry.hadRecentInput && entry.sources.some(source =>
						source.node?.closest?.('.views, details[id^=technique-] > summary, .shell'))) window.guideShifts.push(entry.value);
				}).observe({ type:'layout-shift', buffered:true });
			});
			await visit('/curriculum');
			const find = page.getByRole('navigation', { name:'Explore views' }).getByRole('link', { name:'Find a technique' });
			await find.click();
			const search = page.getByRole('region', { name:'Round One techniques' });
			await search.getByText('242 techniques', { exact:true }).waitFor();
			const year = search.getByLabel('Paper year');
			assert.equal(await year.locator('option[value="2021"]').count(), 0, 'do not disclose reserved paper methods');
			await search.getByLabel('Question', { exact:true }).selectOption('3');
			await year.selectOption('2023');
			const match = search.locator('a[href="/curriculum?topic=3.03#technique-3.03a"]');
			await match.getByText('2023 Q3(c)', { exact:true }).waitFor();
			await match.click();
			const method = page.locator('[id="technique-3.03a"]');
			await method.getByText('See the answer', { exact:true }).click();
			await method.getByText(/A permanent visited set/).waitFor();
			const link = method.locator('a[href="/practice/shunting-rounds?topic=3.03"]');
			await link.waitFor();
			assert.equal(await method.locator('a[href*="mode=check"]').count(), 0, 'a technique guide is cued practice');
			assert.ok(await method.locator('[data-rating]').count() >= 2);
			const written = method.getByRole('link', { name: 'Written practice for 2023 Q3(c)' });
			await written.waitFor();
			assert.equal(await written.getAttribute('href'), '/text/2023-q3c?from=curriculum&topic=3.03');
			assert.ok(await method.getByText('2023 Q3(c)', { exact: true }).isVisible());
			assert.equal(await page.locator('main a[href^="/curriculum/papers"], main a[href^="/text/paper-"]').count(), 0,
				'guide references are citations, not routes to a paper');
			const gate = Promise.withResolvers();
			await page.route('**/api/progress', async route => {
				await gate.promise;
				return route.fulfill({ json:{ progress:{} } });
			});
			const ready = page.waitForResponse(response => new URL(response.url()).pathname === '/api/progress');
			try {
				await page.reload({ waitUntil:'domcontentloaded' });
				await link.waitFor();
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => { window.guideShifts = []; });
			} finally { gate.resolve(); }
			await ready;
			await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
			assert.deepEqual(await page.evaluate(() => window.guideShifts), []);
			for (const colorScheme of ['light', 'dark']) {
				await page.emulateMedia({colorScheme});
				assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
				assert.ok(await link.isVisible());
			}
			await written.click();
			await page.getByText('Practice variant of 2023 Q3(c)', { exact:true }).waitFor();
			await page.getByRole('link', { name:'Original written question' }).click();
			await page.waitForURL('**/text/paper-2023-q3c?**');
			await page.getByRole('link', { name:'Practice variant' }).waitFor();
			assert.equal(await page.locator('main a[href^="/curriculum/papers"]').count(), 0);
			assert.equal(await page.getByRole('navigation', { name:'2023 paper questions' }).count(), 0);
			await page.locator('a[href="/curriculum?topic=3.03"]').first().click();
			await find.click();
			await search.getByRole('searchbox').fill('1177B');
			await search.getByText('1 technique', {exact:true}).waitFor();
			await search.locator('a[href*="#technique-"]').click();
			await page.locator('a[href="https://codeforces.com/problemset/problem/1177/B"]').waitFor();
		} finally { await context.close(); }
	}
});

test('Explore shows the right written exercise and credits only the exact answer', {
	skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Start a loopback Firestore emulator.'
}, async t => {
	const app = await startAskFixture(t, {localFirestore:true});
	const {getFirestore, learnerDocument} = await app.loadModule('/src/lib/server/firestore.ts');
	const uid = crypto.randomUUID();
	const completed = learnerDocument(getFirestore(), uid).collection('textCompletions');
	await Promise.all(['paper-2020-q1b', '2025-q2b'].map(questionId => completed.doc(questionId).set({
		questionId, recordedAt:'2026-01-01T10:00:00.000Z', grade:{ verdict:'correct' }
	})));
	for (const [width, colorScheme] of [[390, 'dark'], [1280, 'light']]) {
		const { page, context, visit } = await app.session(uid, { width, height:920 });
		try {
			page.setDefaultTimeout(10_000);
			await page.emulateMedia({colorScheme});
			await visit('/curriculum?topic=2.02#technique-2.02c');
			const circle = page.locator('[id="technique-2.02c"]');
			await circle.getByRole('link', {name:'Written practice for 2025 Q2(b)'}).waitFor();
			await circle.getByText('Correct', {exact:true}).waitFor();
			const forced = page.locator('[id="technique-2.02d"]');
			assert.equal(await forced.locator('a[href^="/text/2025-q2b"]').count(), 0);
			assert.equal(await forced.locator('a[href^="/text/reason-opening-seat"]').count(), 1);
			assert.equal(await page.locator('main a[href*="2018-q"]').count(), 0);
			await visit('/curriculum?topic=1.02#technique-1.02b');
			const roman = page.locator('[id="technique-1.02b"]');
			await roman.locator('summary').getByText('Practised', {exact:true}).waitFor();
			await roman.getByRole('link', {name:'Written practice for 2020 Q1(b)'}).waitFor();
			assert.equal(await roman.getByText('Correct', {exact:true}).count(), 0);
		} finally { await context.close(); }
	}
});
