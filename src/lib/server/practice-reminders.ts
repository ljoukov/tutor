import { sendNotification } from 'web-push';
import { WEB_PUSH_PRIVATE_KEY, WEB_PUSH_PUBLIC_KEY, WEB_PUSH_SUBJECT } from '$app/env/private';
import { getFirestore, isFirestoreConfigured } from './firestore.js';
import { createReminderStore, reminderDestination } from './reminder-store.ts';

export const pushPublicKey = () => (WEB_PUSH_PRIVATE_KEY && WEB_PUSH_SUBJECT && isFirestoreConfigured()) ? WEB_PUSH_PUBLIC_KEY : undefined;

export const { registerReminder, cancelReminder, scheduleReminder, finishReminderAdmission, currentReminder, deliverReminder } =
	createReminderStore(getFirestore, async (subscription, { origin, ...notice }, ttl) => {
		if (!WEB_PUSH_PRIVATE_KEY || !WEB_PUSH_PUBLIC_KEY || !WEB_PUSH_SUBJECT) throw new Error('Push service unavailable.');
		const payload = {
			...notice, web_push: 8030,
			notification: {
				title: 'BIO practice', body: 'Return to your practice session.', tag: 'bio-practice-reminder',
				icon: '/bio-icon-192.png', navigate: reminderDestination(origin, notice.path), data: { id: notice.id }
			}
		};
		await sendNotification(subscription, JSON.stringify(payload), {
			vapidDetails: { subject: WEB_PUSH_SUBJECT, publicKey: WEB_PUSH_PUBLIC_KEY, privateKey: WEB_PUSH_PRIVATE_KEY },
			TTL: ttl, urgency: 'normal', topic: 'bio-practice-reminder', timeout: 5000
		});
	});
