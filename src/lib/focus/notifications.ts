const workerPath = '/bio-reminder-worker.js';
const notificationTag = 'bio-practice-reminder';
const setupTimeout = 6000;
let registration: Promise<ServiceWorkerRegistration> | undefined;
let generation = 0;

export function reminderSupport(): 'available' | 'home-screen' | 'unavailable' {
	if (typeof window === 'undefined' || !window.isSecureContext || !('serviceWorker' in navigator)
		|| !document.querySelector('link[rel="manifest"][href="/bio.webmanifest"]')) return 'unavailable';
	const mobileApple = /iPhone|iPad|iPod/.test(navigator.userAgent)
		|| (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	const standalone = window.matchMedia('(display-mode: standalone)').matches
		|| (navigator as Navigator & { standalone?: boolean }).standalone;
	if (mobileApple && !standalone) {
		const version = /OS (\d+)[_.](\d+)/.exec(navigator.userAgent) ?? /Version\/(\d+)\.(\d+)/.exec(navigator.userAgent);
		if (version && (Number(version[1]) < 16 || (version[1] === '16' && Number(version[2]) < 4))) return 'unavailable';
		return 'home-screen';
	}
	return typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function'
		&& typeof ServiceWorkerRegistration !== 'undefined' && 'showNotification' in ServiceWorkerRegistration.prototype
		? 'available' : 'unavailable';
}

export function reminderPermission(): NotificationPermission {
	return reminderSupport() === 'available' ? Notification.permission : 'default';
}

async function readyWorker() {
	if (!registration) {
		let timeout: ReturnType<typeof setTimeout> | undefined;
		registration = Promise.race([
			navigator.serviceWorker.register(workerPath, { updateViaCache: 'none' })
				.then((worker) => worker.active ? worker : navigator.serviceWorker.ready),
			new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('Reminder setup timed out')), setupTimeout); })
		]).catch((error) => { registration = undefined; throw error; })
			.finally(() => clearTimeout(timeout));
	}
	return registration;
}

type PushSetup = { manager: PushManager; key: Uint8Array<ArrayBuffer> };
let setup: PushSetup | undefined;

// Settings opens first, so the subsequent Enable tap can call subscribe before yielding.
export async function prepareReminders() {
	try {
		const [worker, config] = await Promise.all([
			readyWorker(), fetch('/api/reminders', {cache:'no-store', signal:AbortSignal.timeout(5000)})
		]);
		if (!worker.pushManager || !config.ok) return;
		const { publicKey } = await config.json();
		if (typeof publicKey !== 'string') return;
		setup = { manager: worker.pushManager, key: Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')), ch => ch.charCodeAt(0)) };
	} catch { /* Local notifications remain available if server registration is unavailable. */ }
}

export async function requestReminders(): Promise<NotificationPermission> {
	if (reminderSupport() !== 'available') return 'default';
	if (setup) {
		try { await setup.manager.subscribe({ userVisibleOnly: true, applicationServerKey: setup.key }); }
		catch (error) {
			if (Notification.permission === 'default') {
				setup = undefined;
				if (error instanceof DOMException && error.name === 'NotAllowedError') return 'default';
				throw error;
			}
		}
		return Notification.permission;
	}
	const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
	if (permission === 'granted') await readyWorker();
	return permission;
}

function away() {
	return document.hidden || !document.hasFocus();
}

export async function showReminder(id: string): Promise<void> {
	if (reminderPermission() !== 'granted' || !away()) return;
	const current = generation;
	const registration = await readyWorker();
	if (!registration.active || generation !== current || !away()) return;
	window.addEventListener('pagehide', dismissOnExit, { once: true });
	const worker = registration.active;
	await new Promise<void>((resolve) => {
		const channel = new MessageChannel();
		const done = () => { window.clearTimeout(timeout); channel.port1.close(); resolve(); };
		const timeout = window.setTimeout(done, 5000);
		channel.port1.onmessage = done;
		worker.postMessage({ type: 'bio:practice-reminder', id, requestedAt: Date.now() }, [channel.port2]);
	});
	if (generation !== current || !away()) await closeReminder();
}

function dismissOnExit() { void closeReminder(); }

export async function closeReminder(): Promise<void> {
	generation++;
	if (reminderSupport() !== 'available') return;
	window.removeEventListener('pagehide', dismissOnExit);
	// Visiting or returning with reminders off never installs a worker.
	try {
		const registered = await navigator.serviceWorker.getRegistration('/');
		if (registered?.active?.scriptURL !== new URL(workerPath, location.origin).href || !registered.getNotifications) return;
		for (const notice of await registered.getNotifications({ tag: notificationTag })) notice.close();
	} catch { /* Storage or notification access may have been revoked since the last visit. */ }
}

export async function reminderRequest(account: string, action: string, fields: Record<string, unknown> = {}) {
	try {
		const response = await fetch('/api/reminders', {
			method: 'POST', headers: { 'content-type': 'application/json', 'x-bio-account': account },
			body: JSON.stringify({ action, at: Date.now(), ...fields }), keepalive: true, signal: AbortSignal.timeout(8000)
		});
		return response.ok && (await response.json()).supported === true;
	} catch { return false; }
}

export async function connectReminders(account: string, stillEnabled: () => boolean) {
	try {
		const worker = await readyWorker();
		if (!worker.pushManager || !stillEnabled()) return false;
		let subscription = await worker.pushManager.getSubscription();
		// Migrate an existing local opt-in, or renew a subscription the provider expired.
		if (!subscription && Notification.permission === 'granted') {
			if (!setup) await prepareReminders();
			if (setup && stillEnabled()) subscription = await setup.manager.subscribe({ userVisibleOnly: true, applicationServerKey: setup.key });
		}
		if (!subscription) return false;
		if (!stillEnabled()) return false;
		return await reminderRequest(account, 'register', { subscription: subscription.toJSON() });
	} catch { return false; }
}

// A notification can reopen the original problem after the operating system discards its tab.
let departureUpdate = Promise.resolve();
export function rememberDeparture(id: string | null) {
	const path = location.pathname;
	departureUpdate = departureUpdate.catch(() => {}).then(async () => {
		const cache = await caches.open(notificationTag);
		await cache.put('/.bio-current-departure', new Response(JSON.stringify({ id, path })));
	}).catch(() => {});
}

export async function disconnectReminders(account: string, stillDisabled: () => boolean) {
	rememberDeparture(null);
	await reminderRequest(account, 'disable');
	if (!stillDisabled()) return;
	try {
		const worker = await navigator.serviceWorker.getRegistration('/');
		const subscription = await worker?.pushManager?.getSubscription();
		if (stillDisabled()) await subscription?.unsubscribe();
	} catch { /* The persisted opt-out also suppresses a queued notification while offline. */ }
}
