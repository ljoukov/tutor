import { error, redirect } from '@sveltejs/kit';
import { isSupervisor, supervisorMode } from '#lib/server/supervisor-access.js';
import { supervisorReturnTo } from '#lib/server/auth/supervisor.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  if (!supervisorMode) error(404);
  const target = supervisorReturnTo(url.searchParams.get('next'), url.origin);
  if (isSupervisor(locals.user)) redirect(303, target);
  return { signIn:'/auth/start?' + new URLSearchParams({ returnTo:target }), denied:url.searchParams.has('denied') };
};
