import { error } from '@sveltejs/kit';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import worker from './worker.js?raw';

export function GET() {
	if (supervisorMode) error(404);
	return new Response(worker, {
		headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }
	});
}
