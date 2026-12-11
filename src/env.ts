import { defineEnvVars } from '@sveltejs/kit/env';

const optional = { schema: (value: string | undefined) => value?.trim() || undefined };

export const variables = defineEnvVars({
	WEB_PUSH_PRIVATE_KEY: optional,
	WEB_PUSH_PUBLIC_KEY: optional,
	WEB_PUSH_SUBJECT: optional,
	SUPERVISOR_APP: optional,
	SUPERVISOR_EMAILS: optional,
	SUPERVISOR_SESSION_SECRET: optional,
	LLM_AUTH_URL: optional,
	LLM_AUTH_API_KEY: optional,
	TUTOR_MODEL: optional,
	DAYTONA_API_KEY: optional,
	DAYTONA_TARGET: optional,
	FIREBASE_AUTH_API_KEY: optional,
	AUTH_SESSION_SECRET: optional,
	BIO_DEV_AUTH_PROJECT: optional,
	GCP_PROJECT_ID: optional,
	FIRESTORE_DATABASE_ID: optional,
	FIRESTORE_SERVICE_ACCOUNT_JSON: optional,
	GCP_PROJECT_NUMBER: optional,
	GCP_SERVICE_ACCOUNT_EMAIL: optional,
	GCP_WORKLOAD_IDENTITY_POOL_ID: optional,
	GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: optional,
	GCP_AUDIENCE: optional
});
