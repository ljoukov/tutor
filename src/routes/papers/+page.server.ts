import { findQuestion, paperCoverage } from '#lib/curriculum/index.js';

export function load() {
  const related: Record<string, { id: string; title: string }> = {};
  for (const { year, track, parts } of paperCoverage) {
    const code = parts.find((part) => part.kind === 'code');
    const exercise = code?.practiceIds.map(findQuestion).find(Boolean);
    if (exercise) related[`${year}-${track}`] = { id: exercise.id, title: exercise.title };
  }
  return { related };
}
