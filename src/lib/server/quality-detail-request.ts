import { z } from 'zod';
import { findQuestion } from '#lib/curriculum/index.js';

// Both sites receive identifiers only. The worker reads the code from the saved submission.
export const qualityDetailRequest = z.strictObject({
	uid: z.string().regex(/^[\w-]{1,128}$/u),
	problemId: z.string().max(180).refine((id) => Boolean(findQuestion(id))),
	attemptId: z.string().regex(/^[\w-]{1,180}$/u)
});
