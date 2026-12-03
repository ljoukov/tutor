import { json } from '@sveltejs/kit';
import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import { runPracticeReminder } from '../../../workflows/practice-reminder.js';
import { notificationId, reminderCookie, reminderPath, validSubscription } from '#lib/focus/push-policy.ts';
import { cancelReminder, currentReminder, finishReminderAdmission, pushPublicKey, registerReminder, scheduleReminder } from '#lib/server/practice-reminders.js';
import { readJson } from '#lib/server/json-body.js';
import type { RequestHandler } from './$types';

const deviceId = /^[a-f\d]{64}$/;
const reply = (body: unknown, status = 200) => json(body, { status, headers: { 'cache-control': 'private, no-store' } });

export const GET: RequestHandler = async ({ locals, cookies, url }) => {
	if (!locals.user) return reply({}, 401);
	const id = url.searchParams.get('notice');
	if (id === null) return reply({ publicKey: pushPublicKey() ?? null });
	const key = cookies.get(reminderCookie(url));
	if (!notificationId.test(id) || !key || !deviceId.test(key)) return reply({ active: false });
	try { return reply({ active: Boolean(await currentReminder(key, locals.user.id, id)) }); }
	catch { return reply({}, 503); }
};

export const POST: RequestHandler = async ({ request, locals, cookies, url }) => {
	const user = locals.user;
	if (!user || request.headers.get('origin') !== url.origin || request.headers.get('x-bio-account') !== user.id) return reply({}, 403);
	if (!pushPublicKey()) return reply({ supported: false });
	const body = await readJson(request, 4096);
	if (!body || typeof body !== 'object' || !('action' in body)) return reply({}, 400);
	const name = reminderCookie(url);
	const cookie = { path: '/', secure: url.protocol === 'https:', httpOnly: true, sameSite: 'strict' as const };
	try {
		if (body.action === 'register') {
			const subscription = 'subscription' in body && validSubscription(body.subscription);
			if (!subscription) return reply({ supported: false }, 400);
			const key = await registerReminder(user.id, subscription);
			cookies.set(name, key, { ...cookie, maxAge: 365 * 86_400 });
			return reply({ supported: true });
		}
		const key = cookies.get(name);
		if (!key || !deviceId.test(key)) return reply({ supported: false });
		const at = 'at' in body && typeof body.at === 'number' ? body.at : NaN;
		if (!Number.isSafeInteger(at) || Math.abs(Date.now() - at) > 120_000) return reply({}, 400);
		if (body.action === 'return' || body.action === 'disable') {
			const disable = body.action === 'disable';
			await cancelReminder(key, user.id, at, disable);
			if (disable) cookies.delete(name, cookie);
			return reply({ supported: true });
		}
		if (body.action !== 'away' || !('id' in body) || typeof body.id !== 'string' || !notificationId.test(body.id)
			|| !('offset' in body) || typeof body.offset !== 'number' || !Number.isInteger(body.offset) || Math.abs(body.offset) > 840) return reply({}, 400);
		const job = await scheduleReminder(key, user.id, body.id, at, body.offset, reminderPath('path' in body && body.path));
		if (job.start && job.due) {
			let admitted = true;
			try {
				await start(runPracticeReminder, [key, job.start, job.due], {
					experimental_hook: { token: 'practice-reminder-' + job.start }
				});
			} catch (error) { admitted = HookConflictError.is(error); }
			await finishReminderAdmission(key, job.start, admitted);
			if (!admitted) return reply({ supported: false }, 503);
		}
		return reply({ supported: job.supported });
	} catch { return reply({ supported: false }, 503); }
};
