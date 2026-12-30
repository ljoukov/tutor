import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('the inline reader serves only the 20 official question papers', async (t) => {
  const server = await createServer({ mode: 'test', logLevel: 'error', server: { middlewareMode: true, ws: false } });
  t.after(() => server.close());
  const { GET } = await server.ssrLoadModule('/src/routes/curriculum/papers/source/[year]/+server.ts');
  const { papers } = await server.ssrLoadModule('/src/lib/curriculum/papers.ts');
  const read = (year, accept = 'application/pdf') => GET({
    locals: { user: { id: 'reader' } },
    params: { year: String(year) },
    request: new Request('https://example.com/?url=https://example.com/marks.pdf', {
      headers: { accept, cookie: 'learner=private' }
    })
  });
  let upstream = () => new Response('%PDF-1.4', { headers: { 'Content-Type': 'application/pdf' } });
  const fetch = t.mock.method(globalThis, 'fetch', () => upstream());
  assert.equal((await GET({ locals: {} })).status, 401);
  for (const bad of ['2006', '02026', '2026/marks.pdf', 'https://example.com', '2027']) {
    assert.equal((await read(bad)).status, 404);
  }
  assert.equal((await read(2026, 'text/html')).status, 404);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(papers.length, 20);
  for (const { year, url } of papers) {
    const result = await read(year);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('content-type'), 'application/pdf');
    assert.equal(await result.text(), '%PDF-1.4');
    const [address, init] = fetch.mock.calls.at(-1).arguments;
    assert.equal(address, url);
    assert.match(address, /^https:\/\/www\.olympiad\.org\.uk\/papers\/\d{4}\/bio\/bio[\w-]*exam\.pdf$/i);
    assert.equal(init.redirect, 'error');
    assert.equal(new Headers(init.headers).has('cookie'), false);
  }
  for (const failure of [
    () => new Response('missing', { status: 404 }),
    () => new Response('%PDF-1.4', { headers: { 'Content-Type': 'application/pdf', 'Content-Length': '5000000' } }),
    () => new Response('<html>error</html>', { headers: { 'Content-Type': 'application/pdf' } }),
    () => new Response('%PDF-1.4', { headers: { 'Content-Type': 'text/html' } }),
    () => { throw new Error('timeout'); }
  ]) {
    upstream = failure;
    const result = await read(2026);
    assert.equal(result.status, 502);
    assert.equal(result.headers.get('cache-control'), 'no-store');
  }
});
