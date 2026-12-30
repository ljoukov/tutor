import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('techniques cover every marked part with a self-check and runnable practice', async t => {
	const vite = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
	t.after(() => vite.close());
	const load = path => vite.ssrLoadModule('/src/lib/curriculum/' + path + '.ts');
	const { techniques, techniqueProgress } = await load('techniques/index');
	const { contests } = await load('techniques/codeforces');
	const { paperCoverage } = await load('coverage/index');
	const { skills } = await load('skills');
	const { questions, findQuestion, questionTrack } = await load('index');
	const { writtenBank } = await load('course.server');
	const { textProblemsForQuestion } = await load('text-problems');
	assert.ok(textProblemsForQuestion('shunting-rounds').some(row => row.id === 'paper-2023-q3c'));
	assert.ok(textProblemsForQuestion('tile-frontier').some(row => row.id === 'paper-2026-q1c'));
	const { codingDifficultyRating, writtenDifficultyRating } = await load('difficulty');
	const archive = new Set(paperCoverage.flatMap(({ year, track, parts }) =>
		parts.map(({ part }) => year + '-q' + track + part)));
	assert.equal(archive.size, 215);
	assert.equal(new Set(techniques.map(({ id }) => id)).size, techniques.length);
	assert.deepEqual(new Set(techniques.map(item => item.skill)), new Set(skills.map(skill => skill.id)));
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
	const progress = Object.fromEntries(questions.map(({ id }, n) => [id, { solved: n % 2 === 0 }]));
	for (const track of [1, 2, 3]) {
		const linked = new Set(techniques.filter(row => row.track === track).flatMap(row => row.exercises));
		for (const question of questions.filter(q => questionTrack(q) === track)) {
			assert.ok(linked.has(question.id), 'missing technique for ' + question.id);
		}
		const counts = techniqueProgress(progress, track);
		assert.equal(counts.total, linked.size);
		assert.equal(counts.solved, [...linked].filter(id => progress[id].solved).length);
		assert.equal(techniqueProgress({}, track).solved, 0);
	}
	const first = techniqueProgress({'next-ticket': {solved:true}}, 1);
	assert.equal(first.solved, 1);
	assert.ok(first.methods.some(method => method.stepsSolved && !method.solved));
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
						source.node?.closest?.('.views, .filters, .tools, .shell'))) window.guideShifts.push(entry.value);
				}).observe({ type:'layout-shift', buffered:true });
			});
			await visit('/curriculum?topic=integer-rules');
			await page.getByRole('link', { name:'Past-paper techniques' }).click();
			const guide = page.getByRole('region', { name:'Round One techniques' });
			await guide.getByText('Reset filters').click();
			await guide.getByLabel('Question', { exact:true }).selectOption('3');
			await guide.getByLabel('Paper year').selectOption('2023');
			const method = guide.getByRole('button', { name:/Count states after exactly k moves/ });
			await method.click();
			await guide.getByText('See the answer', { exact:true }).click();
			await guide.getByText(/A permanent visited set/).waitFor();
			const link = guide.getByRole('link', { name:'Shunting rounds' });
			assert.equal(await link.getAttribute('href'), '/practice/shunting-rounds');
			assert.ok(await guide.locator('[data-rating]').count() >= 2);
			assert.ok(await guide.locator('a[href^="/text/2023-q3c"]').isVisible());
			assert.ok(await guide.locator('a[href^="/text/paper-2023-q3c"]').isVisible());
			const gate = Promise.withResolvers();
			await page.route('**/api/progress', async route => {
				await gate.promise;
				return route.fulfill({ json:{ progress:{} } });
			});
			try {
				await page.reload({ waitUntil:'domcontentloaded' });
				await link.waitFor();
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => { window.guideShifts = []; });
			} finally { gate.resolve(); }
			await method.getByText(/^0 \/ \d+ solved$/).waitFor();
			assert.deepEqual(await page.evaluate(() => window.guideShifts), []);
			for (const colorScheme of ['light', 'dark']) {
				await page.emulateMedia({colorScheme});
				assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
				assert.ok(await method.isVisible());
			}
			await guide.getByText('Reset filters').click();
			await page.waitForURL(url => !url.searchParams.has('question'));
			await guide.getByRole('searchbox').fill('1177B');
			await guide.getByText('1 technique', {exact:true}).waitFor();
			await guide.getByRole('button').click();
			await guide.locator('a[href="https://codeforces.com/problemset/problem/1177/B"]').waitFor();
			assert.equal(await guide.getByRole('button').count(), 1);
		} finally { await context.close(); }
	}
});
