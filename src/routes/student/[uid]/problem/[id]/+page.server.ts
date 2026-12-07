import { error } from '@sveltejs/kit';
import { replaySelection, supervisorDate } from '#lib/server/supervisor-page.js';
import { supervisorStudent } from '#lib/server/supervisor-reports.js';
import { readProblemReplay, reviewProblem } from '#lib/server/supervisor-replay.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url, depends }) => {
  const date = supervisorDate(locals.user, url);
  const problem = reviewProblem(params.id);
  if (!problem) error(404, 'Problem not found');
  const profile = await supervisorStudent(params.uid);
  if (!profile) error(404, 'Student not found');
  const { event, page } = replaySelection(url);
  depends('bio:supervisor-replay');
  return { problem, student: profile.student, date,
    replay: readProblemReplay(profile.ref, problem, event, page).catch(() => null) };
};
