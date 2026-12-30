import { resolve } from '$app/paths';
import { progressAccountHeader } from '#lib/progress/model.js';
import type { ActivityBatch } from './types';

const retryMs = 15_000;

function split(batch: ActivityBatch): [ActivityBatch, ActivityBatch] {
	const cut = Math.floor((batch.slices.length + batch.events.length) / 2);
	const events = Math.max(0, cut - batch.slices.length);
	return [
		{ slices: batch.slices.slice(0, cut), events: batch.events.slice(0, events) },
		{ slices: batch.slices.slice(cut), events: batch.events.slice(events) }
	];
}

function queuedBatch(body: string): ActivityBatch | null {
	try {
		const batch = JSON.parse(body) as ActivityBatch | null;
		return batch && Array.isArray(batch.slices) && Array.isArray(batch.events) ? batch : null;
	} catch { return null; }
}

export function createActivityOutbox(account: string) {
	const prefix = 'bio:activity:v1:' + encodeURIComponent(account) + ':';
	const memory = new Map<string, string>();
	let sending = false;
	let rescan = false;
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

	async function send(batch: ActivityBatch, leaving: boolean): Promise<ActivityBatch[] | null> {
		if (stopped) return null;
		const response = await fetch(resolve('/api/activity'), {
			method: 'POST', headers: { 'content-type':'application/json', [progressAccountHeader]:account },
			body: JSON.stringify(batch), keepalive: leaving,
			...(!leaving && { signal: AbortSignal.timeout(retryMs) })
		});
		if (response.ok) return [batch];
		if (leaving || (response.status !== 400 && response.status !== 413)) return null;
		// Isolate a rejected record while preserving all other records and their IDs.
		// The original batch stays queued until both halves finish. Server deduplication
		// handles a replay of a half that was already accepted.
		if (batch.events.length + batch.slices.length <= 1) return [];
		const [first, second] = split(batch);
		const accepted = await send(first, false);
		if (!accepted) return null;
		const rest = await send(second, false);
		return rest && [...accepted, ...rest];
	}

	async function drain(leaving = false) {
		if (stopped || Date.now() < nextTry || !navigator.onLine) return;
		// A screen transition can close another batch before this request has
		// finished. Re-read the queue instead of waiting for the next heartbeat.
		if (sending) { rescan = true; return; }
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
				const batch = queuedBatch(body);
				if (!batch) { remove(key); continue; }
				const accepted = await send(batch, leaving);
				if (!accepted) { nextTry = Date.now() + retryMs; break; }
				remove(key);
				for (const batch of accepted) window.dispatchEvent(new CustomEvent('bio:activity-ack', { detail: { account, batch } }));
			}
		} catch { nextTry = Date.now() + retryMs; }
		finally {
			sending = false;
			if (rescan) {
				rescan = false;
				void drain(document.visibilityState === 'hidden');
			}
		}
	}
	return {save, drain, stop: () => { stopped = true; }};
}
