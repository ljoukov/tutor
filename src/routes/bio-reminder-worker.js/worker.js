/// <reference lib="webworker" />
const reminderWorker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (globalThis));
const tag = 'bio-practice-reminder';

reminderWorker.addEventListener('message', (event) => {
	const request = event.data;
	const source = event.source;
	if (request?.type !== 'bio:practice-reminder' || !source || !('type' in source) || source.type !== 'window') return;
	const handle = async () => {
		const tab = /** @type {WindowClient | undefined} */ (await reminderWorker.clients.get(source.id));
		const age = Date.now() - request.requestedAt;
		if (!tab || !Number.isFinite(age) || age < 0 || age > 10000 || (tab.visibilityState === 'visible' && tab.focused)) return;
		await reminderWorker.registration.showNotification('BIO practice', {
			body: 'Return to your practice session.',
			icon: '/bio-icon-192.png',
			tag,
			data: { clientId: tab.id }
		});
	};
	event.waitUntil(handle().finally(() => event.ports[0]?.postMessage('done')));
});

reminderWorker.addEventListener('notificationclick', (event) => {
	if (event.notification.tag !== tag) return;
	event.notification.close();
	event.waitUntil((async () => {
		const id = event.notification.data?.clientId;
		const originTab = /** @type {WindowClient | undefined} */ (typeof id === 'string' ? await reminderWorker.clients.get(id) : undefined);
		if (originTab?.type === 'window') {
			try { await originTab.focus(); return; } catch { /* The originating tab may have just closed. */ }
		}
		await reminderWorker.clients.openWindow('/');
	})());
});
