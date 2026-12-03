import { error, redirect } from '@sveltejs/kit';
import { findWrittenSubject, type WrittenSubject } from '#lib/curriculum/written.js';
import { writtenPaperYear } from '#lib/tutor/written-location.js';
import type { ActivePaper } from '#lib/papers/sitting.js';

export function selectedWritten(id: string | null, status: { activePaper: ActivePaper | null; paperStatusUnavailable: boolean }) {
	const year = writtenPaperYear(id);
	if (year !== undefined) {
		if (status.paperStatusUnavailable) error(503, 'Could not check your timed paper. Try again.');
		if (status.activePaper?.year === year) redirect(303, `/curriculum/papers/sit/${year}`);
	}
	return findWrittenSubject(id) ?? null;
}

export function studentTextProblem({ id, kind, title, skill, prompt, source, marks, relatedId, relatedLabel }: WrittenSubject) {
	return { id, kind, title, skill, prompt, source, marks, relatedId, relatedLabel };
}
