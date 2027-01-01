import { roundTopics } from '#lib/curriculum/round-one/index.js';
import { writtenActions } from '#lib/curriculum/round-one/written-practice.js';
import { reservedExercise } from '#lib/papers/reserve.js';
import type { ProgressMap } from '#lib/progress/model.js';
import { problemFamily, roundProgress } from '#lib/progress/round-one.js';

// Choose a starting level of detail. The student's question takes precedence.
// Only the style leaves this function, never the exercises or private results.
export function askPacing(progress: ProgressMap, subjectId: string | undefined, now: Date,
	reserved: ReadonlySet<number>): 'concrete' | 'balanced' | 'concise' {
	if (subjectId && reservedExercise(subjectId, reserved)) return 'concrete';
	const earlier = Object.fromEntries(Object.entries(progress).filter(([id]) => !reservedExercise(id, reserved)));
	// Exclude the current solve, but preserve its visit. Dropping the visit would
	// incorrectly turn a later replay of the same family into an independent check.
	if (subjectId && Object.hasOwn(earlier, subjectId)) earlier[subjectId] = { ...earlier[subjectId], solved: false };

	const direct = new Set(subjectId ? writtenActions(subjectId) : []);
	const related = new Set<string>();
	if (subjectId) {
		for (const topic of roundTopics) {
			for (const item of topic.techniques) {
				if (item.practice.includes(subjectId)) direct.add(item.id);
				if (direct.has(item.id) || item.steps.includes(subjectId)) related.add(topic.id);
			}
		}
	}

	// Reuse Progress's independent checks and spaced transfer rules. A prerequisite
	// can give context, but cannot demonstrate the technique it prepares for.
	const independent = new Set<string>();
	const familiar = new Set<string>();
	let transferred = 0;
	let relatedCheck = false;
	for (const topic of roundProgress(earlier, now).topics) {
		const nearby = related.has(topic.id);
		if (nearby && topic.solo) relatedCheck = true;
		for (const item of topic.techniques) {
			if (direct.has(item.id) && item.stage === 'transfer') transferred++;
			for (const event of item.evidence) {
				if (event.kind === 'check' || event.kind === 'transfer') independent.add(problemFamily(event.id));
				if (nearby && event.kind === 'practice') familiar.add(problemFamily(event.id));
			}
		}
	}
	// Experience elsewhere supports a shorter introduction, not an assumption
	// that the student already understands the new idea.
	if (direct.size && transferred === direct.size) return 'concise';
	if (relatedCheck || independent.size >= 2 || (independent.size >= 1 && familiar.size >= 2)) return 'balanced';
	return 'concrete';
}
