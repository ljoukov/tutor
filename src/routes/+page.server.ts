import { supervisorMode } from '#lib/server/supervisor-access.js';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url, depends }) => {
  if (!supervisorMode) return { home: 'learner' as const };
  requireSupervisor(locals.user, url);
  depends('bio:supervisor-roster');
  const students = import('#lib/server/supervisor-reports.js')
    .then(({ supervisorRoster }) => supervisorRoster())
    .catch(() => null);
  return { home: 'supervisor' as const, students };
};
