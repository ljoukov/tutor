import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { startAskFixture } from './ask-browser-fixture.mjs';

test('practice welcome, reminders, return, break, privacy and resumed session', async (t) => {
  const app = await startAskFixture(t);
  const screenshots = process.env.BIO_FOCUS_SCREENSHOTS;
  if (screenshots) await mkdir(screenshots, {recursive:true});
  for (const [device, viewport] of [['desktop', {width:1379,height:836}], ['phone',{width:390,height:844}]]) {
    await t.test(device, async () => {
      const {context, page, visit, reload} = await app.session('focus-' + device, viewport, 'Andrew');
      await context.route('**/api/activity',route => route.fulfill({json:{ok:true}}));
      await context.route('**/api/papers/sitting',route => route.fulfill({json:{active:null}}));
      await page.clock.install();
      await page.addInitScript(() => {
        window.returnReasons = [];
        window.testVisibility = (hidden) => {
          Object.defineProperty(document,'hidden',{configurable:true,get:() => hidden});
          Object.defineProperty(document,'visibilityState',{configurable:true,get:() => hidden ? 'hidden' : 'visible'});
          document.dispatchEvent(new Event('visibilitychange'));
        };
        window.addEventListener('bio:practice-activity', e => {
          if (e.detail.kind === 'returnReason') window.returnReasons.push(e.detail.outcome);
        });
      });
      const shot = (name) => screenshots && page.screenshot({path:join(screenshots,device + '-' + name + '.png')});
      await visit('/');
      await page.getByText(/Good (morning|afternoon|evening), Andrew\./).waitFor();
      await page.getByRole('complementary',{name:'Practice activity'}).waitFor();
      await shot('first-home');
      await page.getByRole('button',{name:'Dismiss activity notice'}).click();
      await reload();
      assert.equal(await page.getByText(/Good (morning|afternoon|evening), Andrew\./).count(),0);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.setSystemTime(new Date((await page.evaluate(()=>Date.now())) + 86_400_000));
      await page.evaluate(()=>window.testVisibility(false));
      await page.getByText(/Good (morning|afternoon|evening), Andrew\./).waitFor();
      await visit('/practice/next-ticket');
      await page.getByLabel('BIO navigation').click();
      await page.getByRole('button',{name:'Practice reminders'}).click();
      const preferences=page.getByRole('dialog',{name:'Practice reminders',exact:true});
      await preferences.waitFor();
      await shot('settings');
      await preferences.getByRole('button',{name:'Take a break'}).click();
      const checkin = page.getByRole('complementary',{name:'Practice check-in'});
      await checkin.getByText('On a break').waitFor();
      await page.clock.fastForward(30_000);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.fastForward(130_000);
      await page.evaluate(()=>window.testVisibility(false));
      await checkin.getByRole('button',{name:'Resume practice'}).click();
      await checkin.waitFor({state:'hidden'});
      if(device==='phone') await page.getByRole('group',{name:'Workspace view'}).getByRole('button',{name:'Code'}).click();
      const editor=page.getByRole('textbox',{name:'Python editor'});
      await editor.focus();
      await page.clock.fastForward(35_000);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.fastForward(124_000);
      await page.evaluate(()=>window.testVisibility(false));
      await checkin.getByText('What took you away?',{exact:true}).waitFor();
      assert.ok(await editor.evaluate(el=>el===document.activeElement),'return preserves editor focus');
      await shot('return');
      if (device === 'phone') await checkin.getByRole('combobox',{name:'Reason for time away'}).selectOption('thinking');
      else await checkin.getByRole('button',{name:'Thinking on paper'}).click();
      assert.deepEqual(await page.evaluate(()=>window.returnReasons),['thinking']);
      await page.clock.fastForward(21_000);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.fastForward(10*60_000);
      await page.evaluate(()=>window.testVisibility(false));
      assert.equal(await checkin.getByText('What took you away?',{exact:true}).count(),0);
      await checkin.getByRole('button',{name:'Resume practice'}).click();
      assert.deepEqual(await page.evaluate(()=>window.returnReasons),['thinking']);
      await visit('/progress#activity-privacy');
      const privacy = page.locator('#activity-privacy');
      await privacy.getByText('Activity privacy', { exact: true }).waitFor();
      assert.equal(await privacy.getAttribute('open'), '');
      assert.match(await privacy.innerText(),/chat text/);
      await context.close();
    });
  }
});
