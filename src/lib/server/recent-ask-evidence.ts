import type { AskStoredTurn } from '#lib/tutor/threads.js';
import type { RecommendationConversation } from '#lib/progress/recommendation.js';
import { getFirestore, learnerDocument } from './firestore.js';

const initialThread = '00000000-0000-4000-8000-000000000000';

export async function recentAskEvidence(account: string, questionId: string): Promise<RecommendationConversation[]> {
	const learner = learnerDocument(getFirestore(), account);
	const index = await learner.collection('askActivity').doc('recent').get();
	const activity = (index.get('scopes') ?? []) as { scope: string; threadId: string }[];
	const scopes = [...new Set(['exercise/' + questionId, 'general', ...activity.map((entry) => entry.scope)])].slice(0, 6);
	const conversations = await Promise.all(scopes.map(async (scope) => {
		const ref = learner.collection('askScopes').doc(Buffer.from(scope).toString('base64url'));
		const recentThread = activity.find((entry) => entry.scope === scope)?.threadId;
		const threadId = recentThread ?? (await ref.get()).get('activeId') ?? initialThread;
		const docs = await ref.collection('threads').doc(threadId).collection('turns').orderBy('sequence', 'desc').limit(8).get();
		const turns = docs.docs.map((doc) => doc.data() as AskStoredTurn)
			.filter((turn) => turn.status === 'answered').slice(0, 3).reverse().map(({ request, reply }) => ({
				question: (request.text || 'Hint').slice(0, 500), reply: reply.slice(0, 400),
				...(request.code && { code: request.code.slice(0, 650) }),
				...(request.runOutput && { runOutput: request.runOutput.slice(0, 400) }),
				...(request.writtenAnswer && { writtenAnswer: request.writtenAnswer.slice(0, 400) })
			}));
		return { scope, turns };
	}));
	return conversations.filter(({ turns }) => turns.length);
}
