import { supervisorRoster } from '#lib/server/supervisor-reports.js';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url, depends }) => {
  requireSupervisor(locals.user, url);
  depends('bio:supervisor-roster');
  return { students: supervisorRoster().catch(() => null) };
};
