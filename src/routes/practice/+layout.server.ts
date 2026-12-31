import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readWrittenResults } from '#lib/server/written-results.js';
import type { LayoutServerLoad } from './$types';

// Stream once on entering practice. A programming submission can complete a
// topic trophy alongside earlier written work. Don't hold up the editor for it.
export const load: LayoutServerLoad = ({ locals }) => ({
  writtenResults: locals.user && isFirestoreConfigured()
    ? readWrittenResults(locals.user.id)
    : Promise.resolve(null)
});
