import type { RecommendationConversation } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';
import { readScopeHistory } from './ask-evidence.js';

export async function recentAskEvidence(account: string, currentScope: string): Promise<RecommendationConversation[]> {
  const learner = learnerDocument(getFirestore(), account);
  const index = await learner.collection('askActivity').doc('recent').get();
  const activity = (index.get('scopes') ?? []) as { scope: string }[];
  const scopes = [...new Set([currentScope, 'general', ...activity.map((entry) => entry.scope)])].slice(0, 10);
  const conversations = await Promise.all(scopes.map(async (scope) => {
    const history = await readScopeHistory(learner, scope, { threads: 2, turns: 8 });
    return history.map(({ turns }) => ({
      scope, turns: turns.filter((turn) => turn.status === 'answered').map(({ request, reply, id, createdAt }) => ({
        turnId: id, createdAt, question: (request.text || 'Hint').slice(0, 550), reply: reply.slice(0, 450),
        ...(request.code && { code: request.code.slice(0, 900) }),
        ...(request.runOutput && { runOutput: request.runOutput.slice(0, 450) }),
        ...(request.writtenAnswer && { writtenAnswer: request.writtenAnswer.slice(0, 450) })
      }))
    }));
  }));
  return conversations.flat().filter(({ turns }) => turns.length);
}
