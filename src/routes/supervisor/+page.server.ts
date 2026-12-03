import { supervisorRoster } from '#lib/server/supervisor-reports.js';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const date = supervisorDate(locals.user, url);
  return { students: await supervisorRoster(date), date };
};
