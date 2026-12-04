import { findQuestion } from '#lib/curriculum/index.js';
import { paperCoverage } from '#lib/curriculum/coverage/index.js';
import { redirectLegacyText } from '#lib/server/legacy-text.js';
import type { PageServerLoad } from './$types';

const related: Record<string, { id: string; title: string }> = {};
const writtenParts: Record<string, string[]> = {};
for (const { year, track, parts } of paperCoverage) {
  const key = `${year}-${track}`;
  const code = parts.find((part) => part.kind === 'code');
  const exercise = code?.practiceIds.map(findQuestion).find(Boolean);
  if (exercise) related[key] = { id: exercise.id, title: exercise.title };
  writtenParts[key] = parts.filter((part) => part.kind === 'written').map((part) => part.part);
}

export const load: PageServerLoad = async ({ url, parent }) => {
  const id = url.searchParams.get('written');
  if (id) redirectLegacyText(url, id, await (await parent()).paperStatus);
  return { related, writtenParts };
};
