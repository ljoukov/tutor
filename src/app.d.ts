import type { Learner } from '#lib/auth/types.js';

declare global {
	const __BIO_BUILD__: { version: string; builtAt: string; commit: string | null };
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
