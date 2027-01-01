import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { resumeStudy, startAskFixture } from './ask-browser-fixture.mjs';

test('practice welcome, reminders, return, break and resumed session', async (t) => {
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
      assert.equal(await page.getByRole('complementary',{name:'Practice activity'}).count(),0);
      await shot('first-home');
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
      const interruption = page.getByRole('combobox', { name: 'What interrupted you?', exact: true });
      assert.equal(await interruption.count(), 0, 'a planned break needs no second explanation');
      assert.equal(await page.getByRole('button', { name: 'Run', exact: true }).isVisible(), false);
      await checkin.getByRole('button', { name: 'Resume practice' }).click();
      assert.deepEqual(await page.evaluate(()=>window.returnReasons), []);
      await checkin.waitFor({state:'hidden'});
      if(device==='phone') await page.getByRole('group',{name:'Workspace view'}).getByRole('button',{name:'Code'}).click();
      const editor=page.getByRole('textbox',{name:'Python editor'});
      await editor.focus();
      await editor.fill('print(0)');
      await page.clock.fastForward(35_000);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.fastForward(124_000);
      await page.evaluate(()=>window.testVisibility(false));
      await interruption.waitFor();
      assert.equal(await checkin.count(), 0, 'a screen interruption should not also trigger a reminder');
      assert.equal(await editor.isVisible(), false, 'a return does not unlock the problem');
      await shot('return');
      await resumeStudy(page);
      await editor.and(page.locator(':focus')).waitFor();
      assert.equal(await editor.innerText(), 'print(0)', 'return preserves the draft');
      assert.deepEqual(await page.evaluate(()=>window.returnReasons),['thinking']);
      await page.clock.fastForward(21_000);
      await page.evaluate(()=>window.testVisibility(true));
      await page.clock.fastForward(10*60_000);
      await page.evaluate(()=>window.testVisibility(false));
      await resumeStudy(page, { reason: 'other' });
      assert.equal(await checkin.count(), 0);
      assert.deepEqual(await page.evaluate(()=>window.returnReasons),['thinking','other']);
      const returnAfterSubmission = async () => {
        await reload();
        if (device === 'phone') await page.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Code' }).click();
        await editor.focus();
        await page.clock.fastForward(21 * 60_000);
        await page.evaluate(() => window.testVisibility(true));
        await page.clock.fastForward(124_000);
        await page.evaluate(() => window.testVisibility(false));
        assert.equal(await checkin.count(), 0, 'a submitted exercise has no optional check-in');
        await resumeStudy(page);
        await editor.waitFor();
        assert.deepEqual(await page.evaluate(()=>window.returnReasons), ['thinking']);
      };
      await editor.fill('print(-1)');
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await page.getByText(/^0\/\d+ cases passed$/).waitFor({ timeout: 45_000 });
      await returnAfterSubmission();
      await editor.fill('print(int(input()) + 1)');
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      const receipt = page.getByRole('dialog').filter({ has: page.getByText('+1 XP', { exact: true }) });
      await receipt.getByRole('link', { name: 'First fix' }).waitFor({ timeout: 45_000 });
      const trophy = receipt.getByRole('link', { name: 'First solve', exact: true });
      assert.equal(await trophy.getAttribute('href'), '/progress?trophy=first-solve#trophies');
      assert.ok(await receipt.locator('.card').evaluate(node => node.scrollWidth <= node.clientWidth));
      if (screenshots) {
        await page.clock.runFor(540);
        await shot('trophy');
        await receipt.locator('.card').screenshot({path:join(screenshots, 'badge-' + device + '.png'), animations: 'disabled'});
      }
      await receipt.getByRole('button', { name: 'Dismiss award' }).click({ timeout: 45_000 });
      await returnAfterSubmission();
      await context.close();
    });
  }
});

test('reminder settings close on success and explain dismissed or blocked permission', { timeout: 60_000 }, async (t) => {
  const app = await startAskFixture(t);
  const { context, page, visit, reload } = await app.session('reminder-settings', { width: 390, height: 844 }, 'Andrew');
  const disabling = Promise.withResolvers();
  const releaseDisable = Promise.withResolvers();
  try {
    await context.route('**/api/reminders', async (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: { publicKey: null } });
      if (route.request().postDataJSON().action === 'disable') {
        disabling.resolve();
        await releaseDisable.promise;
      }
      return route.fulfill({ json: { supported: false } });
    });
    await page.addInitScript(() => {
      Object.defineProperty(Notification, 'permission', {
        get: () => sessionStorage.getItem('test-reminder-permission') ?? 'default'
      });
      Object.defineProperty(Notification, 'requestPermission', {
        value: () => new Promise((resolve) => {
          window.chooseReminderPermission = (choice) => {
            sessionStorage.setItem('test-reminder-permission', choice);
            resolve(choice);
          };
        })
      });
      Object.defineProperty(navigator.serviceWorker, 'register', { value: async () => ({ active: {} }) });
    });

    const account = page.getByLabel('Account for Andrew', { exact: true });
    const settings = page.getByRole('dialog', { name: 'Practice reminders', exact: true });
    const enable = settings.getByRole('button', { name: 'Enable reminders', exact: true });
    const preference = () => page.evaluate(() => localStorage.getItem('bio:focus:reminder-settings:reminders'));
    async function openSettings() {
      await account.click();
      assert.equal(await page.getByRole('link', { name: 'Activity privacy', exact: true }).count(), 0);
      await page.getByRole('button', { name: 'Practice reminders', exact: true }).click();
      await settings.waitFor();
    }
    async function choose(choice) {
      await enable.click();
      await settings.getByRole('button', { name: 'Enabling…', exact: true }).waitFor();
      await page.evaluate((value) => window.chooseReminderPermission(value), choice);
    }

    await visit('/progress');
    assert.equal(await page.getByText('Activity privacy', { exact: true }).count(), 0);
    await openSettings();
    await choose('default');
    await settings.getByRole('status').getByText('Reminders are still off.', { exact: true }).waitFor();
    assert.equal(await preference(), null);

    await choose('granted');
    await settings.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Account for Andrew');
    assert.equal(await preference(), '1');
    await reload();
    await openSettings();
    await settings.getByRole('button', { name: 'Disable reminders', exact: true }).click();
    await disabling.promise;
    await settings.waitFor({ state: 'hidden' });
    assert.equal(await preference(), null);
    await openSettings();
    await enable.waitFor();
    assert.equal(await enable.isDisabled(), true);
    releaseDisable.resolve();

    await page.evaluate(() => sessionStorage.setItem('test-reminder-permission', 'default'));
    await choose('denied');
    await settings.getByText(/Notifications are blocked/).waitFor();
    assert.equal(await enable.count(), 0);
    assert.equal(await preference(), null);
    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden' });
    await openSettings();
    await settings.getByText(/Notifications are blocked/).waitFor();
  } finally {
    releaseDisable.resolve();
    await context.close();
  }
});
