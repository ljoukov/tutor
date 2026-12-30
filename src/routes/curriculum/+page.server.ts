import type { PageServerLoad } from './$types';
import { redirectLegacyText } from '#lib/server/legacy-text.js';
import { readWrittenResults } from '#lib/server/written-results.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { curriculumText } from '#lib/curriculum/text-index.js';

export const load: PageServerLoad = async ({ url, parent, locals }) => {
	const id = url.searchParams.get('written');
	const { paperStatus } = await parent();
	if (id) redirectLegacyText(url, id, await paperStatus);

	const selectText = (status: Awaited<typeof paperStatus>) => ({
		textRows: curriculumText(null, status).textRows,
		unavailable: status.paperStatusUnavailable
	});
	const written = paperStatus instanceof Promise
		? paperStatus.then(selectText, () => selectText({ activePaper: null, paperStatusUnavailable: true }))
		: selectText(paperStatus);
	return { written, writtenResults: locals?.user && isFirestoreConfigured()
		? readWrittenResults(locals.user.id) : Promise.resolve(null) };
};
