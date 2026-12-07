import { error } from '@sveltejs/kit';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import { supervisorAnalysis } from '#lib/server/supervisor-analysis.js';
import { supervisorReport } from '#lib/server/supervisor-reports.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, params, depends }) => {
  const date = supervisorDate(locals.user, url);
  const days: 7 | 28 = url.searchParams.get('days') === '28' ? 28 : 7;
  depends('bio:supervisor-report');
  depends('bio:supervisor-analysis');
  const detail = await supervisorReport(params.uid, date, days);
  if (!detail) error(404, 'Student not found');
  return { student: detail.student, today: detail.today, date, days, analysis: supervisorAnalysis(detail.student.uid).catch(() => null), report: detail.report.catch(() => null) };
};
