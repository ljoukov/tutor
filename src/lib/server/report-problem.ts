import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import type { ReportProblem } from '#lib/supervisor/report.js';

export function reportProblem(id: string): ReportProblem | undefined {
  const question = findQuestion(id) ?? findWrittenSubject(id);
  if (!question) return;
  const rating = codingDifficultyRating(id) ?? writtenDifficultyRating(id);
  return {
    id, title: question.title, topic: question.skill,
    rating: rating && { score: rating.score, source: rating.source, difficulty: rating.difficulty }
  };
}
