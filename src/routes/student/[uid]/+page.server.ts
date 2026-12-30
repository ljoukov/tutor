import { logFailure } from '#lib/server/failure-log.js';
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

function missing(stage: string) {
  return (error: unknown) => {
    logFailure(stage, error);
    return null;
  };
}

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
  const progress = readProgress(uid, { repairLegacy: false }).catch(missing('supervisor.progress'));
  return {
    student: detail.student, today: detail.today, date, days,
    progress: Promise.all([progress, openedPaperYears(uid).catch(missing('supervisor.opened')), written])
      .then(([records, opened, answers]) => records && supervisorProgress(records, opened ?? [], answers ?? []))
      .catch(missing('supervisor.overview')),
    paperMarks: readPaperResults(uid, 20),
    written,
    feedback: readStudentFeedback(uid).catch(missing('supervisor.feedback')),
    quality: supervisorCodeQuality(uid, progress).catch(missing('supervisor.quality')),
    analysis: supervisorAnalysis(uid, progress).catch(missing('supervisor.analysis')),
    report: detail.report.catch(missing('supervisor.report'))
  };
};
