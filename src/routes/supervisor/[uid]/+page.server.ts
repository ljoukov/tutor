import { redirect } from '@sveltejs/kit';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
  supervisorDate(locals.user, url);
  redirect(308, '/student/' + encodeURIComponent(params.uid) + url.search);
};
