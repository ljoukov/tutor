import type { DocumentReference } from '@google-cloud/firestore';
import type { AskStoredTurn, AskThreadSummary } from '#lib/tutor/threads.js';

export function learnerAskScope(learner: DocumentReference, scope: string) {
  return learner.collection('askScopes').doc(Buffer.from(scope).toString('base64url'));
}

export async function readScopeHistory(learner: DocumentReference, scope: string, limits?: { threads: number; turns: number }) {
  let query = learnerAskScope(learner, scope).collection('threads').orderBy('updatedAt', 'desc');
  if (limits) query = query.limit(limits.threads);
  const threads = await query.get();
  return (await Promise.all(threads.docs.map(async (doc) => {
    let query = doc.ref.collection('turns').orderBy('sequence', 'desc');
    if (limits) query = query.limit(limits.turns);
    const turns = await query.get();
    return { thread: doc.data() as AskThreadSummary, turns: turns.docs.map((turn) => turn.data() as AskStoredTurn).reverse() };
  }))).filter(({ turns }) => turns.length > 0);
}
