import type { Learner } from '#lib/auth/types.js';

declare global {
	namespace App {
		interface Locals {
			user: Learner | null;
			authConfigured: boolean;
		}
	}
}

export {};
