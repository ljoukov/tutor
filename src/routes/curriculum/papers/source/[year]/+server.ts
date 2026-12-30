import { papers } from '#lib/curriculum/papers.js';
import type { RequestHandler } from './$types';

// Only the published question papers are readable. Never accept a caller-supplied URL,
// follow redirects or forward the learner's cookies to the Olympiad site.
export const GET: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.user) return new Response(null, { status: 401 });
  const paper = papers.find(({ year }) => String(year) === params.year);
  if (!paper || request.headers.get('accept') !== 'application/pdf') {
    return new Response(null, { status: 404 });
  }
  const unavailable = () => new Response(null, { status: 502, headers: { 'cache-control': 'no-store' } });
  try {
    const response = await fetch(paper.url, {
      redirect: 'error', signal: AbortSignal.timeout(15_000)
    });
    // The largest published paper in this archive is under 310 KB.
    const limit = 2 * 1024 * 1024;
    if (response.status !== 200 || Number(response.headers.get('content-length')) > limit ||
        response.headers.get('content-type')?.split(';')[0] !== 'application/pdf') {
      await response.body?.cancel();
      return unavailable();
    }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > limit || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') return unavailable();
    return new Response(bytes, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="bio-${paper.year}.pdf"`,
        'Cache-Control': 'private, max-age=3600',
        'Vary': 'Accept',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch {
    return unavailable();
  }
};
