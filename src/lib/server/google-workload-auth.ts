import { getVercelOidcToken } from '@vercel/oidc';
import { GoogleAuth, IdentityPoolClient } from 'google-auth-library';
import {
	GCP_AUDIENCE, GCP_PROJECT_NUMBER, GCP_SERVICE_ACCOUNT_EMAIL,
	GCP_WORKLOAD_IDENTITY_POOL_ID, GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID
} from '$app/env/private';

export function googleWorkloadAuth(projectId: string, scopes: string[]) {
	const projectNumber = GCP_PROJECT_NUMBER;
	const serviceAccount = GCP_SERVICE_ACCOUNT_EMAIL;
	const pool = GCP_WORKLOAD_IDENTITY_POOL_ID;
	const provider = GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;
	const audience = GCP_AUDIENCE;
	if (!projectNumber || !serviceAccount || !pool || !provider) {
		throw new Error('Configure all four Google workload identity settings.');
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
		scopes
	});
	return new GoogleAuth({ authClient, projectId });
}
