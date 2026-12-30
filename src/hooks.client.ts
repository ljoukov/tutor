import type { HandleClientError } from '@sveltejs/kit/hooks';
import { reportFailure } from '#lib/diagnostics.js';

export const handleError: HandleClientError = ({ kind, error }) => {
	// Cancelled navigation and expected HTTP errors do not indicate a broken page.
	if (kind !== 'unknown') {
		if (error.status >= 500) reportFailure('page.load', { status: error.status });
		return;
	}
	try {
		if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return;
	} catch { /* A thrown value may have an unreadable name. */ }
	reportFailure('page.load');
};
