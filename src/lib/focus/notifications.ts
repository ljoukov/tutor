const workerPath = '/bio-reminder-worker.js';
const notificationTag = 'bio-practice-reminder';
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
	registration ??= navigator.serviceWorker.register(workerPath, { updateViaCache: 'none' })
		.then((worker) => worker.active ? worker : navigator.serviceWorker.ready)
		.catch((error) => { registration = undefined; throw error; });
	return registration;
}

export async function requestReminders(): Promise<NotificationPermission> {
	if (reminderSupport() !== 'available') return 'default';
	// The call that prompts must be made within the user's original tap.
	const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
	if (permission === 'granted') await readyWorker();
	return permission;
}

function away() {
	return document.hidden || !document.hasFocus();
}

export async function showReminder(): Promise<void> {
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
		worker.postMessage({ type: 'bio:practice-reminder', requestedAt: Date.now() }, [channel.port2]);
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
