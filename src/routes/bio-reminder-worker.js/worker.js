/// <reference lib="webworker" />
const reminderWorker = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (globalThis));
const tag = 'bio-practice-reminder';
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
let queue = Promise.resolve();
reminderWorker.addEventListener('install', event => event.waitUntil(reminderWorker.skipWaiting()));
reminderWorker.addEventListener('activate', event => event.waitUntil(reminderWorker.clients.claim()));

/** @param {string} id @param {string | undefined} clientId */
function show(id, clientId) {
	// A timed local fallback and a retried push may arrive together or after dismissal.
	queue = queue.catch(() => {}).then(async () => {
		const windows = await reminderWorker.clients.matchAll({type: 'window', includeUncontrolled: true});
		if (windows.some(tab => tab.visibilityState === 'visible' && tab.focused)) return;
		const cache = await caches.open(tag);
		if (await (await cache.match('/.bio-last-push'))?.text() === id) return;
		const departure = await (await cache.match('/.bio-current-departure'))?.json();
		if (departure && departure.id !== id) return;
		const problem = typeof departure?.path === 'string' && /^\/(?:practice|text|written)\/[\w/-]+$/.test(departure.path) ? departure.path : '/';
		const record = new URL('/.bio-displayed-reminder', reminderWorker.location.origin).href;
		const previous = await cache.match(record);
		/** @type {{id: string, at: number}[]} */
		const history = previous ? await previous.json() : [];
		const now = Date.now();
		const today = new Date(now).toDateString();
		if (history.some(item => item.id === id || now - item.at < 30 * 60_000)
			|| history.filter(item => new Date(item.at).toDateString() === today).length >= 2) return;
		await reminderWorker.registration.showNotification('BIO practice', {
			body: 'Return to your practice session.', icon: '/bio-icon-192.png', tag,
			data: { path: problem, clientId: clientId || windows.find(tab => new URL(tab.url).pathname === problem)?.id }
		});
		await cache.put(record, new Response(JSON.stringify([...history.filter(item => now - item.at < 86_400_000), {id, at: now}])));
	});
	return queue;
}

reminderWorker.addEventListener('push', (event) => {
	event.waitUntil((async () => {
		const notice = event.data?.json();
		if (notice?.web_push !== 8030 || !uuid.test(notice.id)) return;
		// Apple requires every accepted push to display a notification. The server checked
		// eligibility just before handoff. Replacements reuse the same tag without alerting twice.
		const options = {
			body: 'Return to your practice session.', icon: '/bio-icon-192.png', tag,
			renotify: false, data: { id: notice.id }
		};
		await reminderWorker.registration.showNotification('BIO practice', options);
		try {
			const cache = await caches.open(tag);
			await cache.put('/.bio-last-push', new Response(notice.id));
		} catch { /* The notification is already visible. */ }
	})());
});

reminderWorker.addEventListener('message', (event) => {
	const request = event.data;
	const source = event.source;
	if (request?.type !== 'bio:practice-reminder' || !uuid.test(request.id) || !source || !('type' in source) || source.type !== 'window') return;
	const handle = async () => {
		const tab = /** @type {WindowClient | undefined} */ (await reminderWorker.clients.get(source.id));
		const age = Date.now() - request.requestedAt;
		if (tab && Number.isFinite(age) && age >= 0 && age <= 10000 && !(tab.visibilityState === 'visible' && tab.focused)) await show(request.id, tab.id);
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
		let path = event.notification.data?.path;
		const notice = event.notification.data?.id;
		if (uuid.test(notice)) {
			try {
				const cache = await caches.open(tag);
				const departure = await (await cache.match('/.bio-current-departure'))?.json();
				const res = await fetch('/api/reminders?notice=' + notice, {credentials:'same-origin', cache:'no-store'});
				if (departure?.id === notice && res.ok && (await res.json()).active) path = departure.path;
			} catch { /* Home can resume a problem when connectivity returns. */ }
		}
		const windows = await reminderWorker.clients.matchAll({ type:'window', includeUncontrolled:true });
		const open = windows.find(tab => new URL(tab.url).pathname === path);
		if (open) { try { await open.focus(); return; } catch {} }
		await reminderWorker.clients.openWindow(typeof path === 'string' && /^\/(?:practice|text|written)\/[\w/-]+$/.test(path) ? path : '/');
	})());
});
