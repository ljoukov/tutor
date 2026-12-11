import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createServer, loadEnv } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

test('Quality Gems use saved passing code and credit each problem at its highest score', {
  skip: !emulator && 'Requires a loopback Firestore emulator.'
}, async (t) => {
  assert.match(emulator, /^(127\.0\.0\.1|localhost):\d+$/);
  Object.assign(process.env, { GCP_PROJECT_ID: 'demo-bio-solution-quality', FIRESTORE_DATABASE_ID: 'tutor' });
  if (process.env.BIO_LIVE_QUALITY === '1') {
    const local = loadEnv('tutor-live', process.cwd(), 'LLM_AUTH_');
    for (const name of ['LLM_AUTH_URL', 'LLM_AUTH_API_KEY']) process.env[name] ??= local[name];
  }
  const vite = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false } });
  t.after(() => vite.close());
  const { writeAttempt, readProgress } = await vite.ssrLoadModule('/src/lib/server/progress-store.ts');
  const { rateSolution, readSolutionQuality } = await vite.ssrLoadModule('/src/lib/server/solution-quality.ts');
  const { GET } = await vite.ssrLoadModule('/src/routes/api/quality/+server.ts');
  const account = randomUUID();
  const questionId = 'next-ticket';
  const firstCode = 'n = int(input())\nprint(n + 1)';
  const improvedCode = 'ticket = int(input())\nprint(ticket + 1)';
  async function submit(text, options = {}) {
    const attemptId = randomUUID();
    const passed = options.passed ?? true;
    await writeAttempt(account, { attemptId, questionId, passed, passedCases: passed ? 6 : 2, totalCases: 6,
      recordedAt: new Date().toISOString() }, { text, ...(options.truncated && { truncated: true }) });
    return attemptId;
  }
  const first = await submit(firstCode);
  const duplicate = await submit(firstCode);
  assert.deepEqual(await readSolutionQuality(account, first), { status: 'pending' });
  const release = Promise.withResolvers();
  const started = Promise.withResolvers();
  function mockGrade(gems, expectedCode, wait) {
    return async ({ input, instructions }) => {
      assert.equal(JSON.parse(input).code, expectedCode);
      assert.match(JSON.parse(input).problem.title, /ticket/iu);
      assert.match(instructions, /competitive-programming/u);
      if (wait) { started.resolve(); await release.promise; }
      return { value: { gems } };
    };
  }
  const rating = rateSolution(account, first, false, mockGrade(2, firstCode, true));
  try {
    await started.promise;
    assert.equal(await rateSolution(account, duplicate, false, () => assert.fail('Duplicate fingerprint should wait.')), 'busy');
  } finally { release.resolve(); }
  await rating;
  assert.deepEqual(await readSolutionQuality(account, first), { status: 'rated', gems: 2, earned: 2 });
  assert.deepEqual(await readSolutionQuality(account, duplicate), { status: 'rated', gems: 2 });
  assert.equal(await rateSolution(account, duplicate, false, () => assert.fail('Duplicate code should reuse its grade.')), 'done');
  const better = await submit(improvedCode);
  await rateSolution(account, better, false, mockGrade(3, improvedCode));
  const failed = await submit('print(0)', { passed: false });
  const truncated = await submit('partial code', { truncated: true });
  for (const id of [failed, truncated]) {
    await rateSolution(account, id, false, () => assert.fail('This submission should never be rated.'));
    assert.deepEqual(await readSolutionQuality(account, id), { status: 'unavailable' });
  }
  assert.deepEqual((await readProgress(account))[questionId].bestQuality, { gems: 3, attemptId: better });
  async function request(viewer, header = viewer) {
    const url = new URL('https://bio.example.test/api/quality?attempt=' + better);
    return GET({ url, locals: { user: { id: viewer } },
      request: new Request(url, { headers: { 'x-bio-progress-account': header } }) });
  }
  assert.deepEqual(await (await request(account)).json(), { status: 'rated', gems: 3, earned: 1 });
  const other = randomUUID();
  assert.deepEqual(await (await request(other)).json(), { status: 'pending' });
  assert.equal((await request(other, account)).status, 409);

  if (process.env.BIO_LIVE_QUALITY === '1') {
    await t.test('the live grader distinguishes a simple entry from unnecessary state', async () => {
      const simple = await submit('print(int(input()) + 1)');
      const complex = await submit('visited = int(input())\na = [visited]\nb = []\nfor x in a:\n    b.append(x + 1)\nfor x in b:\n    print(x)');
      await Promise.all([rateSolution(account, simple, true), rateSolution(account, complex, true)]);
      const scores = await Promise.all([readSolutionQuality(account, simple), readSolutionQuality(account, complex)]);
      assert.equal(scores[0].status, 'rated');
      assert.equal(scores[0].gems, 3);
      assert.equal(scores[1].status, 'rated');
      assert.ok(scores[1].gems < scores[0].gems, JSON.stringify(scores));
      t.diagnostic('Live quality grades: ' + scores.map((row) => row.gems).join(', '));
    });
  }
});
