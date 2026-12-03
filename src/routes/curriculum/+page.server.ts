import type { PageServerLoad } from './$types';
import { redirectLegacyText } from '#lib/server/legacy-text.js';
import { curriculumText } from '#lib/curriculum/text-index.js';

export const load: PageServerLoad = async ({ url, parent }) => {
	const status = await parent();
	const id = url.searchParams.get('written');
	if (id) redirectLegacyText(url, id, status);
	return curriculumText(url.searchParams.get('topic'), status);
};
