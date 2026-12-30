import type { Learner } from '#lib/auth/types.js';

declare global {
	namespace App {
		interface PageState {
			requestCodeReview?: string;
		}
		interface Locals {
			user: Learner | null;
			authConfigured: boolean;
		}
	}
}

export {};
