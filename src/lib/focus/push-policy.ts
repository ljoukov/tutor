import { practiceSessionGapMs, reminderCooldown, reminderDelay } from './absence.ts';

export const notificationId = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export interface PendingReminder {
	id: string;
	leftAt: number;
	offset: number;
	path: string;
}

export function reminderPath(path: unknown) {
	return typeof path === 'string' && /^\/(?:practice|text)\/[a-z0-9][\w-]{0,159}$/i.test(path) ? path : '/';
}

export function validSubscription(input: unknown) {
	if (!input || typeof input !== 'object' || !('endpoint' in input) || typeof input.endpoint !== 'string' || input.endpoint.length > 2048) return null;
	const url = URL.parse(input.endpoint);
	if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.hash || url.pathname.length < 2) return null;
	const host = url.hostname;
	const trusted = host === 'fcm.googleapis.com' || host === 'web.push.apple.com' || host.endsWith('.push.apple.com')
		|| host === 'push.services.mozilla.com' || host.endsWith('.push.services.mozilla.com') || host.endsWith('.notify.windows.com');
	if (!trusted || !('keys' in input) || !input.keys || typeof input.keys !== 'object') return null;
	const keys = input.keys;
	if (!('p256dh' in keys) || typeof keys.p256dh !== 'string' || !/^B[A-Za-z0-9_-]{86}$/.test(keys.p256dh)
		|| !('auth' in keys) || typeof keys.auth !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(keys.auth)) return null;
	return { endpoint: url.href, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

export function eligibleDelivery(pending: PendingReminder, history: number[], now: number) {
	if (now < pending.leftAt + reminderDelay || now >= pending.leftAt + practiceSessionGapMs) return false;
	const day = (at: number) => new Date(at + pending.offset * 60_000).toISOString().slice(0, 10);
	return !history.some((at) => now - at < reminderCooldown) && history.filter((at) => day(at) === day(now)).length < 2;
}

export const reminderCookie = (url: URL) => (url.protocol === 'https:' ? '__Host-' : '') + 'bio_reminders';
