import { SUPERVISOR_APP, SUPERVISOR_EMAILS } from '$app/env/private';
import type { Learner } from '#lib/auth/types.js';

export const supervisorMode = SUPERVISOR_APP === '1';

export function configuredSupervisors(value: string | undefined) {
	return new Set((value ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean));
}

const supervisors = configuredSupervisors(SUPERVISOR_EMAILS);

export function isSupervisor(user: Learner | null) {
	return Boolean(user && supervisors.has(user.email.toLowerCase()));
}
