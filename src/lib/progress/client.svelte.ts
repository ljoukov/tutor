import { resolve } from '$app/paths';
import { addAttempt, type AttemptResult, type PracticeAttempt, type ProgressMap, type QuestionProgress } from './model';

const cacheKey = 'bio-tutor:progress:v1';
const queuePrefix = 'bio-tutor:attempt:v1:';
type SyncStatus = 'local' | 'locked' | 'synced' | 'offline';

function store(key: string, value: unknown) {
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Practice can continue in memory when the browser blocks storage.
	}
}

function browserQueue(): PracticeAttempt[] {
	try {
		const queued: PracticeAttempt[] = [];
		for (let index = 0; index < localStorage.length; index++) {
			const key = localStorage.key(index);
			if (!key?.startsWith(queuePrefix)) continue;
			const attempt = JSON.parse(localStorage.getItem(key) ?? 'null') as PracticeAttempt | null;
			if (attempt?.attemptId && attempt.questionId) queued.push(attempt);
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
	let busy = false;
	let syncAgain = false;
	let progress = $derived.by(() => {
		const combined = { ...remote };
		for (const attempt of pending) {
			combined[attempt.questionId] = addAttempt(combined[attempt.questionId], attempt);
		}
		return combined;
	});

	async function updateStatus(response: Response) {
		const detail = await response.json().catch(() => null);
		syncStatus = response.status === 401 ? 'locked' : detail?.error === 'unconfigured' ? 'local' : 'offline';
	}

	function updateCache(next: ProgressMap) {
		remote = next;
		store(cacheKey, next);
	}

	function clearAttempt(attemptId: string) {
		pending = pending.filter((attempt) => attempt.attemptId !== attemptId);
		store(`${queuePrefix}${attemptId}`, undefined);
	}

	async function sync() {
		if (busy) {
			syncAgain = true;
			return;
		}
		busy = true;
		try {
			const endpoint = resolve('/api/progress');
			const response = await fetch(endpoint, { cache: 'no-store' });
			if (!response.ok) {
				await updateStatus(response);
				return;
			}
			const { progress: saved } = await response.json() as { progress: ProgressMap };
			updateCache(saved);
			for (const attempt of pending) {
				const result = await fetch(endpoint, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(attempt)
				});
				if (result.status === 400) {
					clearAttempt(attempt.attemptId);
					continue;
				}
				if (!result.ok) {
					await updateStatus(result);
					return;
				}
				const { progress: saved } = await result.json() as { progress: QuestionProgress };
				updateCache({ ...remote, [attempt.questionId]: saved });
				clearAttempt(attempt.attemptId);
			}
			syncStatus = 'synced';
		} catch {
			syncStatus = 'offline';
		} finally {
			busy = false;
			if (syncAgain) {
				syncAgain = false;
				void sync();
			}
		}
	}

	function start() {
		try {
			remote = JSON.parse(localStorage.getItem(cacheKey) ?? '{}') as ProgressMap;
		} catch {
			remote = {};
		}
		pending = browserQueue();
		void sync();
		window.addEventListener('focus', sync);
		window.addEventListener('online', sync);
		window.addEventListener('tutor-access-granted', sync);
		return () => {
			window.removeEventListener('focus', sync);
			window.removeEventListener('online', sync);
			window.removeEventListener('tutor-access-granted', sync);
		};
	}

	function recordAttempt(questionId: string, result: AttemptResult) {
		const attempt = { ...result, questionId, attemptId: crypto.randomUUID(), recordedAt: new Date().toISOString() };
		pending = [...pending, attempt];
		store(`${queuePrefix}${attempt.attemptId}`, attempt);
		void sync();
	}

	return {
		get progress() { return progress; },
		get syncStatus() { return syncStatus; },
		start,
		recordAttempt
	};
}
