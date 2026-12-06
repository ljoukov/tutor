import { json } from '@sveltejs/kit';
import { isPythonRuntime, pythonAccountHeader, type PythonRuntime } from '#lib/python/preferences.js';
import { daytonaPythonConfigured } from '#lib/server/daytona-python.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from '#lib/server/firestore.js';
import { readJson } from '#lib/server/json-body.js';
import type { RequestHandler } from './$types';

const reply = (body: unknown, status = 200) => json(body, { status, headers: { 'cache-control': 'private, no-store' } });

export const GET: RequestHandler = async ({ request, locals }) => {
	const account = locals.user?.id;
	if (!account) return reply({}, 401);
	if (request.headers.get(pythonAccountHeader) !== account) return reply({}, 409);
	if (!isFirestoreConfigured()) return reply({ runtime: 'browser', daytonaAvailable: false });
	try {
		const db = getFirestore();
		const [profile] = await db.getAll(learnerDocument(db, account), { fieldMask: ['settings.pythonRuntime'] });
		const daytonaAvailable = daytonaPythonConfigured();
		const runtime: PythonRuntime = daytonaAvailable && profile.get('settings.pythonRuntime') !== 'browser' ? 'daytona' : 'browser';
		return reply({ runtime, daytonaAvailable });
	} catch {
		return reply({}, 503);
	}
};

export const PUT: RequestHandler = async ({ request, locals, url }) => {
	const account = locals.user?.id;
	if (!account) return reply({}, 401);
	if (request.headers.get('origin') !== url.origin) return reply({}, 403);
	if (request.headers.get(pythonAccountHeader) !== account) return reply({}, 409);
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply({}, 415);
	const body = await readJson(request, 128);
	if (!body || typeof body !== 'object' || !('runtime' in body) || !isPythonRuntime(body.runtime)) return reply({}, 400);
	const { runtime } = body;
	if (!isFirestoreConfigured()) return reply({}, 503);
	const daytonaAvailable = daytonaPythonConfigured();
	if (runtime === 'daytona' && !daytonaAvailable) return reply({}, 503);
	try {
		const db = getFirestore();
		await learnerDocument(db, account).set({ settings: { pythonRuntime: runtime } }, { merge: true });
		return reply({ runtime, daytonaAvailable });
	} catch {
		return reply({}, 503);
	}
};
