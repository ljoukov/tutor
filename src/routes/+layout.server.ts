import { logFailure } from '#lib/server/failure-log.js';
import { dev } from '$app/env';
import { activePaperSitting, openedPaperYears } from '#lib/server/paper-sittings.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import type { PaperStatus } from '#lib/papers/sitting.js';
import type { LayoutServerLoad } from './$types';

declare const __BIO_BUILD__: { version: string; builtAt: string; commit: string | null };

const clear: PaperStatus = { activePaper: null, paperStatusUnavailable: false };
const unavailable: PaperStatus = { activePaper: null, paperStatusUnavailable: true };

function paperStatus(account: string): PaperStatus | Promise<PaperStatus> {
  if (!isFirestoreConfigured()) {
    if (!dev) logFailure('papers.unconfigured');
    return dev ? clear : unavailable;
  }
  return Promise.all([activePaperSitting(account), openedPaperYears(account).catch((error) => {
    logFailure('papers.opened', error);
    return undefined;
  })]).then(
    ([activePaper, openedYears]) => ({ activePaper, paperStatusUnavailable: false, openedYears }),
    (error) => { logFailure('papers.active', error); return unavailable; }
  );
}

export const load: LayoutServerLoad = ({ locals, setHeaders, depends }) => {
  depends('bio:paper-status');
  setHeaders({ 'cache-control': 'private, no-store' });
  return {
    build: __BIO_BUILD__,
    supervisorMode,
    paperStatus: !supervisorMode && locals.user ? paperStatus(locals.user.id) : clear,
    user: locals.user ?? null,
    authConfigured: Boolean(locals.authConfigured)
  };
};
