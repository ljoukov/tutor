import type { QualityDetailState } from './quality-detail.js';

export const reviewStreamType = 'application/x-ndjson';
export const retryRevisionHeader = 'x-bio-retry-revision';

export const reviewStages = {
	loading: 'Opening the saved submission',
	assessment: 'Checking the four ratings',
	planning: 'Comparing the code with the problem',
	strength: 'Writing up what works',
	edits: 'Preparing code examples',
	trace: 'Preparing an example to trace',
	validate: 'Matching examples to the submitted lines',
	repair: 'Rechecking the proposed changes',
	save: 'Saving the review'
};
export type ReviewStage = keyof typeof reviewStages;
export type StageReporter = (stage: ReviewStage) => void;
export type ReviewEvent =
	| { stage: ReviewStage }
	| { result: QualityDetailState }
	| { error: 'unavailable' | 'paper_active' | 'not_found' };

export async function readReview(response: Response, show: StageReporter): Promise<QualityDetailState> {
	if (response.headers.get('content-type')?.split(';')[0] !== reviewStreamType) return response.json();
	if (!response.body) throw new Error('Missing review stream');
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (true) {
			const { done, value } = await reader.read();
			buffer += decoder.decode(value, { stream: !done });
			const lines = buffer.split('\n');
			buffer = lines.pop()!;
			for (const line of lines) {
				if (!line.trim()) continue;
				const event = JSON.parse(line) as ReviewEvent;
				if ('result' in event) return event.result;
				if ('error' in event) throw new Error('Review unavailable');
				if (Object.hasOwn(reviewStages, event.stage)) show(event.stage);
			}
			if (done || buffer.length > 1_000_000) throw new Error('Incomplete review stream');
		}
	} finally {
		void reader.cancel().catch(() => undefined);
		reader.releaseLock();
	}
}
