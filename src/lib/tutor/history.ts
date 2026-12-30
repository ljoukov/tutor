import type { AskMessageContext, TutorMessage, TutorPracticeRequest } from './protocol.ts';

interface AnsweredTurn {
  request: TutorPracticeRequest;
  reply: string;
  caseLabel?: string;
  qualityReview?: true;
}

/** Only answered turns preceding the new message can become model history. */
export function buildAskHistory(turns: AnsweredTurn[]): { history: TutorMessage[]; previousHint?: string } {
  const recent = turns.slice(-4);
  const lastAttachment = recent.findLastIndex((turn) => Boolean(turn.caseLabel));
  const history: TutorMessage[] = [];
  for (const [index, { request, reply, caseLabel, qualityReview }] of recent.entries()) {
    let context: AskMessageContext | undefined;
    if (caseLabel) {
      // Retain the actual input and code of the last attached test even if the editor has since changed.
      context = { attachedRun: index === lastAttachment
        ? { label: caseLabel, code: request.code, output: request.runOutput }
        : { label: caseLabel }, ...(request.writtenAnswer && { writtenAnswer:request.writtenAnswer }) };
    } else if (request.page) {
      context = { page: request.page, topic: request.topic, ...(request.technique && { technique: request.technique }), year: request.year };
    } else if (request.writtenAnswer) {
      context = { writtenAnswer: request.writtenAnswer };
    }
    history.push({ role: 'user', text: request.text || 'Give me a hint.', ...(context && { context }) });
    history.push({ role: 'assistant', text: reply, ...(qualityReview && { qualityReview }) });
  }
  const lastHint = turns.findLast(({ request }) => request.action === 'hint');
  return { history, ...(lastHint && { previousHint: lastHint.reply.slice(0, 500) }) };
}
