import type { QualityDetailState } from '#lib/supervisor/quality-detail.js';
import { reviewStreamType, type ReviewEvent, type StageReporter } from '#lib/supervisor/review-stream.js';
import { logFailure } from './failure-log.js';

export const streamHeaders = {
	'content-type': reviewStreamType, 'cache-control': 'private, no-store',
	'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no'
};

// The review is cached even if the page closes. Only stage names leave the
// worker before validation and the final timed-paper check have completed.
export function streamReview(run: (show: StageReporter) => Promise<QualityDetailState | null>,
	locked?: () => Promise<boolean>) {
	const encoder = new TextEncoder();
	let cancelled = false;
	const body = new ReadableStream<Uint8Array>({
		async start(controller) {
			const send = (message: ReviewEvent) => {
				if (!cancelled) controller.enqueue(encoder.encode(JSON.stringify(message) + '\n'));
			};
			const started = Date.now();
			try {
				send({ stage: 'loading' });
				const result = await run(stage => send({ stage }));
				if (locked && await locked()) send({ error: 'paper_active' });
				else send(result ? { result } : { error: 'not_found' });
			} catch (error) {
				logFailure('quality.stream', error, { elapsedMs: Date.now() - started });
				send({ error: 'unavailable' });
			} finally {
				if (!cancelled) controller.close();
			}
		},
		cancel() { cancelled = true; }
	});
	return new Response(body, { headers: streamHeaders });
}
