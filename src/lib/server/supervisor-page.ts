import { error, redirect } from '@sveltejs/kit';
import { isSupervisor, supervisorMode } from './supervisor-access.js';
import type { Learner } from '#lib/auth/types.js';
import { validDate } from '#lib/supervisor/report.js';

export function supervisorDate(user: Learner | null, url: URL) {
  if (!supervisorMode) error(404, 'Page not found');
  if (!isSupervisor(user)) redirect(303, '/supervisor/sign-in?' + new URLSearchParams({next:url.pathname+url.search}));
  const date = url.searchParams.get('date');
  if (date !== null && !validDate(date)) error(400, 'Choose a valid date');
  return date;
}
