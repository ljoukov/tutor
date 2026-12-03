import { createContext } from 'svelte';
import { localDay } from '#lib/progress/activity.js';
import { noteStudyEvent, setPracticeBreak } from '#lib/activity/events.js';
import { sessionGapMs as manualBreakMaxMs } from '#lib/activity/attention.ts';
import { PracticeAbsence, practiceSessionGapMs, readPreference, reminderDelay, reminderCooldown, writePreference } from './absence';
import { closeReminder, reminderPermission, reminderSupport, requestReminders, showReminder } from './notifications';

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
  requesting = $state(false);
  settingError = $state('');
  private owner = '';
  private tab = '';
  private session = new PracticeAbsence(0);
  private expectedUntil = 0;
  private alarm?: number;
  private expiry?: number;
  private returnFocus?: HTMLElement;

  private key(part: string) { return this.owner + ':' + part; }

  showSettings() {
    this.settingError = '';
    this.support = reminderSupport();
    this.permission = reminderPermission();
    this.settings = true;
  }

  async toggleReminder() {
    if (this.requesting) return;
    if (this.enabled) {
      this.enabled = false;
      writePreference(this.key('reminders'), null);
      this.cancelAlarm();
      void closeReminder().catch(() => {});
      return;
    }
    if (this.support !== 'available') return;
    this.requesting = true;
    this.settingError = '';
    const owner = this.owner;
    try {
      const permission = await requestReminders();
      if (owner !== this.owner) return;
      this.permission = permission;
      this.enabled = permission === 'granted';
      if (this.enabled) writePreference(this.key('reminders'), '1');
    } catch {
      if (owner === this.owner) this.settingError = 'Reminders could not be enabled. Try again when connected.';
    } finally { this.requesting = false; }
  }

  takeBreak(paused: boolean) {
    this.paused = paused;
    writePreference(this.key('break'), paused ? String(Date.now()) : null);
    setPracticeBreak(paused);
    this.dismiss();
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

  private cancelAlarm() {
    window.clearTimeout(this.alarm); this.alarm = undefined;
    window.clearTimeout(this.expiry); this.expiry = undefined;
  }

  bind(account: string | null) {
    this.owner = encodeURIComponent(account ?? 'guest');
    this.tab = crypto.randomUUID();
    const refreshPrefs = () => {
      this.enabled = readPreference(this.key('reminders')) === '1' && reminderPermission() === 'granted';
      const start = Number(readPreference(this.key('break')));
      this.paused = start > 0 && Date.now() - start < manualBreakMaxMs;
    };
    refreshPrefs();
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
      this.session.leave(Date.now(), Date.now() < this.expectedUntil);
      this.cancelAlarm();
      if (this.enabled) {
        this.alarm = window.setTimeout(() => { void this.remind(); }, reminderDelay);
        this.expiry = window.setTimeout(() => { void closeReminder().catch(() => {}); }, practiceSessionGapMs);
      }
    };
    const back = () => {
      if (document.hidden || !document.hasFocus()) return;
      awake();
      if (!away) return;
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
    const storage = () => { refreshPrefs(); if (!this.enabled || this.paused) this.cancelAlarm(); };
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
      this.settings = false;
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
    if (!this.enabled || this.paused || (!document.hidden && document.hasFocus()) || !this.active || !this.session.canRemind(now)) return;
    const send = async () => {
      const visible = JSON.parse(readPreference(this.key('visible')) ?? 'null') as [string,number] | null;
      if (visible && visible[0] !== this.tab && now - visible[1] < 90_000) return;
      const dates = JSON.parse(readPreference(this.key('sent')) ?? '[]') as number[];
      const today = dates.filter((value) => localDay(new Date(value)) === localDay(new Date(now)));
      if (today.length >= 2 || dates.some((value) => now - value < reminderCooldown)) return;
      writePreference(this.key('sent'), JSON.stringify([...today, now]));
      await showReminder();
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
