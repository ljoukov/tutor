import { fail } from '@sveltejs/kit';
import { getVercelOidcToken } from '@vercel/oidc';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import { readFeedbackDashboard } from '#lib/server/supervisor-feedback.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url, depends }) => {
	requireSupervisor(locals.user, url);
	const requestedPage = Number(url.searchParams.get('page'));
	const id = url.searchParams.get('theme');
	const theme = id && /^[a-f0-9-]{36}$/u.test(id) ? id : null;
	const page = Number.isSafeInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0;
	depends('bio:feedback');
	return { theme, requestPage: page, dashboard: readFeedbackDashboard(page, theme).catch(() => null) };
};

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		requireSupervisor(locals.user, url);
		if (request.headers.get('origin') !== url.origin) return fail(403, { message: 'Open the supervisor site and try again.' });
		try {
			const token = await getVercelOidcToken();
			const result = await fetch('https://bio.eviworld.com/api/feedback/summarize', {
				method: 'POST', headers: { authorization: 'Bearer ' + token },
				redirect: 'error', signal: AbortSignal.timeout(12_000)
			});
			if (result.ok) {
				const { status } = await result.json();
				return { queued: status === 'queued' || status === 'running', message: status === 'empty' ? 'All reports are already summarized.' : 'Summary requested.' };
			}
		} catch {
			// Worker details and credentials stay server-side.
		}
		return fail(503, { message: 'Could not start the summary. Try again.' });
	}
};
