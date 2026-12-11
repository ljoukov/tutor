import { Firestore } from '@google-cloud/firestore';
import {
	FIRESTORE_DATABASE_ID, FIRESTORE_SERVICE_ACCOUNT_JSON, GCP_PROJECT_ID,
	GCP_PROJECT_NUMBER, GCP_SERVICE_ACCOUNT_EMAIL, GCP_WORKLOAD_IDENTITY_POOL_ID,
	GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
} from '$app/env/private';
import { googleWorkloadAuth } from './google-workload-auth.js';
import { developmentAuthProject, developmentGoogleAuth } from './auth/development.js';

let firestore: Firestore | undefined;

export function getFirestore() {
	if (firestore) return firestore;
	const projectId = GCP_PROJECT_ID;
	if (!projectId) throw new Error('GCP_PROJECT_ID is required for Firestore.');
	const settings = { projectId, databaseId: FIRESTORE_DATABASE_ID || '(default)', preferRest: !process.env.FIRESTORE_EMULATOR_HOST };
	if (FIRESTORE_SERVICE_ACCOUNT_JSON) {
		const credentials = JSON.parse(FIRESTORE_SERVICE_ACCOUNT_JSON);
		if (credentials?.type !== 'service_account' || !credentials.client_email || !credentials.private_key) {
			throw new Error('Expected a Firestore service account.');
		}
		firestore = new Firestore({ ...settings, credentials });
	} else if (GCP_WORKLOAD_IDENTITY_POOL_ID || process.env.VERCEL) {
		firestore = new Firestore({ ...settings, auth: googleWorkloadAuth(projectId, ['https://www.googleapis.com/auth/datastore']) });
	} else if (developmentAuthProject && !process.env.FIRESTORE_EMULATOR_HOST) {
		firestore = new Firestore({ ...settings, auth: developmentGoogleAuth(projectId) });
	} else {
		firestore = new Firestore(settings);
	}
	return firestore;
}

export function isFirestoreConfigured() {
	if (!GCP_PROJECT_ID) return false;
	if (FIRESTORE_SERVICE_ACCOUNT_JSON || (!process.env.VERCEL && !GCP_WORKLOAD_IDENTITY_POOL_ID)) return true;
	return Boolean(
		GCP_PROJECT_NUMBER && GCP_SERVICE_ACCOUNT_EMAIL &&
		GCP_WORKLOAD_IDENTITY_POOL_ID && GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
	);
}

export function learnerDocument(db: Firestore, learnerId: string) {
	const documentId = `user-${Buffer.from(learnerId).toString('base64url')}`;
	return db.collection('tutorLearners').doc(documentId);
}
