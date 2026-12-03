import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => Response.json({ id: locals.user!.id }, {
  headers: { 'cache-control': 'private, no-store' }
});
