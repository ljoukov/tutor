import { resolve } from '$app/paths';
import {
	addAttempt, progressAccountHeader, type AttemptResult, type PracticeAttempt, type ProgressMap,
	type QuestionProgress
} from './model';

type SyncStatus = 'local' | 'locked' | 'synced' | 'offline';

function storageScope(accountId: string | null) {
	const key = accountId === null ? null : `bio-tutor:account:v2:${encodeURIComponent(accountId)}`;
	return {
		accountId,
		cacheKey: key ? `${key}:progress` : 'bio-tutor:progress:v1',
		queuePrefix: key ? `${key}:attempt:` : 'bio-tutor:attempt:v1:',
		cancel: new AbortController(),
		busy: false,
		syncAgain: false
	};
}

function store(key: string, value: unknown) {
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Practice can continue in memory when the browser blocks storage.
	}
}

function browserQueue(prefix: string): PracticeAttempt[] {
	try {
		const queued: PracticeAttempt[] = [];
		for (let index = 0; index < localStorage.length; index++) {
			const key = localStorage.key(index);
			if (!key?.startsWith(prefix)) continue;
			try {
				const attempt = JSON.parse(localStorage.getItem(key) ?? 'null') as PracticeAttempt | null;
				if (attempt?.attemptId && attempt.questionId) queued.push(attempt);
			} catch {
				// Ignore only the damaged entry.
			}
		}
		return queued;
	} catch {
		return [];
	}
}

export function createProgress() {
	let remote = $state.raw<ProgressMap>({});
	let pending = $state.raw<PracticeAttempt[]>([]);
	let syncStatus = $state<SyncStatus>('local');
	let scope = storageScope(null);
	let started = false;

	const progress = $derived.by(() => {
		if (syncStatus === 'locked') return {};
		const combined = { ...remote };
		for (const attempt of pending) {
			combined[attempt.questionId] = addAttempt(combined[attempt.questionId], attempt);
		}
		return combined;
	});

	async function sync() {
		const current = scope;
		const accountId = current.accountId;
		if (accountId === null || current.cancel.signal.aborted) return;
		if (current.busy) {
			current.syncAgain = true;
			return;
		}

		const endpoint = resolve('/api/progress');
		const headers = { [progressAccountHeader]: accountId };
		const signal = current.cancel.signal;

		async function updateStatus(response: Response) {
			const detail = await response.json().catch(() => null);
			if (signal.aborted) return;
			syncStatus = response.status === 401 || response.status === 409
				? 'locked'
				: detail?.error === 'unconfigured' ? 'local' : 'offline';
		}

		function clearAttempt(attemptId: string) {
			pending = pending.filter((attempt) => attempt.attemptId !== attemptId);
			store(`${current.queuePrefix}${attemptId}`, undefined);
		}

		function updateCache(next: ProgressMap) {
			remote = next;
			store(current.cacheKey, next);
		}

		current.busy = true;
		try {
			const response = await fetch(endpoint, { headers, signal, cache: 'no-store' });
			if (!response.ok) {
				await updateStatus(response);
				return;
			}
			const { progress: saved } = await response.json() as { progress: ProgressMap };
			if (signal.aborted) return;
			updateCache(saved);

			for (const attempt of pending) {
				if (signal.aborted) return;
				const result = await fetch(endpoint, {
					method: 'POST',
					headers: { ...headers, 'content-type': 'application/json' },
					body: JSON.stringify(attempt),
					signal
				});
				if (signal.aborted) return;
				if (result.status === 400) {
					clearAttempt(attempt.attemptId);
					continue;
				}
				if (!result.ok) {
					await updateStatus(result);
					return;
				}
				const { progress: saved } = await result.json() as { progress: QuestionProgress };
				if (signal.aborted) return;
				updateCache({ ...remote, [attempt.questionId]: saved });
				clearAttempt(attempt.attemptId);
			}
			syncStatus = 'synced';
		} catch {
			if (!signal.aborted) syncStatus = 'offline';
		} finally {
			current.busy = false;
			if (!signal.aborted && current.syncAgain) {
				current.syncAgain = false;
				void sync();
			}
		}
	}

	function restore() {
		try {
			remote = JSON.parse(localStorage.getItem(scope.cacheKey) ?? '{}') as ProgressMap;
		} catch {
			remote = {};
		}
		pending = browserQueue(scope.queuePrefix);
		void sync();
	}

	function setAccount(accountId: string | null) {
		if (scope.accountId === accountId) return;
		scope.cancel.abort();
		scope = storageScope(accountId);
		remote = {};
		pending = [];
		syncStatus = 'local';
		if (started) restore();
	}

	function start() {
		started = true;
		restore();
		window.addEventListener('focus', sync);
		window.addEventListener('online', sync);
		return () => {
			started = false;
			scope.cancel.abort();
			scope = storageScope(scope.accountId);
			window.removeEventListener('focus', sync);
			window.removeEventListener('online', sync);
		};
	}

	function recordAttempt(questionId: string, result: AttemptResult) {
		const attempt = { ...result, questionId, attemptId: crypto.randomUUID(), recordedAt: new Date().toISOString() };
		pending = [...pending, attempt];
		store(`${scope.queuePrefix}${attempt.attemptId}`, attempt);
		void sync();
	}

	return {
		get progress() { return progress; },
		get syncStatus() { return syncStatus; },
		start,
		setAccount,
		recordAttempt
	};
}
