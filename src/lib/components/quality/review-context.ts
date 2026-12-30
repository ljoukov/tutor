import type { QualityDetailState } from '#lib/supervisor/quality-detail.js';
import { sourceLines } from '#lib/supervisor/quality-detail.js';
import { reviewContextLimit } from '#lib/tutor/protocol.js';

/** Only include examples currently visible to this viewer. Put the selected change first. */
export function reviewContext(source: string, state: QualityDetailState, checked: number, selected?: number) {
	const review = state.review;
	const detail = state.detail;
	const lines = sourceLines(source);
	const visible = detail?.changes.filter(change => change.after === null || checked > 0) ?? [];
	const changes = visible.map(change => {
		const { from, to, aspect, after, explanation } = change;
		const code = lines.slice(from - 1, to).join('\n');
		return {
			selected: from === selected, aspect, from, to, explanation,
			...(after !== null && { replacement: after.slice(0, 1900) }),
			before: code.slice(0, 1900)
		};
	}).sort((a, b) => Number(b.selected) - Number(a.selected));
	return [
		'Accepted submission. ' + (review?.note ?? ''),
		...(checked ? ['The combined revision passed all ' + checked + ' current tests.'] : []),
		...changes.map(change => JSON.stringify(change)),
		detail?.strength, detail?.check
	].filter(Boolean).join('\n').slice(0, reviewContextLimit);
}
