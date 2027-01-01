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
import type { AskStoredTurn } from '#lib/tutor/threads.js';
import type { ReplayContent, ReplayEvent, ReplayPage, ReviewAttachment, ReviewProblem } from '#lib/supervisor/replay.js';
import { learnerAskScope, readScopeHistory } from './ask-evidence.js';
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

function resourcesFor(problem: ReviewProblem) {
  return problem.kind === 'coding' ? [problem.id, 'practice:' + problem.id] : ['written:' + problem.id, problem.id];
}

function conversationScope(problem: ReviewProblem) {
  return problem.kind === 'ask' ? 'general' : (problem.kind === 'coding' ? 'exercise/' : 'written/') + problem.id;
}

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

function attachedWork(problem: ReviewProblem, request: AskStoredTurn['request']) {
  const { code, writtenAnswer, runOutput } = request;
  const review = problem.kind === 'coding' ? attachedReview(request.reviewContext) : undefined;
  return code || writtenAnswer || runOutput || review ? { code, writtenAnswer, runOutput, review } : undefined;
}

// Deferred documents still have to belong to this learner and this problem.
// IDs are individual Firestore document names, never paths supplied by the client.
export async function readReplayContent(
  learner: DocumentReference, problem: ReviewProblem, id: string, thread: string | null
): Promise<ReplayContent | null> {
  const validId = /^[a-zA-Z0-9_-]{1,180}$/;
  if (!validId.test(id)) return null;
  if (thread !== null) {
    if (!validId.test(thread) || !id.startsWith('ask-') || !validId.test(id.slice(4))) return null;
    const ref = learnerAskScope(learner, conversationScope(problem)).collection('threads').doc(thread);
    const turn = (await ref.collection('turns').doc(id.slice(4)).get()).data() as AskStoredTurn | undefined;
    return turn ? { attachment: attachedWork(problem, turn.request) } : null;
  }
  if (problem.kind === 'ask') return null;
  if (problem.kind === 'coding' && id.startsWith('saved-') && validId.test(id.slice(6))) {
    const key = id.slice(6);
    const [receipt, work] = await learner.firestore.getAll(learner.collection('attempts').doc(key), learner.collection('submissionCode').doc(key));
    return receipt.get('questionId') === problem.id ? { snapshot: work.data() as WorkSnapshot | undefined } : null;
  }
  if (problem.kind === 'written' && id.startsWith('written-') && validId.test(id.slice(8))) {
    const key = id.slice(8);
    const answer = (await learner.collection('textAttempts').doc(key).get()).data() as TextCompletion | undefined;
    return answer?.questionId === problem.id ? { snapshot: { text: answer.answer } } : null;
  }
  const event = (await learner.collection('activityEvents').doc(id).get()).data() as ActivityEvent | undefined;
  return event?.resource && resourcesFor(problem).includes(event.resource) ? { snapshot: event.snapshot } : null;
}

export async function readProblemReplay(
  learner: DocumentReference, problem: ReviewProblem, selected: string | null
): Promise<ReplayPage> {
  const coding = problem.kind === 'coding';
  const general = problem.kind === 'ask';
  const resources = resourcesFor(problem);
  const [activity, receipts, legacyText, conversations] = await Promise.all([
    general ? null : learner.collection('activityEvents').where('resource', 'in', resources).get(),
    general ? null : learner.collection(coding ? 'attempts' : 'textAttempts').where('questionId', '==', problem.id).get(),
    coding || general ? null : learner.collection('textCompletions').doc(problem.id).get(),
    readScopeHistory(learner, conversationScope(problem))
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
  let selectedAt: number | undefined;
  const allTurns = conversations.flatMap(({ turns }) => turns);
  for (const doc of activity?.docs ?? []) {
    const event = doc.data() as ActivityEvent;
    const { id, at, kind, snapshot, outcome, cases, failedCases } = event;
    if (id === selected) selectedAt = at;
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
      const { text } = turn.request;
      events.push({ id, at: turn.createdAt, label: 'Asked', kind: 'ask', thread, message: text || 'Asked for a hint',
        attachment: attachedWork(problem, turn.request),
        result: turn.status === 'failed' ? 'Reply unavailable' : undefined });
      if (turn.status === 'answered') events.push({
        id: id + '-reply', at: turn.answeredAt ?? turn.createdAt, label: 'Ask replied', kind: 'reply', thread,
        message: turn.reply, replyTiming: turn.answeredAt === undefined ? 'unknown' : undefined
      });
    }
  }
  events.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const target = selected ? events.findIndex(({ id }) => id === (aliases.get(selected) ?? selected)) : -1;
  // An interruption or an Ask-open link has no snapshot of its own. Show the
  // nearest preceding checkpoint instead of silently jumping to the latest day.
  const selection = target >= 0 ? target : selectedAt === undefined ? events.length - 1
    : Math.max(0, events.findLastIndex(event => event.at <= selectedAt!));

  // Keep the scrubber and conversations continuous. Bound the heavy part of the
  // initial response, with first priority given to the selected checkpoint.
  const nearby = events.map((event, index) => ({ event, distance: Math.abs(index - selection) }))
    .sort((a, b) => a.distance - b.distance);
  const saved = nearby.filter(({ event }) => event.id.startsWith('saved-'));
  const initial = saved.slice(0, 16).map(({ event }) => event);
  if (initial.length) {
    const code = await learner.firestore.getAll(...initial.map(({ id }) => learner.collection('submissionCode').doc(id.slice(6))));
    for (const [index, doc] of code.entries()) initial[index].snapshot = doc.data() as WorkSnapshot | undefined;
  }
  for (const { event } of saved.slice(initial.length)) event.deferred = true;
  let budget = 768 * 1024;
  for (const { event } of nearby) {
    const detail = event.snapshot ?? event.attachment;
    if (!detail) continue;
    const size = Buffer.byteLength(JSON.stringify(detail));
    if (size <= budget || event.id === 'written-' + old?.attemptId) {
      budget -= size;
      continue;
    }
    delete event.snapshot;
    delete event.attachment;
    event.deferred = true;
  }
  const firstAcceptedId = events.find((event) => event.acceptedAttemptId)?.acceptedAttemptId;
  return { events, selection, ...(firstAcceptedId && { firstAcceptedId }) };
}
