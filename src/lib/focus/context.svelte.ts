import { createContext } from 'svelte';
import { localDay } from '#lib/progress/activity.js';
import { noteStudyEvent, setPracticeBreak } from '#lib/activity/events.js';
import { sessionGapMs as manualBreakMaxMs } from '#lib/activity/attention.ts';
import { PracticeAbsence, practiceSessionGapMs, readPreference, reminderDelay, reminderCooldown, writePreference } from './absence';
import { closeReminder, connectReminders, disconnectReminders, prepareReminders, rememberDeparture, reminderRequest, reminderPermission, reminderSupport, requestReminders, showReminder } from './notifications';

export type ReturnReason = 'reference' | 'thinking' | 'break' | 'other';

class Focus {
  settings = $state(false);
  active = $state(false);
  paused = $state(false);
  prompt = $state<'return' | 'resume' | null>(null);
  reasons = $state(false);
  enabled = $state(false);
  support = $state<ReturnType<typeof reminderSupport>>('unavailable');
  permission = $state<NotificationPermission>('default');
  requesting = $state<'prepare' | 'enable' | 'disable' | null>(null);
  settingError = $state('');
  settingFeedback = $state('');
  private owner = '';
  private account: string | null = null;
  private pushReady = false;
  private awayId?: string;
  private scheduled = false;
  private tab = '';
  private session = new PracticeAbsence(0);
  private expectedUntil = 0;
  private alarm?: number;
  private expiry?: number;
  private returnFocus?: HTMLElement;

  private key(part: string) { return this.owner + ':' + part; }

  showSettings() {
    this.settingError = '';
    this.settingFeedback = '';
    this.support = reminderSupport();
    this.permission = reminderPermission();
    const wasEnabled = this.enabled;
    this.enabled = this.permission === 'granted' && (wasEnabled || readPreference(this.key('reminders')) === '1');
    if (wasEnabled && !this.enabled) {
      this.cancelAlarm();
      this.pushReady = false;
    } else if (!wasEnabled && this.enabled) {
      void this.connect();
    }
    this.settings = true;
    if (this.support === 'available' && !this.enabled && this.permission !== 'denied' && !this.requesting) {
      const tab = this.tab;
      this.requesting = 'prepare';
      void prepareReminders().finally(() => { if (tab === this.tab) this.requesting = null; });
    }
  }

  async toggleReminder() {
    if (this.requesting) return;
    const tab = this.tab;
    this.settingError = '';
    if (this.enabled) {
      const preference = this.key('reminders');
      const stillDisabled = () => tab === this.tab && !this.enabled && readPreference(preference) !== '1';
      this.requesting = 'disable';
      this.enabled = false;
      this.pushReady = false;
      writePreference(preference, null);
      this.cancelAlarm();
      this.settings = false;
      this.settingFeedback = 'Practice reminders disabled.';
      void closeReminder().catch(() => {});
      try {
        if (this.account) await disconnectReminders(this.account, stillDisabled);
      } finally { if (tab === this.tab) this.requesting = null; }
      return;
    }
    if (this.support !== 'available' || this.permission === 'denied') return;
    this.requesting = 'enable';
    try {
      const permission = await requestReminders();
      if (tab !== this.tab) return;
      this.permission = permission;
      if (permission !== 'granted') {
        if (permission === 'default') this.settingError = 'Reminders are still off.';
        return;
      }
      this.enabled = true;
      writePreference(this.key('reminders'), '1');
      this.settings = false;
      this.settingFeedback = 'Practice reminders enabled.';
      await this.connect();
    } catch {
      if (tab === this.tab) {
        this.permission = reminderPermission();
        if (this.permission !== 'denied') this.settingError = 'Could not enable reminders. Try again.';
      }
    } finally { if (tab === this.tab) this.requesting = null; }
  }

  takeBreak(paused: boolean) {
    this.paused = paused;
    writePreference(this.key('break'), paused ? String(Date.now()) : null);
    setPracticeBreak(paused);
    this.dismiss();
    if (paused && this.enabled) {
      rememberDeparture(null);
      if (!this.awayId && this.account && this.pushReady) void reminderRequest(this.account, 'return');
    }
    this.cancelAlarm();
    if (this.enabled) void closeReminder().catch(() => {});
    this.session = new PracticeAbsence(Date.now());
  }

  dismiss(reason?: ReturnReason) {
    if (reason) noteStudyEvent('returnReason', { outcome: reason });
    const previous = this.returnFocus;
    this.returnFocus = undefined;
    if (previous?.isConnected && document.activeElement?.closest('[aria-label="Practice check-in"]')) {
      requestAnimationFrame(() => { if (previous.isConnected) previous.focus({preventScroll:true}); });
    }
    this.prompt = null;
    this.reasons = false;
  }

  private async connect() {
    const account = this.account;
    if (!account || !this.enabled) return;
    const valid = () => account === this.account && this.enabled;
    const supported = await connectReminders(account, valid);
    if (valid()) {
      this.pushReady = supported;
      if (supported && !document.hidden && document.hasFocus()) void reminderRequest(account, 'return');
    }
  }

  private cancelAlarm() {
    if (this.awayId) rememberDeparture(null);
    if (this.awayId && this.account && this.pushReady) void reminderRequest(this.account, 'return');
    this.awayId = undefined;
    this.scheduled = false;
    window.clearTimeout(this.alarm); this.alarm = undefined;
    window.clearTimeout(this.expiry); this.expiry = undefined;
  }

  bind(account: string | null) {
    this.account = account;
    this.pushReady = false;
    this.owner = encodeURIComponent(account ?? 'guest');
    this.tab = crypto.randomUUID();
    const refreshPrefs = () => {
      this.enabled = readPreference(this.key('reminders')) === '1' && reminderPermission() === 'granted';
      const start = Number(readPreference(this.key('break')));
      this.paused = start > 0 && Date.now() - start < manualBreakMaxMs;
    };
    refreshPrefs();
    if (this.enabled) void this.connect();
    const awake = () => {
      if (this.enabled && document.visibilityState === 'visible' && document.hasFocus()) writePreference(this.key('visible'), JSON.stringify([this.tab, Date.now()]));
    };
    const clearPresence = () => {
      try { if (JSON.parse(readPreference(this.key('visible')) ?? 'null')?.[0] === this.tab) writePreference(this.key('visible'), null); } catch {}
    };
    let away = false;
    const leave = () => {
      if (away) return;
      away = true;
      clearPresence();
      if (!this.active || this.paused || this.settings) return;
      const eligible = this.session.leave(Date.now(), Date.now() < this.expectedUntil);
      this.cancelAlarm();
      if (eligible && this.enabled) {
        const visible = JSON.parse(readPreference(this.key('visible')) ?? 'null') as [string, number] | null;
        if (visible && visible[0] !== this.tab && Date.now() - visible[1] < 90_000) return;
        const id = crypto.randomUUID();
        this.awayId = id;
        rememberDeparture(id);
        if (this.pushReady && account) {
          void reminderRequest(account, 'away', { id, offset: -new Date().getTimezoneOffset(), path: location.pathname }).then(supported => {
            if (this.awayId === id) this.scheduled = supported;
          });
        }
        this.alarm = window.setTimeout(() => { void this.remind(); }, reminderDelay);
        this.expiry = window.setTimeout(() => { void closeReminder().catch(() => {}); }, practiceSessionGapMs);
      }
    };
    const back = () => {
      if (document.hidden || !document.hasFocus()) return;
      awake();
      if (!away) return;
      if (!this.awayId && this.pushReady && account) void reminderRequest(account, 'return');
      away = false;
      this.cancelAlarm();
      if (this.enabled) void closeReminder().catch(() => {});
      refreshPrefs();
      if (this.active && !this.paused) {
        const next = this.session.returnToPractice(Date.now());
        const lastPrompt = Number(readPreference(this.key('check-in')));
        if (next && (next === 'resume' || !lastPrompt || Date.now() - lastPrompt >= 20 * 60_000)) {
          writePreference(this.key('check-in'), String(Date.now()));
          const current = document.activeElement;
          this.returnFocus = current instanceof HTMLElement && current !== document.body ? current : undefined;
          this.prompt = next; this.reasons = false;
        }
      }
    };
    const visibility = () => { if (document.hidden) leave(); else back(); };
    const resource = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (link instanceof HTMLAnchorElement && (link.target === '_blank' || /\.pdf$/i.test(link.pathname))) this.expectedUntil = Date.now() + 4000;
    };
    const editing = (event: Event) => {
      if (this.active && !this.paused && event.target instanceof Element && event.target.closest('main')) this.session.engaged();
    };
    const storage = () => {
      const hadReminders = this.enabled;
      refreshPrefs();
      if (!this.enabled || this.paused) this.cancelAlarm();
      if (!this.enabled) this.pushReady = false;
      if (!hadReminders && this.enabled) void this.connect();
    };
    awake();
    const heartbeat = window.setInterval(awake, 30_000);
    window.addEventListener('blur', leave);
    window.addEventListener('focus', back);
    window.addEventListener('pagehide', clearPresence);
    window.addEventListener('storage', storage);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('click', resource, true);
    document.addEventListener('input', editing, true);
    return () => {
      this.cancelAlarm(); clearPresence(); clearInterval(heartbeat);
      window.removeEventListener('blur', leave); window.removeEventListener('focus', back);
      window.removeEventListener('pagehide', clearPresence);
      window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('click', resource, true);
      document.removeEventListener('input', editing, true);
      this.tab = '';
      this.settings = false;
      this.requesting = null;
      this.settingFeedback = '';
      this.account = null;
      this.pushReady = false;
    };
  }

  enter(active: boolean) {
    this.active = active;
    this.cancelAlarm();
    this.expectedUntil = 0;
    this.session = new PracticeAbsence(Date.now());
    this.dismiss();
    if (!active) this.settings = false;
  }

  private async remind() {
    const now = Date.now();
    const id = this.awayId;
    if (!id || this.scheduled || !this.enabled || this.paused || (!document.hidden && document.hasFocus()) || !this.active || !this.session.canRemind(now)) return;
    const send = async () => {
      const visible = JSON.parse(readPreference(this.key('visible')) ?? 'null') as [string,number] | null;
      if (visible && visible[0] !== this.tab && now - visible[1] < 90_000) return;
      if (this.pushReady) {
        try {
          const state = await fetch('/api/reminders?notice=' + id, {cache:'no-store', signal:AbortSignal.timeout(2500)});
          if (state.ok && (await state.json()).active === true) return;
        } catch { /* The local timer can still work offline. */ }
      }
      const dates = JSON.parse(readPreference(this.key('sent')) ?? '[]') as number[];
      const today = dates.filter((value) => localDay(new Date(value)) === localDay(new Date(now)));
      if (today.length >= 2 || dates.some((value) => now - value < reminderCooldown)) return;
      writePreference(this.key('sent'), JSON.stringify([...today, now]));
      await showReminder(id);
    };
    try {
      if (navigator.locks) {
        await navigator.locks.request(this.key('bio-reminder'), {ifAvailable:true}, async (lock) => { if (lock) await send(); });
      } else { await send(); }
    } catch { /* Returning to the page always works if the browser suspends it. */ }
  }
}

const [getFocus, setFocus] = createContext<Focus>();
export { getFocus };
export const provideFocus = () => setFocus(new Focus());
