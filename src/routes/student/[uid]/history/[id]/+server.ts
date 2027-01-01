import { json } from '@sveltejs/kit';
import { logFailure } from '#lib/server/failure-log.js';
import { requireSupervisor } from '#lib/server/supervisor-page.js';
import { supervisorStudent } from '#lib/server/supervisor-reports.js';
import { generalAskProblem, readReplayContent, reviewProblem } from '#lib/server/supervisor-replay.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'private, no-store' };
const missing = () => json({ error: 'not_found' }, { status: 404, headers });

export const GET: RequestHandler = async ({ locals, url, params }) => {
  requireSupervisor(locals.user, url);
  const problem = params.id === generalAskProblem.id ? generalAskProblem : reviewProblem(params.id);
  const id = url.searchParams.get('event');
  if (!problem || !id) return missing();
  try {
    const profile = await supervisorStudent(params.uid);
    if (!profile) return missing();
    const content = await readReplayContent(profile.ref, problem, id, url.searchParams.get('thread'));
    if (!content) return missing();
    if (url.searchParams.has('thread')) {
      if (!content.attachment) return missing();
    } else if (typeof content.snapshot?.text !== 'string') return missing();
    return json(content, { headers });
  } catch (error) {
    logFailure('supervisor.history', error);
    return json({ error: 'unavailable' }, { status: 503, headers });
  }
};
