import { randomUUID } from 'node:crypto';
import type { DocumentSnapshot } from '@google-cloud/firestore';
import type { TutorPracticeRequest } from '#lib/tutor/protocol.js';
import type { AskStoredTurn, AskThreadSummary, AskThreadView } from '#lib/tutor/threads.js';
import { buildAskHistory } from '#lib/tutor/history.js';
import { getFirestore, learnerDocument } from './firestore.js';

// Each scope has a stable empty starting point, even when two devices first open it together.
const initialThread = '00000000-0000-4000-8000-000000000000';
const turnPageSize = 32;
const threadPageSize = 24;
const leaseDuration = 45_000;

interface StoredThread extends AskThreadSummary {
	pendingId: string | null;
	pendingUntil: number;
}

interface TurnRecord extends AskStoredTurn {
	lease: string | null;
	leaseUntil: number;
}

export class AskStoreError extends Error {
	readonly status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

function scopeRef(account: string, scope: string) {
	return learnerDocument(getFirestore(), account).collection('askScopes').doc(Buffer.from(scope).toString('base64url'));
}

function activeThread(scope: DocumentSnapshot) {
	return (scope.get('activeId') as string | undefined) ?? initialThread;
}

// A different device may select an older thread while this tab still has an unsent draft.
function reservedThreads(scope: DocumentSnapshot): string[] {
	return scope.get('emptyThreads') ?? [];
}

function publicTurn(doc: DocumentSnapshot): AskStoredTurn {
	const { lease: _lease, leaseUntil, ...turn } = doc.data() as TurnRecord;
	// An interrupted server invocation may have disappeared before recording its failure.
	if (turn.status === 'pending' && leaseUntil <= Date.now()) turn.status = 'failed';
	return turn;
}

function summary(doc: DocumentSnapshot): AskThreadSummary {
	const { title, updatedAt, turnCount } = doc.data() as StoredThread;
	return { id: doc.id, title, updatedAt, turnCount };
}

interface ThreadPage {
	threadId?: string;
	beforeTurn?: number;
	beforeThread?: string;
}

export async function readThreadView(account: string, scope: string, page: ThreadPage = {}): Promise<AskThreadView> {
	const ref = scopeRef(account, scope);
	const threads = ref.collection('threads');
	return getFirestore().runTransaction(async (tx) => {
		const state = await tx.get(ref);
		const activeId = activeThread(state);
		const threadId = page.threadId ?? activeId;
		const thread = threads.doc(threadId);
		if (threadId !== activeId && !reservedThreads(state).includes(threadId) && !(await tx.get(thread)).exists) throw new AskStoreError(404, 'Conversation not found.');

		let recent = threads.orderBy('updatedAt', 'desc');
		if (page.beforeThread) {
			const cursor = await tx.get(threads.doc(page.beforeThread));
			if (!cursor.exists) throw new AskStoreError(400, 'Unknown history position.');
			recent = recent.startAfter(cursor);
		}
		let messages = thread.collection('turns').orderBy('sequence', 'desc');
		if (page.beforeTurn !== undefined) messages = messages.startAfter(page.beforeTurn);
		const [historyPage, messagePage] = await Promise.all([
			tx.get(recent.limit(threadPageSize + 1)), tx.get(messages.limit(turnPageSize + 1))
		]);
		const history = historyPage.docs.slice(0, threadPageSize).map(summary);
		const turns = messagePage.docs.slice(0, turnPageSize).reverse().map(publicTurn);
		return {
			activeId, threadId, turns, threads: history,
			beforeTurn: messagePage.size > turnPageSize ? turns[0].sequence : null,
			beforeThread: historyPage.size > threadPageSize ? history.at(-1)!.id : null
		};
	}, { readOnly: true });
}

export async function changeThread(account: string, scope: string, action: 'new' | 'select', threadId: string) {
	const ref = scopeRef(account, scope);
	const chosen = await getFirestore().runTransaction(async (tx) => {
		const state = await tx.get(ref);
		const currentId = activeThread(state);
		if (threadId === currentId) return currentId;
		const conversations = ref.collection('threads');
		const target = await tx.get(conversations.doc(threadId));
		const reserved = reservedThreads(state);
		if (action === 'new') {
			const current = await tx.get(conversations.doc(currentId));
			if (!current.exists) return currentId;
			if (target.exists) throw new AskStoreError(409, 'This conversation already exists.');
		} else if (!target.exists && !reserved.includes(threadId)) {
			throw new AskStoreError(404, 'Conversation not found.');
		}
		// Keep an empty selection across refreshes without putting it in History.
		tx.set(ref, { activeId: threadId, emptyThreads: action === 'new' ? [...new Set([...reserved, threadId])].slice(-64) : reserved });
		return threadId;
	});
	return readThreadView(account, scope, { threadId: chosen });
}

type Started =
	| { kind: 'claimed'; lease: string; request: TutorPracticeRequest }
	| { kind: 'answered'; reply: string }
	| { kind: 'busy' };

function requestSnapshot(request: TutorPracticeRequest): TutorPracticeRequest {
	const copy: TutorPracticeRequest = { ...request };
	delete copy.history;
	delete copy.previousHint;
	return JSON.parse(JSON.stringify(copy));
}

export async function beginAskTurn(
	account: string, scope: string, threadId: string, turnId: string, request: TutorPracticeRequest, caseLabel?: string
): Promise<Started> {
	const ref = scopeRef(account, scope);
	const thread = ref.collection('threads').doc(threadId);
	const turns = thread.collection('turns');
	const turn = turns.doc(turnId);
	const lease = randomUUID();

	return getFirestore().runTransaction<Started>(async (tx) => {
		const [state, header, saved] = await tx.getAll(ref, thread, turn);
		if (!header.exists && threadId !== activeThread(state) && !reservedThreads(state).includes(threadId)) throw new AskStoreError(404, 'Conversation not found.');
		const record = header.data() as StoredThread | undefined;
		const existing = saved.data() as TurnRecord | undefined;
		if (existing && (request.action !== existing.request.action || request.text !== existing.request.text)) {
			throw new AskStoreError(409, 'This message already exists.');
		}
		if (existing?.status === 'answered') return { kind: 'answered', reply: existing.reply };
		const now = Date.now();
		if (record?.pendingId && record.pendingUntil > now) return { kind: 'busy' };

		const sequence = existing?.sequence ?? (record?.turnCount ?? 0) + 1;
		const prior = await tx.get(turns.where('sequence', '<', sequence).orderBy('sequence', 'desc').limit(16));
		const answered = prior.docs.reverse().map(publicTurn).filter((item) => item.status === 'answered');
		const input = existing?.request ?? requestSnapshot(request);
		const leaseUntil = now + leaseDuration;
		if (record?.pendingId && record.pendingId !== turnId) {
			tx.update(turns.doc(record.pendingId), { status: 'failed', lease: null, leaseUntil: 0 });
		}
		const pending = { status: 'pending' as const, lease, leaseUntil };
		if (existing) {
			tx.update(turn, pending);
		} else {
			tx.create(turn, {
				id: turnId, sequence, request: input, reply: '', createdAt: now,
				...(caseLabel && { caseLabel }), ...pending
			} satisfies TurnRecord);
		}
		if (!header.exists && reservedThreads(state).includes(threadId)) {
			tx.update(ref, { emptyThreads: reservedThreads(state).filter((id) => id !== threadId) });
		}
		const title = record?.title ?? (caseLabel || input.text?.trim() || 'Hint').replace(/\s+/gu, ' ').slice(0, 100);
		tx.set(thread, {
			id: threadId, title, updatedAt: now, turnCount: Math.max(sequence, record?.turnCount ?? 0),
			pendingId: turnId, pendingUntil: leaseUntil
		} satisfies StoredThread);
		return { kind: 'claimed', lease, request: { ...input, ...buildAskHistory(answered) } };
	});
}

async function finishTurn(account: string, scope: string, threadId: string, turnId: string, lease: string, reply?: string) {
	const thread = scopeRef(account, scope).collection('threads').doc(threadId);
	const turn = thread.collection('turns').doc(turnId);
	const recent = learnerDocument(getFirestore(), account).collection('askActivity').doc('recent');
	return getFirestore().runTransaction(async (tx) => {
		const [header, saved] = await tx.getAll(thread, turn);
		if (saved.get('lease') !== lease || header.get('pendingId') !== turnId) return false;
		if (reply !== undefined) {
			const index = await tx.get(recent);
			const scopes = (index.get('scopes') ?? []) as { scope: string; threadId: string }[];
			tx.set(recent, { scopes: [{ scope, threadId }, ...scopes.filter((entry) => entry.scope !== scope)].slice(0, 12) });
		}
		tx.update(turn, { status: reply === undefined ? 'failed' : 'answered', reply: reply ?? '', lease: null, leaseUntil: 0 });
		tx.update(thread, { pendingId: null, pendingUntil: 0, updatedAt: Date.now() });
		return true;
	});
}

export function completeAskTurn(account: string, scope: string, threadId: string, turnId: string, lease: string, reply: string) {
	return finishTurn(account, scope, threadId, turnId, lease, reply);
}

export async function failAskTurn(account: string, scope: string, threadId: string, turnId: string, lease: string) {
	await finishTurn(account, scope, threadId, turnId, lease);
}
