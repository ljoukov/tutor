import { dev } from '$app/env';
import { error } from '@sveltejs/kit';
import { papers } from '#lib/curriculum/papers.js';
import { isFirestoreConfigured } from '#lib/server/firestore.js';
import { PaperStoreError, releasePaper } from '#lib/server/paper-sittings.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url }) => {
	if (request.headers.get('origin') !== url.origin) error(403);
	if (!locals.user) error(401);
	if (request.headers.get('x-paper-account') !== locals.user.id) error(409);
	const year = Number(url.searchParams.get('year'));
	if (!papers.some(paper => paper.year === year)) error(404);
	try {
		if (!dev || isFirestoreConfigured()) await releasePaper(locals.user.id, year);
		return new Response(null, { status: 204 });
	} catch (cause) {
		if (cause instanceof PaperStoreError) error(cause.status, cause.message);
		error(503, 'Could not open the paper. Try again.');
	}
};
