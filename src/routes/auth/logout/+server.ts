import type { RequestHandler } from './$types';
import { clearLearner } from '#lib/server/auth/session.js';
import { authError, authRedirect } from '#lib/server/auth/response.js';
import { supervisorMode } from '#lib/server/supervisor-access.js';
import { reminderCookie } from '#lib/focus/push-policy.ts';
import { isReminderOrigin } from '#lib/server/reminder-store.ts';
import { clearSupervisor, supervisorSignInPath } from '#lib/server/auth/supervisor.js';

export const POST: RequestHandler = async ({ cookies, request, url, locals }) => {
	if (request.headers.get('origin') !== url.origin) return authError('Use the Log out button.', 403);
	if (supervisorMode) {
		clearSupervisor(cookies);
		return authRedirect(supervisorSignInPath);
	}
	const device = cookies.get(reminderCookie(url));
	const origin = url.origin;
	if (device && /^[a-f\d]{64}$/.test(device) && locals.user && isReminderOrigin(origin)) {
		const { cancelReminder } = await import('#lib/server/practice-reminders.js');
		await cancelReminder(device, locals.user.id, Date.now(), true, origin).catch(() => {});
	}
	clearLearner(cookies, url);
	cookies.delete(reminderCookie(url), { path: '/', secure: url.protocol === 'https:' });
	cookies.delete('tutor_session', { path: '/', secure: url.protocol === 'https:' });
	return authRedirect('/signed-out');
};
