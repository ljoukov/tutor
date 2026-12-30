import { readWrittenResults } from '#lib/server/written-results.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readPaperResults } from '#lib/server/paper-results.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends('bio:paper-status');
	return {
		writtenResults: locals.user && isFirestoreConfigured() ? readWrittenResults(locals.user.id) : Promise.resolve(null),
		paperResults: locals.user && isFirestoreConfigured()
			? readPaperResults(locals.user.id, 20).then((results) => ({
				papers: results ?? [],
				paperResultsUnavailable: results === null
			}))
			: { papers: [], paperResultsUnavailable: false }
	};
};
