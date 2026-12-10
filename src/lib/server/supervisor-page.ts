import { error, redirect } from '@sveltejs/kit';
import { isSupervisor, supervisorMode } from './supervisor-access.js';
import type { Learner } from '#lib/auth/types.js';
import { validDate } from '#lib/supervisor/report.js';
import { supervisorSignInFor } from './auth/supervisor.js';

export function requireSupervisor(user: Learner | null, url: URL) {
  if (!supervisorMode) error(404, 'Page not found');
  if (!isSupervisor(user)) redirect(303, supervisorSignInFor(url));
}

export function supervisorDate(user: Learner | null, url: URL) {
  requireSupervisor(user, url);
  const date = url.searchParams.get('date');
  if (date !== null && !validDate(date)) error(400, 'Choose a valid date');
  return date;
}

export function replaySelection(url: URL) {
  const event = url.searchParams.get('event');
  const page = Number(url.searchParams.get('page'));
  return { event, page: Number.isSafeInteger(page) && page >= 0 ? page : 0 };
}
