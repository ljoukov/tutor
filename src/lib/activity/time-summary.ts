import type { ActivityMode } from './types.js';

export interface ActivityTimeDay {
	date: string;
	activeSeconds: number;
}

export function activeActivitySeconds(seconds: Partial<Record<ActivityMode, number>> = {}) {
	const { editing = 0, thinking = 0, reading = 0, ask = 0 } = seconds;
	return editing + thinking + reading + ask;
}

export function duration(seconds: number) {
	if (seconds < 1) return '0 min';
	if (seconds < 60) return '<1 min';
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes} min`;
	return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
