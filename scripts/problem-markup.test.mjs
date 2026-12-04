import assert from 'node:assert/strict';
import test from 'node:test';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';

test('problem prose renders structured statements and escapes authored HTML on the server', async (t) => {
  const vite = await createServer({
    configFile: false,
    plugins: [svelte()],
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true, watch: null, ws: false }
  });
  t.after(() => vite.close());

  const { render } = await vite.ssrLoadModule('svelte/server');
  const { default: ProblemProse } = await vite.ssrLoadModule('/src/lib/components/ProblemProse.svelte');
  const text = [
    'Compare **groups** and `<end>` when 0 < v.',
    '',
    '- Width is $1 \\le n$.',
    '- Height > 0.',
    '',
    '~~~text',
    'A B C',
    '  D E',
    '~~~',
    '',
    'The displayed expression is',
    '$$',
    'x^2+1',
    '$$',
    '',
    '<script>window.untrusted = true</script>',
    '',
    '[Unsafe link](javascript:alert(1))',
    '',
    '$\\href{javascript:alert(1)}{Unsafe math link}$'
  ].join('\n');
  const { body } = render(ProblemProse, { props: { text, id: 'text-prompt' } });

  assert.match(body, /id="text-prompt"/);
  assert.match(body, /<strong\b[^>]*>[^]*groups[^]*<\/strong>/);
  assert.match(body, /<code\b[^>]*>&lt;end><\/code>/);
  assert.match(body, /when 0 &lt; v\./);
  assert.match(body, /<ul\b[^>]*>[^]*<li\b[^]*<li\b[^]*<\/ul>/);
  assert.match(body, /<math\b[^>]*>[^]*<mo>≤<\/mo>/);
  assert.match(body, /<pre\b[^>]*><code\b[^>]*>A B C\n  D E<\/code><\/pre>/);
  assert.match(body, /<math\b[^>]*display="block"[^]*<msup><mi>x<\/mi><mn>2<\/mn><\/msup>/);
  assert.match(body, /&lt;script>window\.untrusted = true&lt;\/script>/);
  assert.doesNotMatch(body, /<script\b|\bhref=/i);
});
