import type { DocumentReference } from '@google-cloud/firestore';
import { z } from 'zod';
import type { ActivityEvent } from '#lib/activity/types.js';
import type { WorkSnapshot } from '#lib/activity/work-snapshot.js';
import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
import { findQuestion } from '#lib/curriculum/index.js';
import { findWrittenSubject } from '#lib/curriculum/written.js';
import { textProblemContext } from '#lib/curriculum/text-problems.js';
import type { PracticeAttempt } from '#lib/progress/model.js';
import type { TextCompletion } from '#lib/progress/text-completion.js';
import type { ReplayEvent, ReplayPage, ReviewAttachment, ReviewProblem } from '#lib/supervisor/replay.js';
import { readScopeHistory } from './ask-evidence.js';
import { eventLabels, outcomeLabels } from './supervisor-reports.js';

export const generalAskProblem: ReviewProblem = { id: 'general-ask', kind: 'ask', title: 'General Ask', prompt: '' };

export function reviewProblem(id: string): ReviewProblem | null {
  const coding = findQuestion(id);
  if (coding) {
    const { title, prompt, input, output, constraints, figure } = coding;
    const rating = codingDifficultyRating(id);
    return { id, kind: 'coding', title, rating, prompt, input, output, constraints, figure,
      examples: coding.examples.map(({ input, output }) => ({ input, output })) };
  }
  const written = findWrittenSubject(id);
  if (!written) return null;
  const rating = writtenDifficultyRating(id);
  const context = textProblemContext(written);
  return { id, kind: 'written', title: written.title, rating, prompt: written.prompt,
    rules: context?.rules, partContext: context?.partContext, example: context?.example, diagram: context?.diagram };
}

const pageSize = 120;

const selectedChange = z.object({
  selected: z.literal(true), from: z.int().positive(), to: z.int().positive(),
  explanation: z.string(), before: z.string(), replacement: z.string().optional()
});

// Preserve the excerpt the learner actually sent, even if a later review replaced it.
// The transport is bounded, so a final line may be an incomplete JSON object.
function attachedReview(context?: string): ReviewAttachment | undefined {
  if (!context?.startsWith('Accepted submission. ')) return;
  const [header, ...lines] = context.split('\n');
  const note = header.slice('Accepted submission. '.length).trim();
  const checked = /^The combined revision passed all [1-9]\d* current tests\.$/.test(lines[0]);
  const excerpt = lines[checked ? 1 : 0];
  if (excerpt?.startsWith('{')) {
    try {
      const change = selectedChange.safeParse(JSON.parse(excerpt));
      if (change.success && change.data.from <= change.data.to) {
        const { from, to, explanation, before, replacement } = change.data;
        return { note, selection: { from, to, explanation, before, ...(checked && { replacement }) } };
      }
    } catch { /* Keep the short review when the excerpt was cut off. */ }
  }
  return note ? { note } : undefined;
}

export async function readProblemReplay(
  learner: DocumentReference, problem: ReviewProblem, selected: string | null, requestedPage: number
): Promise<ReplayPage> {
  const coding = problem.kind === 'coding';
  const general = problem.kind === 'ask';
  const resources = coding ? [problem.id, 'practice:' + problem.id] : ['written:' + problem.id, problem.id];
  const [activity, receipts, legacyText, conversations] = await Promise.all([
    general ? null : learner.collection('activityEvents').where('resource', 'in', resources).get(),
    general ? null : learner.collection(coding ? 'attempts' : 'textAttempts').where('questionId', '==', problem.id).get(),
    coding || general ? null : learner.collection('textCompletions').doc(problem.id).get(),
    readScopeHistory(learner, general ? 'general' : (coding ? 'exercise/' : 'written/') + problem.id)
  ]);
  const attempts = (receipts?.docs ?? []).map((doc) => doc.data() as PracticeAttempt | TextCompletion);
  const old = legacyText?.data() as TextCompletion | undefined;
  if (old && !attempts.some((item) => item.attemptId === old.attemptId)) attempts.push(old);

  const events: ReplayEvent[] = [];
  for (const attempt of attempts) {
    const at = Date.parse(attempt.recordedAt);
    if ('kind' in attempt) {
      events.push({ id: 'written-' + attempt.attemptId, at, kind: 'submit', label: 'Checked answer',
        result: attempt.grade?.verdict ?? (attempt.assessment ? 'Self-assessment: ' + attempt.assessment : 'Answer recorded'),
        feedback: attempt.grade?.feedback, snapshot: { text: attempt.answer } });
    } else {
      events.push({ id: 'saved-' + attempt.attemptId, at, kind: 'submit', label: 'Submitted code',
        ...(attempt.passed && { acceptedAttemptId: attempt.attemptId }),
        result: (attempt.passed ? 'Accepted' : 'Not accepted') + ' · ' + attempt.passedCases + '/' + attempt.totalCases + ' tests passed' });
    }
  }
  const aliases = new Map<string, string>();
  const allTurns = conversations.flatMap(({ turns }) => turns);
  for (const doc of activity?.docs ?? []) {
    const event = doc.data() as ActivityEvent;
    const { id, at, kind, snapshot, outcome, cases, failedCases } = event;
    if (kind === 'submit') {
      const saved = attempts.find((attempt) => event.attemptId ? attempt.attemptId === event.attemptId :
        outcome !== 'stopped' && outcome !== 'runner-error' && Math.abs(Date.parse(attempt.recordedAt) - at) < 1500);
      if (saved && !('kind' in saved)) { aliases.set(id, 'saved-' + saved.attemptId); continue; }
    }
    if (kind === 'askTurn' || kind === 'askOpen') {
      // Match old log links to stored messages when the timing is unambiguous.
      const nearby = allTurns.filter((turn) => Math.abs(turn.createdAt - at) < 3000);
      if (kind === 'askTurn' && nearby.length === 1) aliases.set(id, 'ask-' + nearby[0].id);
      continue;
    }
    if (kind !== 'edit' && kind !== 'answerEdit' && kind !== 'run' && kind !== 'submit') continue;
    const result = [outcome && outcomeLabels[outcome],
      cases !== undefined && failedCases !== undefined && (cases - failedCases) + '/' + cases + ' tests passed'].filter(Boolean).join(' · ');
    events.push({ id, at, kind: kind === 'answerEdit' ? 'edit' : kind, label: eventLabels[kind], result, snapshot });
  }
  const orderedThreads = [...conversations].sort((a, b) => a.turns[0].createdAt - b.turns[0].createdAt);
  for (const [index, { thread: record, turns }] of orderedThreads.entries()) {
    const thread = { id: record.id, number: index + 1 };
    for (const turn of turns) {
      const id = 'ask-' + turn.id;
      const { text, code, writtenAnswer, runOutput } = turn.request;
      const review = coding ? attachedReview(turn.request.reviewContext) : undefined;
      events.push({ id, at: turn.createdAt, label: 'Asked', kind: 'ask', thread, message: text || 'Asked for a hint',
        attachment: code || writtenAnswer || runOutput || review ? { code, writtenAnswer, runOutput, review } : undefined,
        result: turn.status === 'failed' ? 'Reply unavailable' : undefined });
      if (turn.status === 'answered') events.push({
        id: id + '-reply', at: turn.answeredAt ?? turn.createdAt, label: 'Ask replied', kind: 'reply', thread,
        message: turn.reply, replyTiming: turn.answeredAt === undefined ? 'unknown' : undefined
      });
    }
  }
  events.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const target = selected ? events.findIndex(({ id }) => id === (aliases.get(selected) ?? selected)) : -1;
  const pages = Math.max(1, Math.ceil(events.length / pageSize));
  const page = target < 0 ? Math.min(requestedPage, pages - 1) : Math.floor((events.length - 1 - target) / pageSize);
  const end = Math.max(0, events.length - page * pageSize);
  const start = Math.max(0, end - pageSize);
  const window = events.slice(start, end);
  const baseline = events.slice(0, start).findLast((event) => event.snapshot || event.id.startsWith('saved-'));
  if (coding) {
    const missingCode = [...window, ...(baseline ? [baseline] : [])].filter(({ id }) => id.startsWith('saved-'));
    if (missingCode.length) {
      const code = await learner.firestore.getAll(...missingCode.map(({ id }) => learner.collection('submissionCode').doc(id.slice(6))));
      for (const [index, doc] of code.entries()) missingCode[index].snapshot = doc.data() as WorkSnapshot | undefined;
    }
  }
  const firstAcceptedId = events.find((event) => event.acceptedAttemptId)?.acceptedAttemptId;
  return { events: window, selection: target < 0 ? window.length - 1 : target - start, page, pages, total: events.length, baseline,
    ...(firstAcceptedId && { firstAcceptedId }) };
}
