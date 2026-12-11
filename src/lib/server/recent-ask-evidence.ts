import type { RecommendationConversation } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { readScopeHistory } from './ask-evidence.js';

export async function recentAskEvidence(account: string, currentScope: string): Promise<RecommendationConversation[]> {
  const learner = learnerDocument(getFirestore(), account);
  const index = await learner.collection('askActivity').doc('recent').get();
  const activity = (index.get('scopes') ?? []) as { scope: string }[];
  const scopes = [...new Set([currentScope, 'general', ...activity.map((entry) => entry.scope)])].slice(0, 12);
  const conversations = await Promise.all(scopes.map(async (scope) => {
    const history = await readScopeHistory(learner, scope, { threads: 3, turns: 12 });
    return history.map(({ turns }) => ({
      scope, turns: turns.filter((turn) => turn.status === 'answered' && !turn.notice).map(({ request, reply, id, createdAt, qualityReview }) => ({
        turnId: id, createdAt, question: (request.text || 'Hint').slice(0, 2000), reply: reply.slice(0, 1200),
        ...(qualityReview && { qualityReview }),
        ...(request.code && { code: request.code.slice(0, 3000) }),
        ...(request.runOutput && { runOutput: request.runOutput.slice(0, 1200) }),
        ...(request.writtenAnswer && { writtenAnswer: request.writtenAnswer.slice(0, 1200) })
      }))
    }));
  }));
  return conversations.flat().filter(({ turns }) => turns.length);
}
