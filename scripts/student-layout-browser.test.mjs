import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('student entry, practice navigation and text workspace across viewport sizes and appearances', async (t) => {
  const app = await startAskFixture(t);
  const directory = process.env.BIO_LAYOUT_SCREENSHOTS;
  if (directory) await mkdir(directory,{recursive:true});
  const devices = { desktop:{width:1440,height:900}, iphone:{width:390,height:844}, android:{width:360,height:800} };
  for (const [device,viewport] of Object.entries(devices)) {
    for (const colorScheme of ['light','dark']) {
      await t.test(device + ' ' + colorScheme, async () => {
        const {page,context,visit,switchAccount} = await app.session('layout-' + device + colorScheme,viewport,'Andrew');
        try {
          await page.emulateMedia({colorScheme});
          const layout = async (name) => {
            await page.evaluate(() => document.fonts.ready);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' fits the viewport');
            if (directory) await page.screenshot({path:join(directory,[device,colorScheme,name].join('-') + '.png')});
          };
          await context.clearCookies();
          const target = '/text/paper-2022-q1b?from=papers#text-prompt';
          await page.goto(app.origin + target);
          await page.getByRole('heading',{name:'Welcome to BIO.'}).waitFor();
          const google = page.getByRole('link',{name:'Continue with Google'});
          await page.waitForFunction((returnTo) => {
            const link = document.querySelector('a[href^="/auth/start"]');
            return link && new URL(link.href).searchParams.get('returnTo') === returnTo;
          },target);
          assert.equal(await page.getByRole('link').count(),1);
          assert.equal(await page.getByRole('button').count(),0);
          assert.ok((await google.boundingBox()).height >= 44);
          await layout('welcome');
          await page.goto(app.origin + '/signed-out');
          const next = page.getByRole('link',{name:'Continue',exact:true});
          await next.waitFor();
          assert.equal(await page.getByRole('link').count(),1);
          assert.equal(await next.getAttribute('href'),'/welcome');
          await layout('signed-out');
          await next.click();
          await page.waitForURL('**/welcome');
          await google.waitFor();

          await switchAccount('layout-' + device + colorScheme,'Andrew');
          await visit('/');
          await page.getByText(/Good (morning|afternoon|evening), Andrew\./).waitFor();
          assert.equal(await page.getByRole('link',{name:/with Google/i}).count(),0);
          const destinations = page.getByRole('navigation', {name:'Practice destinations'});
          assert.deepEqual(await destinations.getByRole('link').evaluateAll((links) => links.map((link) => link.pathname + link.search)),
            [...(viewport.width <= 1000 ? ['/progress'] : []), '/curriculum', '/curriculum?view=bank', '/curriculum/papers']);
          const firstCheck = page.getByRole('link', { name: 'Start practice', exact: true });
          assert.equal(new URL(await firstCheck.getAttribute('href'), app.origin).searchParams.get('mode'), 'check');
          assert.equal(await page.getByRole('figure').count(), 0);
          assert.equal(await page.getByText('Checkpoints', {exact:true}).count(), 0);
          await layout('home');
          await destinations.getByRole('link',{name:'Browse topics',exact:true}).click();
          await page.getByRole('heading',{name:/^Q1\b/}).waitFor();
          await layout('topics');
          await page.getByRole('link',{name:'Problem bank',exact:true}).click();
          await page.getByRole('region',{name:'Problem bank'}).getByRole('searchbox').waitFor();
          await layout('bank');
          const menu = page.getByLabel('BIO navigation', { exact:true });
          if (await menu.isVisible()) await menu.click();
          await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Progress'}).click();
          await page.getByRole('region',{name:'By question'}).getByText('Scanning, counting and sets', { exact:true }).waitFor();
          await layout('progress');

          await visit('/text/paper-2022-q1b');
          await page.getByRole('heading',{level:1}).waitFor();
          await layout('text');
          if (viewport.width < 600 && colorScheme === 'light') {
            const gestures = await page.evaluate(() => {
              const question = document.querySelector('main');
              return ['gesturestart', 'gesturechange', 'touchstart'].map((type) =>
                question.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })));
            });
            assert.deepEqual(gestures, [false, false, true], 'only the multi-touch gestures are cancelled');
            const cdp = await context.newCDPSession(page);
            try {
              const originalScale = await page.evaluate(() => visualViewport.scale);
              await cdp.send('Input.synthesizePinchGesture', {
                x: viewport.width / 2, y: viewport.height / 2, scaleFactor: 1.75, gestureSourceType: 'touch'
              });
              assert.equal(await page.evaluate(() => visualViewport.scale), originalScale);
            } finally { await cdp.detach(); }
          }
          const timer = page.getByLabel('Time on this problem',{exact:true});
          await timer.click();
          const detail = page.getByText('Interruptions',{exact:true});
          const bounds = await detail.locator('../..').boundingBox();
          assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width + 1, 'clock details stay on screen');
          await layout('clock');
          await page.keyboard.press('Escape');
          await detail.waitFor({state:'hidden'});
          if (viewport.width < 600) {
            await page.getByRole('button',{name:'Answer',exact:true}).click();
          }
          const answer = page.getByRole('textbox',{name:'Your answer'});
          await answer.fill('My working');
          assert.equal(await answer.inputValue(),'My working');
        } finally { await context.close(); }
      });
    }
  }
});
