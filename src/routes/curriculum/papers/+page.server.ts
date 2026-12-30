import { redirectLegacyText } from '#lib/server/legacy-text.js';
import { paperNavigation } from '#lib/server/paper-navigation.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	const id = url.searchParams.get('written');
	if (id) redirectLegacyText(url, id, await (await parent()).paperStatus);
	return { paperNavigation };
};
