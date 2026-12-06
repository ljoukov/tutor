export interface PythonRunTiming {
	startupMs?: number;
	runMs: number;
}

export function formatRunDuration(ms: number | undefined): string | undefined {
	if (ms === undefined || !Number.isFinite(ms) || ms <= 0) return;
	if (ms < 1_000) return `${Math.max(1, Math.round(ms))} ms`;
	if (ms < 60_000) return `${(ms / 1_000).toFixed(1)} s`;
	const seconds = Math.round(ms / 1_000);
	return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}
