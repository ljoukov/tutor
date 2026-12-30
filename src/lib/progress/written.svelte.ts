import type { WrittenResult } from './text-completion.js';

// The two learning views share this projection. Never show another account's
// answers during a route change or replace a synced result on a failed refresh.
export function writtenPractice(source: () => Promise<WrittenResult[] | null>, account: () => string | undefined) {
	let snapshot = $state.raw<{ owner: string; rows: WrittenResult[] }>();
	$effect(() => {
		const request = source();
		const owner = account();
		let disposed = false;
		void request.then(rows => {
			if (rows && owner && !disposed) snapshot = { owner, rows };
		});
		return () => { disposed = true; };
	});
	return { get rows() { return snapshot && snapshot.owner === account() ? snapshot.rows : []; } };
}
