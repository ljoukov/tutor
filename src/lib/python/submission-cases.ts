import type { PracticeQuestion } from '#lib/curriculum/types.js';

/** Checks and revisions use the same public examples and extra grading cases. */
export function submissionCases({ examples, tests }: Pick<PracticeQuestion, 'examples' | 'tests'>) {
	return [...examples, ...tests.filter(test => !examples.some(example =>
		example.input === test.input && example.output === test.output))];
}
