import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('the timed paper follows full-screen changes and keeps the server lock during breaks', {
  skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 120_000
}, async (t) => {
  const app = await startAskFixture(t, { localFirestore: true, realFullscreen: true });
  const store = await app.loadModule('/src/lib/server/paper-sittings.ts');
  const year = 2024;
  for (const [width, colorScheme] of [[1280, 'light'], [390, 'dark'], [1280, 'dark'], [390, 'light']]) {
    await t.test(width + 'px, ' + colorScheme, async () => {
      const account = 'exam-interruption-' + randomUUID();
      const { context, page, visit, reload } = await app.session(account, {width, height: 844}, 'Exam');
      const button = (name) => page.getByRole('button', { name, exact:true });
      const answer = page.getByRole('textbox', { name: 'Q1(b)', exact: true });
      const observe = (action) => page.waitForResponse(res => res.url().endsWith('/api/papers/sitting') &&
        res.request().method() === 'POST' && res.request().postDataJSON().action === action);
      const release = Promise.withResolvers();
      try {
        await page.emulateMedia({ colorScheme });
        await page.addInitScript(() => {
          window.headerShifts = [];
          new PerformanceObserver(list => {
            for (const event of list.getEntries()) {
              for (const source of event.sources) {
                if (source.node?.closest?.('header') && source.previousRect.width) window.headerShifts.push(source.node.tagName);
              }
            }
          }).observe({type:'layout-shift', buffered:true});
        });
        await context.route('**/curriculum/papers/source/*', route => route.abort());
        await visit('/curriculum/papers/sit/' + year);
        await button('Enter full screen').waitFor();
        assert.equal(await button('Start paper').count(), 0);
        assert.equal(await store.activePaperSitting(account), null);
        await button('Enter full screen').click();
        await button('Start paper').click();
        await button('Q1(b)').click();
        await answer.fill('Before the break');
        const pause = observe('pause');
        await page.evaluate(() => document.exitFullscreen());
        await page.getByRole('heading', { name:'Paper paused' }).waitFor();
        assert.equal(await answer.isVisible(), false);
        assert.equal(await button('Hand in').count(), 0);
        assert.equal((await pause).status(), 200);
        const frozen = await store.readPaperSitting(account, year);
        assert.ok(frozen.pausedAt);
        assert.equal(frozen.answers.q1b, 'Before the break');
        const other = await context.request.get('/api/papers/sitting?year=2023', { headers:{'x-paper-account':account} });
        assert.equal(other.status(), 423);
        const resume = observe('resume');
        await resumeStudy(page, { fullscreen:false });
        await answer.waitFor();
        const resumed = (await (await resume).json()).sitting;
        assert.equal(resumed.pausedAt, null);
        assert.ok(resumed.deadline > frozen.deadline);
        assert.equal(await answer.inputValue(), 'Before the break');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const navigationPause = observe('pause');
        await page.getByRole('link',{name:'Back to papers'}).click();
        assert.equal((await navigationPause).status(), 200);
        const after = await store.activePaperSitting(account);
        assert.ok(after.pausedAt);
        await visit('/curriculum/papers/sit/' + year + '?attempt=' + after.id + '&part=b');
        await page.route('**/api/papers/sitting?*', async route => {
          await release.promise;
          await route.continue();
        });
        await reload();
        await button('Enter full screen').waitFor();
        assert.equal(await answer.count(), 0);
        assert.equal((await store.activePaperSitting(account)).pausedAt, after.pausedAt);
        await button('Enter full screen').click();
        await page.getByText('Opening paper…', {exact:true}).waitFor();
        const heading = page.getByRole('heading', {name:year + ' paper', exact:true});
        const back = page.getByRole('link',{name:'Back to papers'});
        await page.evaluate(async () => { await document.fonts.ready; window.headerShifts = []; });
        const before = await Promise.all([heading.boundingBox(), back.boundingBox()]);
        release.resolve();
        assert.equal(await answer.inputValue(), 'Before the break');
        assert.deepEqual(await Promise.all([heading.boundingBox(), back.boundingBox()]), before);
        assert.deepEqual(await page.evaluate(() => window.headerShifts), []);
        await button('Hand in').click();
        await button('Confirm hand-in').click();
        await page.getByRole('heading', {name:'Mark your paper'}).waitFor();
        assert.equal(await store.activePaperSitting(account), null);
        await page.evaluate(() => document.exitFullscreen());
        await page.getByRole('link',{name:'Official mark scheme'}).waitFor();
        assert.equal(await page.getByRole('combobox', {name:'What interrupted you?'}).count(), 0);
        await button('Start another sitting').click();
        await page.getByRole('timer').waitFor();
        assert.ok(await page.evaluate(() => document.fullscreenElement === document.documentElement));
        assert.notEqual((await store.activePaperSitting(account)).id, after.id);
      } finally { release.resolve(); await context.close(); }
    });
  }
});

test('iPad papers use the Home Screen app so starting to type cannot exit document fullscreen', {
  skip: !emulator && 'Requires a loopback Firestore emulator.', timeout: 120_000
}, async t => {
  const app = await startAskFixture(t, { localFirestore: true, realFullscreen: true });
  const store = await app.loadModule('/src/lib/server/paper-sittings.ts');
  for (const [width,height,scheme] of [[1366,1024,'light'],[820,1180,'dark']]) {
    await t.test('iPad ' + width, async () => {
      const account = 'ipad-sitting-' + randomUUID();
      const {context, page, visit} = await app.session(account, {width,height}, 'Tablet');
      const year = 2024;
      const path = '/curriculum/papers/sit/' + year;
      const start = page.getByRole('button',{name:'Start paper', exact:true});
      const interruptions = page.getByRole('combobox',{name:'What interrupted you?'});
      const actions = [];
      try {
        await page.emulateMedia({colorScheme:scheme});
        await context.route('**/curriculum/papers/source/*', route => route.abort());
        await page.addInitScript(({width,height}) => {
          Object.defineProperty(navigator,'platform',{value:'MacIntel'});
          Object.defineProperty(navigator,'maxTouchPoints',{value:5});
          Object.defineProperty(navigator,'standalone',{value:location.search.includes('installed')});
          Object.defineProperty(screen,'width',{value:width});
          Object.defineProperty(screen,'height',{value:height});
          Object.defineProperty(screen.orientation,'type',{value:width > height ? 'landscape-primary' : 'portrait-primary'});
          window.nativeRequests = 0;
          Element.prototype.requestFullscreen = async () => { window.nativeRequests++; };
        }, {width,height});
        page.on('request', r => {
          if (r.url().endsWith('/api/papers/sitting') && r.method()==='POST') actions.push(r.postDataJSON().action);
        });
        await visit(path);
        await page.getByRole('heading',{name:'Open BIO from your Home Screen'}).waitFor();
        assert.equal(await start.isVisible(), false);
        assert.equal(await page.getByRole('button',{name:/Enter full ?screen/}).count(), 0);
        assert.equal(await store.activePaperSitting(account), null);
        if (process.env.BIO_SCREEN_SHOTS) await page.screenshot({path:process.env.BIO_SCREEN_SHOTS + '/install-' + width + '.png'});
        await visit(path + '?installed');
        await start.click();
        const editor = page.getByRole('region', {name:'Question 1 Python program'}).getByRole('textbox',{name:'Python editor'});
        await editor.focus();
        await page.keyboard.insertText('print(');
        await page.setViewportSize({width,height:height-380});
        await page.evaluate(async () => {
          document.hasFocus = () => false;
          window.dispatchEvent(new Event('blur'));
          window.dispatchEvent(new Event('resize'));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          delete document.hasFocus;
          window.dispatchEvent(new Event('focus'));
        });
        await page.waitForTimeout(420);
        await page.keyboard.insertText('23)');
        assert.equal((await editor.innerText()).trim(),'print(23)');
        await page.setViewportSize({width,height});
        await page.getByRole('button',{name:'Q1(b)', exact:true}).click();
        const answer = page.getByRole('textbox',{name:'Q1(b)', exact:true});
        await answer.fill('written');
        await page.setViewportSize({width,height:height-400});
        await page.waitForTimeout(320);
        await page.keyboard.insertText(' answer');
        assert.equal(await answer.inputValue(),'written answer');
        assert.equal(await interruptions.count(),0);
        assert.equal(await page.evaluate(() => window.nativeRequests),0);
        assert.ok(!actions.includes('pause'));
        const paused = page.waitForResponse(r => r.url().endsWith('/api/papers/sitting') &&
          r.request().method()==='POST' && r.request().postDataJSON().action==='pause');
        await page.setViewportSize({width:Math.floor(width*.55),height:height-400});
        await interruptions.waitFor();
        assert.equal((await paused).status(),200);
        assert.equal(await answer.isVisible(),false);
        const record = await store.readPaperSitting(account, year);
        assert.ok(record.pausedAt);
        assert.equal(record.answers.q1,'print(23)');
        assert.equal(record.answers.q1b,'written answer');
        await page.setViewportSize({width,height});
        await resumeStudy(page);
        assert.equal(await answer.inputValue(),'written answer');
        assert.equal(await page.evaluate(() => window.nativeRequests),0);
      } finally { await context.close(); }
    });
  }
});
