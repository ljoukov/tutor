import type { PageServerLoad } from './$types';
import { redirectLegacyText } from '#lib/server/legacy-text.js';
import { curriculumText } from '#lib/curriculum/text-index.js';

export const load: PageServerLoad = async ({ url, parent }) => {
	const id = url.searchParams.get('written');
	const topic = url.searchParams.get('topic');
	const { paperStatus } = await parent();
	if (id) redirectLegacyText(url, id, await paperStatus);

	const selectText = (status: Awaited<typeof paperStatus>) => ({
		...curriculumText(topic, status),
		unavailable: status.paperStatusUnavailable
	});
	const written = paperStatus instanceof Promise
		? paperStatus.then(selectText, () => selectText({ activePaper: null, paperStatusUnavailable: true }))
		: selectText(paperStatus);
	return { written };
};
