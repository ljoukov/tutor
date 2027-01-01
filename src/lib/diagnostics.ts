export const failureStages = [
	'quality.network', 'quality.timeout', 'quality.revision', 'quality.runtime', 'quality.stream',
	'page.load', 'python.runtime', 'progress.sync',
	'ask.readTimeout', 'ask.streamTimeout', 'ask.send', 'ask.interrupted'
] as const;
type Stage = (typeof failureStages)[number];
export const maxFailureDuration = 600_000;
const sent = new Map<Stage, number>();

/** Best effort. Never send an error, URL, ID, or the caller's original object. */
export function reportFailure(stage: Stage, fields: { status?: number; elapsedMs?: number } = {}): void {
	if (typeof window === 'undefined' || !failureStages.includes(stage)) return;
	const now = Date.now();
	if ((sent.get(stage) ?? 0) > now) return;
	sent.set(stage, now + 60_000);
	try {
		const { status, elapsedMs } = fields;
		const body = JSON.stringify({
			stage,
			status: typeof status === 'number' && Number.isInteger(status) && status >= 400 && status < 600 ? status : undefined,
			elapsedMs: typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) && elapsedMs >= 0
				? Math.min(maxFailureDuration, Math.round(elapsedMs)) : undefined
		});
		void fetch('/api/diagnostics', {
			method: 'POST', mode: 'same-origin', credentials: 'same-origin', redirect: 'error',
			referrerPolicy: 'origin', keepalive: true, signal: AbortSignal.timeout(5000),
			headers: { 'content-type': 'application/json' }, body
		}).catch(() => {});
	} catch { /* A failure here must never start another report. */ }
}
