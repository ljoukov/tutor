import { redirect } from '@sveltejs/kit';
import { learnerReturnTo } from '#lib/server/auth/response.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  const returnTo = learnerReturnTo(url.searchParams.get('returnTo'), url.origin);
  if (locals.user) redirect(303, returnTo);
  return { signInHref: '/auth/start?' + new URLSearchParams({ returnTo }) };
};
