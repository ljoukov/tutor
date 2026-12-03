import { Firestore } from '@google-cloud/firestore';
import { getVercelOidcToken } from '@vercel/oidc';
import { GoogleAuth, IdentityPoolClient } from 'google-auth-library';
import {
	FIRESTORE_DATABASE_ID, FIRESTORE_SERVICE_ACCOUNT_JSON, GCP_AUDIENCE, GCP_PROJECT_ID,
	GCP_PROJECT_NUMBER, GCP_SERVICE_ACCOUNT_EMAIL, GCP_WORKLOAD_IDENTITY_POOL_ID,
	GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
} from '$app/env/private';
import { addAttempt, type PracticeAttempt, type ProgressMap, type QuestionProgress } from '#lib/progress/model.js';

let firestore: Firestore | undefined;

function getFirestoreAuth(projectId: string) {
	const projectNumber = GCP_PROJECT_NUMBER;
	const serviceAccount = GCP_SERVICE_ACCOUNT_EMAIL;
	const pool = GCP_WORKLOAD_IDENTITY_POOL_ID;
	const provider = GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;
	const audience = GCP_AUDIENCE;
	if (!projectNumber || !serviceAccount || !pool || !provider) {
		throw new Error('Configure all four Firestore workload identity settings.');
	}
	const authClient = new IdentityPoolClient({
		type: 'external_account',
		audience: `//iam.googleapis.com/projects/${projectNumber}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`,
		subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
		token_url: 'https://sts.googleapis.com/v1/token',
		service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${serviceAccount}:generateAccessToken`,
		subject_token_supplier: {
			getSubjectToken: () => getVercelOidcToken(audience ? { audience } : undefined)
		},
		scopes: ['https://www.googleapis.com/auth/datastore']
	});
	return new GoogleAuth({ authClient, projectId });
}

function getFirestore() {
	if (firestore) return firestore;
	const projectId = GCP_PROJECT_ID;
	if (!projectId) throw new Error('GCP_PROJECT_ID is required for Firestore.');
	const settings = { projectId, databaseId: FIRESTORE_DATABASE_ID || '(default)', preferRest: true };
	if (FIRESTORE_SERVICE_ACCOUNT_JSON) {
		const credentials = JSON.parse(FIRESTORE_SERVICE_ACCOUNT_JSON);
		if (credentials?.type !== 'service_account' || !credentials.client_email || !credentials.private_key) {
			throw new Error('Expected a Firestore service account.');
		}
		firestore = new Firestore({ ...settings, credentials });
	} else if (GCP_WORKLOAD_IDENTITY_POOL_ID || process.env.VERCEL) {
		firestore = new Firestore({ ...settings, auth: getFirestoreAuth(projectId) });
	} else {
		firestore = new Firestore(settings);
	}
	return firestore;
}

export function isProgressConfigured() {
	if (!GCP_PROJECT_ID) return false;
	if (FIRESTORE_SERVICE_ACCOUNT_JSON || (!process.env.VERCEL && !GCP_WORKLOAD_IDENTITY_POOL_ID)) return true;
	return Boolean(
		GCP_PROJECT_NUMBER && GCP_SERVICE_ACCOUNT_EMAIL &&
		GCP_WORKLOAD_IDENTITY_POOL_ID && GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
	);
}

function learnerDocument(db: Firestore, learnerId: string) {
	const documentId = `user-${Buffer.from(learnerId).toString('base64url')}`;
	return db.collection('tutorLearners').doc(documentId);
}

export async function readProgress(learnerId: string): Promise<ProgressMap> {
	const snapshot = await learnerDocument(getFirestore(), learnerId).collection('questions').get();
	return Object.fromEntries(snapshot.docs.map((doc) => [doc.id, doc.data() as QuestionProgress]));
}

export function writeAttempt(learnerId: string, attempt: PracticeAttempt): Promise<QuestionProgress> {
	const db = getFirestore();
	const learner = learnerDocument(db, learnerId);
	const summary = learner.collection('questions').doc(attempt.questionId);
	const event = learner.collection('attempts').doc(attempt.attemptId);
	return db.runTransaction(async (transaction) => {
		const [saved, record] = await transaction.getAll(event, summary);
		const previous = record.data() as QuestionProgress | undefined;
		if (saved.exists) {
			if (!previous || saved.get('questionId') !== attempt.questionId) {
				throw new Error('Inconsistent practice attempt.');
			}
			return previous;
		}
		const next = addAttempt(previous, attempt);
		transaction.create(event, attempt);
		transaction.set(summary, next);
		return next;
	});
}
