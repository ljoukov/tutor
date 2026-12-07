import { resolve } from '$app/paths';
import { progressAccountHeader } from '#lib/progress/model.js';
import type { ActivityBatch } from './types';

const retryMs = 15_000;

export function createActivityOutbox(account: string) {
	const prefix = 'bio:activity:v1:' + encodeURIComponent(account) + ':';
	const memory = new Map<string, string>();
	let sending = false;
	let stopped = false;
	let nextTry = 0;

	function remove(key: string) {
		memory.delete(key);
		try { localStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
	}

	function save(batch: ActivityBatch) {
		let si = 0, ei = 0;
		while (si < batch.slices.length || ei < batch.events.length) {
			const slices = batch.slices.slice(si, si + 65);
			const events: ActivityBatch['events'] = [];
			let size = 32 + slices.reduce((bytes, slice) => bytes + new TextEncoder().encode(JSON.stringify(slice)).length + 1, 0);
			while (ei + events.length < batch.events.length && slices.length + events.length < 65) {
				const event = batch.events[ei + events.length];
				const bytes = new TextEncoder().encode(JSON.stringify(event)).length + 1;
				if (size + bytes > 48 * 1024 && (slices.length || events.length)) break;
				events.push(event);
				size += bytes;
			}
			si += slices.length; ei += events.length;
			// An immutable batch can be retried by another tab after a crash. The service deduplicates each record.
			const key = prefix + Date.now() + ':' + crypto.randomUUID();
			const body = JSON.stringify({slices, events});
			try { localStorage.setItem(key,body); }
			catch { memory.set(key,body); }
		}
	}

	async function drain() {
		if (sending || stopped || Date.now() < nextTry || !navigator.onLine) return;
		sending = true;
		try {
			const keys = new Set(memory.keys());
			try { for (let i=0; i<localStorage.length; i++) {
				const key = localStorage.key(i);
				if (key?.startsWith(prefix)) keys.add(key);
			} } catch { /* Use the memory queue. */ }
			for (const key of [...keys].sort()) {
				if (stopped) return;
				let body = memory.get(key);
				if (!body) { try { body = localStorage.getItem(key) ?? undefined; } catch {} }
				if (!body) continue;
				const response = await fetch(resolve('/api/activity'), {
					method: 'POST', headers: { 'content-type':'application/json', [progressAccountHeader]:account },
					body, keepalive: true
				});
				if (response.ok) {
					remove(key);
					window.dispatchEvent(new CustomEvent('bio:activity-ack', { detail: {account,batch:JSON.parse(body)} }));
				} else if (response.status === 400 || response.status === 413) remove(key);
				else { nextTry = Date.now() + retryMs; break; }
			}
		} catch { nextTry = Date.now() + retryMs; }
		finally { sending = false; }
	}
	return {save, drain, stop: () => { stopped = true; }};
}
