export interface PythonRunTiming {
	networkMs?: number;
	startupMs?: number;
	runMs: number;
}

export const pythonServerTimingMetric = 'bio-python';
const serverDurationPattern = new RegExp(`(?:^|,)\\s*${pythonServerTimingMetric};dur=(\\d+(?:\\.\\d+)?)(?=\\s*(?:,|$))`);

export function estimateCloudNetworkMs(elapsedMs: number, serverTiming: string | null): number | undefined {
	const serverMs = Number(serverTiming?.match(serverDurationPattern)?.[1]);
	if (!Number.isFinite(elapsedMs) || !Number.isFinite(serverMs) || elapsedMs <= serverMs) return;
	return elapsedMs - serverMs;
}

export function formatRunDuration(ms: number | undefined): string | undefined {
	if (ms === undefined || !Number.isFinite(ms) || ms <= 0) return;
	if (ms < 1_000) return `${Math.max(1, Math.round(ms))} ms`;
	if (ms < 60_000) return `${(ms / 1_000).toFixed(1)} s`;
	const seconds = Math.round(ms / 1_000);
	return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}
