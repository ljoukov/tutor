import { error } from '@sveltejs/kit';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import { supervisorReport } from '#lib/server/supervisor-reports.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, params }) => {
  const date = supervisorDate(locals.user, url);
  const report = await supervisorReport(params.uid, date, url.searchParams.get('days') === '28' ? 28 : 7);
  if (!report) error(404, 'Student not found');
  return { report };
};
