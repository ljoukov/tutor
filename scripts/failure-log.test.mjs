import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, logger, hooks, cookie, cloud;
const secret = randomUUID();
const revision = 'abcde'.repeat(8);

before(async () => {
	Object.assign(process.env, {
		AUTH_SESSION_SECRET: secret, FIREBASE_AUTH_API_KEY: 'test-only', SUPERVISOR_APP: '',
		GCP_PROJECT_ID: '', VERCEL_GIT_COMMIT_SHA: revision
	});
	server = await createServer({
		mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false },
		plugins: [{
			name: 'failure-log-fixture',
			transform(_, id) {
				if (id.endsWith('/lib/server/cloud-logging.ts')) return `
					export const logs = [];
					export function queueCloudLog(name, severity, payload, failed) {
						logs.push({ name, severity, payload });
						failed(new Error("private provider response"));
					}`;
			}
		}]
	});
	const load = path => server.ssrLoadModule('/src/' + path + '.ts');
	({ logs: cloud } = await load('lib/server/cloud-logging'));
	logger = await load('lib/server/failure-log');
	hooks = await load('hooks.server');
	const { signAuthCookie } = await load('lib/server/auth/session');
	cookie = signAuthCookie('session', secret, 600, {
		id: 'private-user', name: 'Private Student', email: 'private@example.test'
	});
});
after(() => server?.close());

function capture(t) {
	const warnings = [];
	cloud.length = 0;
	t.mock.method(console, 'warn', line => warnings.push(JSON.parse(line)));
	t.after(() => {
		assert.equal(cloud.length, warnings.length);
		assert.ok(cloud.every(item => item.name === 'bio-failures' && item.severity === 'WARNING'));
		assert.equal(JSON.stringify(warnings), JSON.stringify(cloud.map(item => item.payload)));
		assert.doesNotMatch(JSON.stringify(warnings), /private|@|example\.test|token|stack|trace|attemptId|body|student-name/i);
	});
	return warnings;
}

function request(id, method = 'POST') {
	const url = new URL('https://example.test/practice/private-user/review?token=private-value');
	return { route: { id }, request: new Request(url, { method }), url, locals: {}, cookies: { get: () => cookie } };
}

test('failure telemetry strips provider data and caller extras, bounds repeated failures and tolerates broken log delivery', t => {
	const warnings = capture(t);
	const issue = Object.assign(new Error('private provider response'), {
		response: { status: 504, body: 'private code' }, name: 'TimeoutError', attemptId: 'private'
	});
	for (let i = 0; i < 10; i++) logger.logFailure('quality.grade', issue, { elapsedMs: 82.6, token: 'private' });
	assert.equal(warnings.length, 1);
	assert.equal(warnings[0].stage, 'quality.grade');
	assert.equal(warnings[0].status, 504);
	assert.equal(warnings[0].elapsedMs, 83);
	assert.equal(warnings[0].category, 'timeout');
	assert.equal(warnings[0].revision, revision);
	assert.ok(Number.isFinite(Date.parse(warnings[0].timestamp)));
	logger.logFailure('private@example.test', { get status() { throw issue; } }, { elapsedMs: Infinity, status: 42 });
	assert.equal(warnings[1].stage, 'server.unclassified');
	assert.equal(warnings[1].status, undefined);
	assert.equal(warnings[1].elapsedMs, undefined);
	logger.logFailure('supervisor.progress', { code: 7, message: 'private' });
	assert.equal(warnings[2].category, 'permission');
});

test('hooks report returned errors and rate limits by route template with no URL, bodies or auth noise', async t => {
	const warnings = capture(t);
	async function respond(id, status) {
		const response = new Response('private response', { status });
		const result = await hooks.handle({ event: request(id), resolve: async () => response });
		assert.equal(result, response);
	}
	for (const status of [200, 401, 403, 409, 423]) await respond('/api/quality/review', status);
	await respond('/api/tutor', 400);
	await respond('/api/diagnostics', 503);
	assert.equal(warnings.length, 0);
	await respond('/api/quality/review', 400);
	await respond('/api/python/run', 429);
	await respond('/practice/[id]/review', 500);
	await respond('/api/progress', 503);
	await respond(null, 502);
	assert.deepEqual(warnings.map(item => [item.route, item.status]), [
		['/api/quality/review', 400], ['/api/python/run', 429], ['/practice/[id]/review', 500],
		['/api/progress', 503], ['unmatched', 502]
	]);
	assert.ok(warnings.every(item => item.method === 'POST' && item.site === 'learner' && item.elapsedMs >= 0));
});

test('a thrown error, SvelteKit error handling and a streamed rejection each produce at most one report', async t => {
	const warnings = capture(t);
	const event = request('/progress', 'GET');
	const error = new Error('private message');
	await assert.rejects(hooks.handle({ event, resolve: async () => { throw error; } }), e => e === error);
	assert.equal(hooks.handleError({ event, kind: 'unknown', error }), undefined, 'keep the safe framework default');
	assert.equal(warnings.length, 1);
	assert.equal(warnings[0].status, 500);
	const page = request('/student/[uid]/problem/[id]', 'GET');
	hooks.handleError({ event: page, kind: 'app', error: { status: 503, message: 'private' } });
	assert.equal(warnings[1].route, '/student/[uid]/problem/[id]');
	assert.equal(warnings[1].status, 503);
});
