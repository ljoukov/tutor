import { dev } from '$app/env';
import { activePaperSitting } from '#lib/server/paper-sittings.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import { registerActivityLearner } from '#lib/server/activity-store.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, setHeaders, depends }) => {
  depends('bio:paper-status');
  setHeaders({ 'cache-control': 'private, no-store' });
  if (supervisorMode) return { supervisorMode: true, activePaper: null, paperStatusUnavailable: false, user: locals.user, authConfigured: locals.authConfigured };
  if (locals.user) await registerActivityLearner(locals.user).catch(() => undefined);
  let activePaper = null;
  let paperStatusUnavailable = false;
  if (locals.user) {
    if (isFirestoreConfigured()) {
      try { activePaper = await activePaperSitting(locals.user.id); }
      catch { paperStatusUnavailable = true; }
    } else {
      // Local development without Firestore cannot create a timed sitting.
      paperStatusUnavailable = !dev;
    }
  }
  return { supervisorMode: false, activePaper, paperStatusUnavailable, user: locals.user ?? null, authConfigured: Boolean(locals.authConfigured) };
};
