import { roundTopics } from './index.js';

/** Only known topics and their own techniques can become page context. */
export function roundSelection({ searchParams, hash }: { searchParams: Pick<URLSearchParams, 'get'>; hash: string }) {
	const view = searchParams.get('view');
	const key = view === 'bank' ? 'skill' : view === 'techniques' ? 'focus' : 'topic';
	const id = searchParams.get(key);
	const topic = roundTopics.find(item => item.id === id);
	const technique = key === 'topic' ? topic?.techniques.find(item => hash === '#technique-' + item.id) : undefined;
	return { topic, technique };
}
