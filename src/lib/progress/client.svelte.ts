import { reportFailure } from '#lib/diagnostics.js';
import { noteSavedWork } from '#lib/release.js';
import { curriculumVersion } from '#lib/curriculum/round-one/index.js';
import { submissionSnapshotLimit, workSnapshot, type WorkSnapshot } from '#lib/activity/work-snapshot.js';
import { createRecommendations } from './recommendations.svelte.ts';
import { resolve } from '$app/paths';
import { calculateActivity, localDay, submissionXp } from './activity';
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
		streakCreditsKey: key ? `${key}:streak-credits` : null,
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

type QueuedAttempt = PracticeAttempt & { sourceCode?: WorkSnapshot };

function browserQueue(prefix: string): QueuedAttempt[] {
	try {
		const queued: QueuedAttempt[] = [];
		for (let index = 0; index < localStorage.length; index++) {
			const key = localStorage.key(index);
			if (!key?.startsWith(prefix)) continue;
			try {
				const attempt = JSON.parse(localStorage.getItem(key) ?? 'null') as QueuedAttempt | null;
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

function creditDates(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((date): date is string => typeof date === 'string') : [];
}

export function createProgress() {
	let remote = $state.raw<ProgressMap>({});
	let streakCredits = $state.raw<string[]>([]);
	let pending = $state.raw<QueuedAttempt[]>([]);
	let syncStatus = $state<SyncStatus>('local');
	let progressReady = $state(false);
	let hasProgressSnapshot = $state(false);
	let initialSyncFinished = $state(false);
	let now = $state.raw(new Date());
	let lastSubmission = $state.raw<PracticeAttempt | null>(null);
	let scope = storageScope(null);
	let started = false;
	const recommendations = createRecommendations();

	const progress = $derived.by(() => {
		if (syncStatus === 'locked') return {};
		const combined = { ...remote };
		for (const attempt of pending) {
			combined[attempt.questionId] = addAttempt(combined[attempt.questionId], attempt);
		}
		return combined;
	});
	const activity = $derived(calculateActivity(progress, localDay(now), syncStatus === 'locked' ? [] : streakCredits));
	const lastSubmissionXp = $derived(lastSubmission?.passed
		? submissionXp(scope.accountId === null ? progress : remote, lastSubmission, streakCredits) : null);

	function mergeSaved(saved: ProgressMap) {
		now = new Date();
		const next = { ...remote };
		for (const [questionId, record] of Object.entries(saved)) {
			// Firestore attempt totals increase on every distinct event. A slower tab or
			// older GET must not replace an already acknowledged solve with stale data.
			const current = next[questionId];
			const latest = !current || record.attempts >= current.attempts ? record : current;
			const bestQuality = record.bestQuality && record.bestQuality.gems > (current?.bestQuality?.gems ?? 0)
				? record.bestQuality : current?.bestQuality;
			next[questionId] = bestQuality ? { ...latest, bestQuality } : latest;
		}
		remote = next;
		hasProgressSnapshot = true;
	}

	function mergeQueue(queued: QueuedAttempt[]) {
		const known = new Set(pending.map((attempt) => attempt.attemptId));
		const incoming = queued.filter((attempt) => !known.has(attempt.attemptId));
		if (incoming.length) pending = [...pending, ...incoming];
	}

	function storageChanged(event: StorageEvent) {
		if (event.storageArea !== localStorage || !event.key) return;
		try {
			if (event.key === scope.cacheKey && event.newValue) {
				mergeSaved(JSON.parse(event.newValue));
			} else if (event.key === scope.streakCreditsKey) {
				streakCredits = creditDates(JSON.parse(event.newValue ?? 'null'));
			} else if (event.key.startsWith(scope.queuePrefix)) {
				if (event.newValue) mergeQueue([JSON.parse(event.newValue)]);
				else pending = pending.filter((attempt) => scope.queuePrefix + attempt.attemptId !== event.key);
			}
		} catch {
			// Ignore malformed browser records.
		}
	}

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

		async function updateStatus(response: Response, questionId?: string) {
			const detail = await response.json().catch(() => null);
			if (signal.aborted) return;
			if (questionId && detail?.error === 'analysis_pending' && detail.progress) {
				updateCache({ ...remote, [questionId]: detail.progress });
				noteSavedWork('submission');
			}
			syncStatus = response.status === 401 || response.status === 409
				? 'locked'
				: detail?.error === 'unconfigured' ? 'local' : 'offline';
		}

		function clearAttempt(attemptId: string) {
			pending = pending.filter((attempt) => attempt.attemptId !== attemptId);
			store(`${current.queuePrefix}${attemptId}`, undefined);
		}

		function updateCache(next: ProgressMap) {
			mergeSaved(next);
			store(current.cacheKey, remote);
		}

		current.busy = true;
		try {
			const response = await fetch(endpoint, { headers, signal, cache: 'no-store' });
			if (!response.ok) {
				await updateStatus(response);
				return;
			}
			const { progress: saved, streakCredits: credits } = await response.json() as { progress: ProgressMap; streakCredits?: string[] };
			if (signal.aborted) return;
			streakCredits = creditDates(credits);
			if (current.streakCreditsKey) store(current.streakCreditsKey, streakCredits.length ? streakCredits : undefined);
			updateCache(saved);
			progressReady = true;
			initialSyncFinished = true;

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
					await updateStatus(result, attempt.questionId);
					return;
				}
				const { progress: saved } = await result.json() as { progress: QuestionProgress };
				if (signal.aborted) return;
				updateCache({ ...remote, [attempt.questionId]: saved });
				clearAttempt(attempt.attemptId);
				recommendations.refresh(attempt.attemptId);
				noteSavedWork('submission');
			}
			syncStatus = 'synced';
		} catch {
			if (!signal.aborted) {
				syncStatus = 'offline';
				if (navigator.onLine) reportFailure('progress.sync');
			}
		} finally {
			current.busy = false;
			if (!signal.aborted) {
				progressReady = true;
				initialSyncFinished = true;
			}
			if (!signal.aborted && current.syncAgain) {
				current.syncAgain = false;
				void sync();
			}
		}
	}

	function restore() {
		try {
			const cached = localStorage.getItem(scope.cacheKey);
			const saved = JSON.parse(cached ?? 'null') as ProgressMap | null;
			const valid = saved !== null && typeof saved === 'object' && !Array.isArray(saved);
			hasProgressSnapshot = valid;
			remote = valid ? saved : {};
		} catch {
			remote = {};
			hasProgressSnapshot = false;
		}
		try {
			const cached = scope.streakCreditsKey ? localStorage.getItem(scope.streakCreditsKey) : null;
			streakCredits = creditDates(JSON.parse(cached ?? 'null'));
		} catch {
			streakCredits = [];
		}
		progressReady = hasProgressSnapshot || scope.accountId === null;
		pending = browserQueue(scope.queuePrefix);
		void sync();
	}

	function setAccount(accountId: string | null) {
		if (scope.accountId === accountId) return;
		scope.cancel.abort();
		scope = storageScope(accountId);
		remote = {};
		streakCredits = [];
		pending = [];
		lastSubmission = null;
		syncStatus = 'local';
		progressReady = false;
		hasProgressSnapshot = false;
		initialSyncFinished = false;
		if (started) { recommendations.setAccount(accountId); restore(); }
	}

	function start() {
		started = true;
		recommendations.setAccount(scope.accountId);
		restore();
		let midnightTimer: number;
		function updateDay() {
			window.clearTimeout(midnightTimer);
			now = new Date();
			const next = new Date(now);
			next.setHours(24, 0, 0, 0);
			midnightTimer = window.setTimeout(updateDay, next.getTime() - now.getTime());
		}
		function onFocus() {
			recommendations.refresh();
			updateDay();
			void sync();
		}
		updateDay();
		window.addEventListener('focus', onFocus);
		window.addEventListener('online', onFocus);
		window.addEventListener('storage', storageChanged);
		return () => {
			started = false;
			recommendations.setAccount(null);
			scope.cancel.abort();
			scope = storageScope(scope.accountId);
			window.clearTimeout(midnightTimer);
			window.removeEventListener('focus', onFocus);
			window.removeEventListener('online', onFocus);
			window.removeEventListener('storage', storageChanged);
		};
	}

	function recordAttempt(questionId: string, result: AttemptResult, code?: string, problemSnapshot?: string) {
		now = new Date();
		mergeQueue(browserQueue(scope.queuePrefix));
		const attempt = {
			...result, curriculum: curriculumVersion, questionId, attemptId: crypto.randomUUID(), recordedAt: now.toISOString(),
			utcOffsetMinutes: -now.getTimezoneOffset(), ...(problemSnapshot && { problemSnapshot })
		};
		lastSubmission = attempt;
		const queued = code === undefined ? attempt : { ...attempt, sourceCode: workSnapshot(code, submissionSnapshotLimit) };
		pending = [...pending, queued];
		store(`${scope.queuePrefix}${attempt.attemptId}`, queued);
		void sync();
	}

	return {
		get now() { return now; },
		get progress() { return progress; },
		// Links to saved work must never target a queued, unacknowledged submission.
		get savedProgress() { return syncStatus === 'locked' ? {} : remote; },
		get progressReady() { return progressReady; },
		get hasPendingAttempts() { return pending.length > 0; },
		get activityStatus() {
			if (!initialSyncFinished) return 'loading';
			return hasProgressSnapshot && syncStatus !== 'locked' ? 'ready' : 'unavailable';
		},
		get activity() { return activity; },
		get recommendation() { return recommendations.current; },
		get recentDraft() { return recommendations.recentDraft; },
		refreshRecommendation: recommendations.refresh,
		refreshProgress: sync,
		get lastSubmission() { return lastSubmission; },
		get lastSubmissionXp() { return lastSubmissionXp; },
		get syncStatus() { return syncStatus; },
		start,
		setAccount,
		recordAttempt
	};
}
