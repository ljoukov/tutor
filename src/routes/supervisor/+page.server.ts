import { supervisorRoster } from '#lib/server/supervisor-reports.js';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url, depends }) => {
  const date = supervisorDate(locals.user, url);
  depends('bio:supervisor-roster');
  return { students: supervisorRoster(date).catch(() => null), date };
};
