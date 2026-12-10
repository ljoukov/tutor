import type { DocumentReference } from '@google-cloud/firestore';
import { localDay } from '#lib/progress/activity.js';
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

/** Read enough metadata to place saved Ask questions on their device-local day. */
export async function readAskTimelineDay(learner: DocumentReference, day: string, observedOffset: number) {
  const start = Date.parse(day + 'T00:00:00Z');
  const offsetLimit = 14 * 60;
  const earliest = start - offsetLimit * 60_000;
  const latest = start + 86_400_000 + offsetLimit * 60_000;
  // An initial Ask thread can exist even when its parent scope has no document data.
  const scopes = await learner.collection('askScopes').listDocuments();
  return (await Promise.all(scopes.map(async (ref) => {
    const scope = Buffer.from(ref.id, 'base64url').toString();
    if (!/^(?:general|(?:exercise|written)\/[a-z0-9-]{1,180})$/u.test(scope)) return [];
    const threads = await ref.collection('threads').where('updatedAt', '>=', earliest).select().get();
    return (await Promise.all(threads.docs.map(async (thread) => {
      const turns = await thread.ref.collection('turns').where('createdAt', '>=', earliest).where('createdAt', '<', latest)
        .select('createdAt', 'request.utcOffsetMinutes').get();
      return turns.docs.flatMap((turn) => {
        const at = turn.get('createdAt') as number;
        const offset = (turn.get('request.utcOffsetMinutes') as number | undefined) ?? observedOffset;
        return Number.isFinite(at) && Number.isInteger(offset) && Math.abs(offset) <= offsetLimit && localDay(new Date(at), offset) === day
          ? [{ id: turn.id, at, offset, scope }] : [];
      });
    }))).flat();
  }))).flat();
}
