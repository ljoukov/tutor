import { createRemoteJWKSet, decodeJwt, jwtVerify, type JWTVerifyGetKey } from 'jose';

const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

// Both worker endpoints trust the same deployed supervisor project.
export async function isSupervisorProject(token: string | undefined, identity = process.env.FEEDBACK_SUPERVISOR_IDENTITY?.trim(), verificationKey?: JWTVerifyGetKey) {
	if (!token || token.length > 8192 || !identity) return false;
	const match = /^([\w-]+)\/([\w-]+)\/(prj_\w+)$/u.exec(identity);
	if (!match) return false;
	const [, team, project, id] = match;
	const globalIssuer = 'https://oidc.vercel.com';
	const teamIssuer = globalIssuer + '/' + team;
	try {
		const { iss } = decodeJwt(token);
		if (iss !== globalIssuer && iss !== teamIssuer) return false;
		const known = verificationKey ?? keys.get(iss) ?? createRemoteJWKSet(new URL(iss + '/.well-known/jwks'));
		if (!verificationKey && !keys.has(iss)) keys.set(iss, known as ReturnType<typeof createRemoteJWKSet>);
		const { payload } = await jwtVerify(token, known, {
			issuer: iss, audience: 'https://vercel.com/' + team,
			subject: `owner:${team}:project:${project}:environment:production`,
			algorithms: ['RS256'], requiredClaims: ['iat', 'exp']
		});
		return payload.project_id === id && payload.environment === 'production';
	} catch {
		return false;
	}
}
