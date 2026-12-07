import { zoneLabel, type Totals } from '#lib/supervisor/report.js';

export const modes: { key: keyof Totals['seconds']; label: string; colour: string }[] = [
	{ key: 'editing', label: 'Editing', colour: 'var(--sage)' },
	{ key: 'thinking', label: 'Thinking (estimated)', colour: 'var(--blue)' },
	{ key: 'reading', label: 'Reading', colour: 'var(--link)' },
	{ key: 'ask', label: 'Ask', colour: 'light-dark(#775687, #bea4c6)' },
	{ key: 'evaluating', label: 'Waiting for tests', colour: 'light-dark(#567682, #a0c6d4)' },
	{ key: 'away', label: 'Away', colour: 'var(--amber)' },
	{ key: 'idle', label: 'Idle', colour: 'light-dark(#65737b, #94a2aa)' },
	{ key: 'break', label: 'Break', colour: 'light-dark(#8a7564, #b39e90)' }
];

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const compactDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' });
export const count = new Intl.NumberFormat('en-GB').format;

export function formatDay(date: string, compact = false) {
	return (compact ? compactDay : dayFormat).format(new Date(date + 'T12:00:00Z'));
}

export function localTime(stamp: number, offset: number) {
	return clock.format(stamp + offset * 60_000);
}

export function offsetDescription(offset: number | null) {
	return offset === null ? 'Device time zone unavailable' : 'Device time · ' + zoneLabel(offset);
}

export function problemUrl(uid: string, id: string, event?: string, date?: string | null, page?: number) {
  const query = new URLSearchParams();
  if (event) query.set('event', event);
  if (date) query.set('date', date);
  if (page) query.set('page', String(page));
  const path = id === 'general-ask' ? '/ask' : '/problem/' + encodeURIComponent(id);
  return '/student/' + encodeURIComponent(uid) + path + (query.size ? '?' + query : '');
}

export function reportUrl(uid: string, date: string | null, days: number) {
	const query = new URLSearchParams();
	if (date) query.set('date', date);
	if (days !== 7) query.set('days', String(days));
	return '/student/' + encodeURIComponent(uid) + (query.size ? '?' + query.toString() : '');
}
