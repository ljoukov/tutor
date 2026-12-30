import { problemSessionGapSeconds } from '../activity/session-gap.ts';

const minute = 60_000;
export const reminderDelay = 3 * minute;
export const practiceSessionGapMs = problemSessionGapSeconds * 1000;
export const reminderCooldown = 30 * minute;

/** Visibility signals tell us when BIO was away. Only the person can say why. */
export class PracticeAbsence {
  private visibleSince: number;
  private hiddenAt: number | null = null;
  private ready = false;

  constructor(start: number) { this.visibleSince = start; }

  engaged() { this.ready = true; }

  leave(now: number, expected: boolean) {
    if (this.hiddenAt !== null) return false;
    if (expected) { this.ready = false; this.visibleSince = now; return false; }
    this.ready ||= now - this.visibleSince >= 20_000;
    if (this.ready) this.hiddenAt = now;
    return this.ready;
  }

  canRemind(now: number) {
    return this.hiddenAt !== null && now - this.hiddenAt >= reminderDelay && now - this.hiddenAt < practiceSessionGapMs;
  }

  returnToPractice(now: number) {
    if (this.hiddenAt !== null && now - this.hiddenAt >= practiceSessionGapMs) this.ready = false;
    this.hiddenAt = null;
    this.visibleSince = now;
  }
}

export function readPreference(key: string) {
  try { return localStorage.getItem('bio:focus:' + key); } catch { return null; }
}
export function writePreference(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem('bio:focus:' + key);
    else localStorage.setItem('bio:focus:' + key, value);
  } catch { /* Browser storage is optional. */ }
}
