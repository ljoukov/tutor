import { error } from '@sveltejs/kit';
import { readWrittenResults } from '#lib/server/written-results.js';
import { openedPaperYears } from '#lib/server/paper-sittings.js';
import { readPaperResults } from '#lib/server/paper-results.js';
import { readProgress } from '#lib/server/progress-store.js';
import { supervisorDate } from '#lib/server/supervisor-page.js';
import { readStudentFeedback } from '#lib/server/supervisor-feedback.js';
import { supervisorCodeQuality } from '#lib/server/supervisor-code-quality.js';
import { supervisorAnalysis } from '#lib/server/supervisor-analysis.js';
import { supervisorProgress, supervisorReport } from '#lib/server/supervisor-reports.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, params, depends }) => {
  const date = supervisorDate(locals.user, url);
  const days: 7 | 28 = url.searchParams.get('days') === '28' ? 28 : 7;
  depends('bio:supervisor-report');
  depends('bio:supervisor-analysis');
  depends('bio:supervisor-progress');
  depends('bio:student-feedback');
  const detail = await supervisorReport(params.uid, date, days);
  if (!detail) error(404, 'Student not found');
  const uid = detail.student.uid;
  const written = readWrittenResults(uid);
  const progress = readProgress(uid, { repairLegacy: false }).catch(() => null);
  return {
    student: detail.student, today: detail.today, date, days,
    progress: Promise.all([progress, openedPaperYears(uid).catch(() => []), written])
      .then(([records, opened, answers]) => records && supervisorProgress(records, opened, answers ?? [])),
    paperMarks: readPaperResults(uid, 20),
    written,
    feedback: readStudentFeedback(uid).catch(() => null),
    quality: supervisorCodeQuality(uid, progress).catch(() => null),
    analysis: supervisorAnalysis(uid, progress).catch(() => null),
    report: detail.report.catch(() => null)
  };
};
