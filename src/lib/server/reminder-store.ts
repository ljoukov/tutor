import { createHash, randomUUID } from 'node:crypto';
import type { Firestore } from '@google-cloud/firestore';
import type { PushSubscription } from 'web-push';
import { practiceSessionGapMs, reminderDelay } from '../focus/absence.ts';
import { eligibleDelivery, reminderPath, type PendingReminder } from '../focus/push-policy.ts';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const legacyOrigin = 'https://andrew.eviworld.com';
type ReminderOrigin = typeof legacyOrigin | 'https://bio.eviworld.com';

export function isReminderOrigin(origin: unknown): origin is ReminderOrigin {
	return origin === legacyOrigin || origin === 'https://bio.eviworld.com';
}

export function reminderDestination(origin: unknown, path: unknown) {
	return new URL(reminderPath(path), isReminderOrigin(origin) ? origin : legacyOrigin).href;
}

interface Device {
	owner: string;
	origin?: ReminderOrigin;
	subscription: PushSubscription;
	changedAt: number;
	pending: PendingReminder | null;
	worker: string | null;
	until: number;
	admitted: boolean;
	reservedId?: string;
	attempts?: number;
}

type Send = (subscription: PushSubscription, notice: { id: string; expiresAt: number; path: string; origin: ReminderOrigin }, ttl: number) => Promise<unknown>;

function registeredOrigin(device: Device): ReminderOrigin {
	return isReminderOrigin(device.origin) ? device.origin : legacyOrigin;
}

export function createReminderStore(getFirestore: () => Firestore, send: Send, clock = Date.now) {
	const deviceRef = (key: string) => getFirestore().collection('bioPushDevices').doc(key);
	async function registerReminder(account: string, subscription: PushSubscription, origin: ReminderOrigin = legacyOrigin) {
		const key = digest(subscription.endpoint);
		const ref = deviceRef(key);
		const owner = digest(account);
		await getFirestore().runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (device && registeredOrigin(device) !== origin) throw new Error('Push subscription belongs to another site.');
			if (device?.owner === owner) {
				tx.update(ref, { subscription, origin });
				return;
			}
			const limits = getFirestore().collection('bioPushLimits').doc(owner);
			const registered = ((await tx.get(limits)).data()?.registeredAt as number[] | undefined) ?? [];
			const recent = registered.filter(at => clock() - at < 86_400_000);
			if (recent.length >= 8) throw new Error('Too many new push subscriptions today.');
			tx.set(limits, { registeredAt: [...recent, clock()] }, { merge: true });
			tx.set(ref, { owner, origin, subscription, changedAt: 0, pending: null, worker: null, until: 0, admitted: false });
		});
		return key;
	}

	async function cancelReminder(key: string, account: string, at: number, disable: boolean, origin: ReminderOrigin = legacyOrigin) {
		const ref = deviceRef(key);
		await getFirestore().runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (!device || device.owner !== digest(account) || registeredOrigin(device) !== origin) return;
			if (disable) tx.delete(ref);
			else if (at >= device.changedAt) tx.update(ref, { changedAt: at, pending: null });
		});
	}

	async function scheduleReminder(key: string, account: string, id: string, at: number, offset: number, path = '/', origin: ReminderOrigin = legacyOrigin) {
		const ref = deviceRef(key);
		const now = clock();
		const worker = randomUUID();
		return getFirestore().runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (!device || device.owner !== digest(account) || registeredOrigin(device) !== origin) return { supported: false };
			// A return may reach the server ahead of its preceding departure.
			if (at <= device.changedAt) return { supported: true };
			const hasWorker = Boolean(device.worker && device.until > now);
			const current = hasWorker ? device.worker! : worker;
			const due = now + reminderDelay;
			tx.update(ref, {
				pending: { id, leftAt: now, offset, path: reminderPath(path) }, changedAt: at, worker: current,
				until: hasWorker ? device.until : now + 2 * practiceSessionGapMs,
				admitted: hasWorker && device.admitted
			});
			return { supported: true, start: hasWorker && device.admitted ? null : current, due };
		});
	}

	async function finishReminderAdmission(key: string, worker: string, admitted: boolean) {
		const ref = deviceRef(key);
		await getFirestore().runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (device?.worker === worker && !device.admitted) tx.update(ref, admitted ? { admitted } : { worker: null });
		});
	}

	// The worker checks this authenticated browser's cookie and account again on delivery.
	async function currentReminder(key: string, account: string, id: string, origin: ReminderOrigin = legacyOrigin) {
		const device = (await deviceRef(key).get()).data() as Device | undefined;
		return device?.owner === digest(account) && registeredOrigin(device) === origin && device.pending?.id === id
			&& (device.reservedId === id || device.admitted) && clock() < device.pending.leftAt + practiceSessionGapMs;
	}

	async function deliverReminder(key: string, worker: string) {
		const ref = deviceRef(key);
		const db = getFirestore();
		const now = clock();
		const claim = await db.runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (!device || device.worker !== worker) return null;
			const pending = device.pending;
			if (!pending || now >= pending.leftAt + practiceSessionGapMs) {
				tx.update(ref, { worker: null, admitted: false });
				return null;
			}
			if (pending.leftAt + reminderDelay > now) return { wake: pending.leftAt + reminderDelay };
			const limit = db.collection('bioPushLimits').doc(device.owner);
			const history = ((await tx.get(limit)).data()?.times as number[] | undefined) ?? [];
			const retry = device.reservedId === pending.id;
			if ((!retry && !eligibleDelivery(pending, history, now)) || (retry && (device.attempts ?? 0) >= 3)) {
				tx.update(ref, { worker: null, admitted: false });
				return null;
			}
			if (!retry) tx.set(limit, { times: [...history.filter(at => now - at < 86_400_000), now] }, { merge: true });
			tx.update(ref, { reservedId: pending.id, attempts: retry ? (device.attempts ?? 0) + 1 : 1 });
			return { pending, subscription: device.subscription, origin: registeredOrigin(device) };
		});
		if (!claim || 'wake' in claim) return claim?.wake ?? null;
		let expired = false;
		try {
			const expiresAt = claim.pending.leftAt + practiceSessionGapMs;
			await send(claim.subscription, { id: claim.pending.id, expiresAt, path: reminderPath(claim.pending.path), origin: claim.origin }, Math.max(0, Math.min(30, Math.floor((expiresAt - clock()) / 1000))));
		} catch (error) {
			const status = (error as { statusCode?: number }).statusCode;
			expired = status === 404 || status === 410;
			// Retry an explicit provider rejection. A dropped response may follow a successful handoff.
				if (status === 429 || (status && status >= 500)) return now + 30_000;
		}
		return db.runTransaction(async (tx) => {
			const device = (await tx.get(ref)).data() as Device | undefined;
			if (!device || device.worker !== worker) return null;
			if (expired) { tx.delete(ref); return null; }
			if (device.pending && device.pending.id !== claim.pending.id) return device.pending.leftAt + reminderDelay;
			tx.update(ref, { worker: null, admitted: false });
			return null;
		});
	}

	return { registerReminder, cancelReminder, scheduleReminder, finishReminderAdmission, currentReminder, deliverReminder };
}
