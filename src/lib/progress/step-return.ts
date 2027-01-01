import { practiceDraftKey } from '#lib/python/draft.js';

// A navigation trail, never evidence of an attempt or a solve. Opening a
// second smaller problem retains the way back through the first one.
interface Detour {
	parentId: string;
	stepId: string;
	at: number;
}

const key = (account: string) => 'bio:step-return:' + encodeURIComponent(account);
const limit = 8;

function trail(account: string): Detour[] {
	try {
		const items = JSON.parse(localStorage.getItem(key(account)) ?? '[]');
		if (Array.isArray(items) && items.length <= limit && items.every((item, index) =>
			typeof item?.parentId === 'string' && typeof item.stepId === 'string' && item.parentId !== item.stepId &&
			Number.isSafeInteger(item.at) && (!index || items[index - 1].stepId === item.parentId && items[index - 1].at <= item.at))) {
			return items;
		}
	} catch { /* Storage is optional. */ }
	return [];
}

export function rememberStep(account: string | null | undefined, parentId: string, stepId: string) {
	if (!account || parentId === stepId) return;
	const path = trail(account);
	const prefix = path.slice(0, path.findIndex(item => item.stepId === parentId) + 1);
	try {
		localStorage.setItem(key(account), JSON.stringify([...prefix, { parentId, stepId, at: Date.now() }].slice(-limit)));
	} catch { /* Leave normal navigation and recommendations intact. */ }
}

export function stepPath(account: string, id: string) {
	const path = trail(account);
	const index = path.findIndex(item => item.stepId === id);
	if (index < 0) return;
	const { parentId, at } = path[index];
	let hasDraft = false;
	try { hasDraft = !!localStorage.getItem(practiceDraftKey(account, parentId))?.trim(); } catch { /* No local draft. */ }
	return { parentId, at, hasDraft, descendants: path.slice(index + 1) };
}
