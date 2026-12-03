import type { ActivityMode } from './types';

export const activeEditMs = 5_000;
export const idleMs = 120_000;
export const sessionGapMs = 30 * 60_000;
export const interruptionMs = 10_000;
export type Surface = 'editor' | 'ask' | 'reading';

export interface Attention {
	focused: boolean;
	leader: boolean;
	paused: boolean;
	lastAction: number;
	lastEdit: number;
	surface: Surface;
}

// Use the clock only to classify a measured interval. Quiet editor focus is an estimate of thinking time.
export function modeAt(time: number, state: Attention): ActivityMode | undefined {
	if (!state.leader || time >= state.lastAction + sessionGapMs) return;
	if (state.paused) return 'break';
	if (!state.focused) return 'away';
	if (time >= state.lastAction + idleMs) return 'idle';
	if (state.surface === 'ask') return 'ask';
	if (state.surface === 'editor') return time < state.lastEdit + activeEditMs ? 'editing' : 'thinking';
	return 'reading';
}

export function segments(from: number, to: number, state: Attention, visibleProblem = false) {
	const result: { from: number; to: number; mode: ActivityMode }[] = [];
	// A suspended foreground page cannot provide evidence for time spent since its last heartbeat.
	if (to <= from || (state.focused && to - from > 45_000)) return result;
	const end = Math.min(to, state.lastAction + sessionGapMs);
	const edges = [state.lastEdit + activeEditMs, state.lastAction + idleMs, end]
		.filter((point) => point > from && point <= end).sort((a, b) => a - b);
	let start = from;
	for (const edge of edges) {
		const mode = modeAt(start, state);
		if (mode && edge > start) result.push({ from: start, to: edge, mode });
		start = edge;
	}
	// A problem that is still visibly foreground between two heartbeats stays in the same sitting.
	// Record only idle presence once the general inactivity cap is reached.
	if (visibleProblem && state.focused && state.leader && !state.paused && to > end) {
		result.push({from: Math.max(from, end), to, mode: 'idle'});
	}
	return result;
}

export function localStamp(at: number) {
	const offsetMinutes = -new Date(at).getTimezoneOffset();
	return { localDate: new Date(at + offsetMinutes * 60_000).toISOString().slice(0,10), offsetMinutes };
}
