import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { readPaperResults } from '#lib/server/paper-results.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends('bio:paper-status');
	return {
		paperResults: locals.user && isFirestoreConfigured()
			? readPaperResults(locals.user.id).then((results) => ({
				papers: results?.map(({ id, year, endedAt, score, maximum }) => ({ id, year, endedAt, score, maximum })) ?? [],
				paperResultsUnavailable: results === null
			}))
			: { papers: [], paperResultsUnavailable: false }
	};
};
