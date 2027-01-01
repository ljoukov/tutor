// Standalone process. No account, database, student submissions or saved replies.
// node scripts/benchmark-ask.mjs --live --rounds=3 [--route=api|subscription]
import { parseArgs } from 'node:util';

const model = 'gpt-6.2-sol';
const options = { provider: 'openai', model, speed: 'standard', thinkingLevel: 'medium', telemetry: false };
const cases = [
  ['debug', {
    action: 'ask', questionId: 'longest-run', text: 'Why did the last group not count?',
    code: 's = input()\nbest = count = 1\nfor i in range(1,len(s)):\n    if s[i] == s[i-1]:\n        count += 1\n    else:\n        best = max(best,count)\n        count = 1\nprint(best)',
    runOutput: 'Example 1: wrong-answer\n1/2 examples passed.\nInput:\nAABCCC\nExpected:\n3\nOutput:\n2'
  }, /last|end|final|CCC|best|count|group|run/i],
  ['followup', {
    action: 'ask', questionId: 'packing-trays', code: 'n, k = map(int, input().split())\nprint(n // k)',
    history: [
      { role: 'user', text: 'Five items fit in groups of two, so I get two trays.' },
      { role: 'assistant', text: 'How many items are left after filling two trays?' }
    ], text: 'One is left. But if there were six items, would I still need an extra tray?'
  }, /six|6|left|remaining|divis|remainder|full|extra/i],
  ['hint', { action: 'hint', questionId: 'branch-sensors' }, /room|corridor|sensor|branch|cover|choice|tree/i],
  ['review', {
    action: 'quality', questionId: 'stone-removals', text: 'How can I improve the readability of this code?',
    code: 'n = int(input())\ns = input()\nx = 0\nfor i in range(1,n):\n    if s[i] == s[i-1]:\n        x += 1\nprint(x)'
  }, /name|count|adjacent|neighbou?r|pair|equal|\bx\b/i]
];

// Sum every model call including tool rounds and format repairs. The SDK reports
// responseTokens net of reasoning, and promptTokens inclusive of cache hits.
export function summarize(rows) {
  const successful = rows.filter(row => row.success);
  function times(key) {
    const sorted = successful.map(row => row[key]).filter(Number.isFinite).sort((a, b) => a - b);
    const percentile = p => sorted[Math.ceil(p * sorted.length) - 1] ?? null;
    return { n: sorted.length, p50: percentile(.5), p90: percentile(.9) };
  }
  const calls = rows.flatMap(row => row.usage);
  const sum = key => calls.reduce((total, tokens) => total + (tokens?.[key] ?? 0), 0);
  const input = sum('promptTokens'), cached = sum('cachedTokens'), reasoning = sum('thinkingTokens');
  return {
    attempts: rows.length, success: successful.length, sane: successful.filter(row => row.sane).length,
    fallbacks: rows.filter(row => row.fallback).length,
    effectiveSpeeds: Object.fromEntries(Object.entries(Object.groupBy(successful, row => row.effectiveSpeed ?? 'unreported'))
      .map(([speed, replies]) => [speed, replies.length])),
    firstModelTextMs: times('first'), completeMs: times('complete'),
    tokens: { calls: calls.length, missingUsage: calls.filter(item => item?.promptTokens == null || item.responseTokens == null).length,
      input, cached, uncached: input - cached, output: sum('responseTokens') + reasoning, reasoning }
  };
}

// The installed SDK omits store:false on its public API route. Use a non-routable
// base so only the guarded SSE adapter can forward a request to OpenAI.
const apiBase = 'https://ask-benchmark.invalid/v1';
export function transport(send, authOrigin) {
  return (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.href === apiBase + '/responses') {
      const body = JSON.parse(init.body);
      if (body.previous_response_id || body.model !== model) throw new Error('Unexpected API request');
      // OpenAI's SDK enriches responses with local parser output. Those fields
      // are not valid wire input when replaying a tool step with store:false.
      for (const item of Array.isArray(body.input) ? body.input : []) {
        if (item.type === 'function_call') delete item.parsed_arguments;
        if (Array.isArray(item.content)) for (const part of item.content) delete part.parsed;
      }
      const headers = new Headers(init.headers);
      headers.delete('content-length');
      return send('https://api.openai.com/v1/responses', {
        ...init, headers, redirect: 'error', body: JSON.stringify({ ...body, store: false })
      });
    }
    if (url.href === 'https://chatgpt.com/backend-api/codex/responses' ||
        (url.origin === authOrigin && url.pathname.endsWith('/v1/token'))) return send(input, { ...init, redirect: 'error' });
    throw new Error('Unexpected benchmark destination');
  };
}

// Substitute only the provider boundary in the in-memory Vite test module.
// The real coach still builds its prompts, runs tools and validates the reply.
async function benchmark(routes, rounds, report) {
  const { createServer } = await import('vite');
  const llm = await import('@ljoukov/llm');
  llm.configureTelemetry(false);
  let row;
  const settings = request => ({ ...request, ...options, access: row.route });
  const record = result => { row.usage.push(result.usage); return result; };
  globalThis.__bioAskBenchmark = {
    streamToolLoop(request) {
      const sample = row;
      const completed = [];
      // Summary mode keeps tool state in the request, without previous_response_id.
      const stream = llm.streamToolLoop({
        ...settings(request), compaction: { mode: 'summary', thresholdTokens: 128_000 },
        onEvent(event) {
          if (event.type === 'usage') completed.push(event.usage);
          if (event.type === 'delta' && event.channel === 'response' && event.text.trim()) {
            sample.first ??= Math.round(performance.now() - sample.started);
          }
        }
      });
      // A later tool round can fail after the API has charged for an earlier one.
      stream.result.then(result => result.steps.forEach(record), () => sample.usage.push(...completed, undefined));
      return stream;
    },
    generateText: request => llm.generateText(settings(request)).then(record),
    streamText(request) {
      const stream = llm.streamText(settings(request));
      stream.result.then(record, () => {});
      return stream;
    }
  };
  const vite = await createServer({
    mode: 'test', logLevel: 'silent', server: { middlewareMode: true, ws: false },
    plugins: [{
      name: 'synthetic-ask', enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/lib/server/tutor.ts')) return;
        const line = /^import \{ [^\n]+ \} from '@ljoukov\/llm';$/mu;
        if (!line.test(code)) throw new Error('Ask adapter changed');
        return code.replace(line, 'const { generateText, streamText, streamToolLoop } = globalThis.__bioAskBenchmark;');
      }
    }]
  });
  try {
    const { coach } = await vite.ssrLoadModule('/src/lib/server/tutor.ts');
    const rows = [];
    for (let round = 0; round < rounds; round++) {
      for (const [index, [name, request, relevance]] of cases.entries()) {
        for (const route of (round + index) % 2 ? routes.toReversed() : routes) {
          row = { route, name, usage: [], started: performance.now() };
          try {
            const reply = await coach(request, AbortSignal.timeout(90_000));
            if (['standard', 'fast', 'ultrafast'].includes(reply?.effectiveSpeed)) row.effectiveSpeed = reply.effectiveSpeed;
            row.fallback = reply?.source === 'fallback';
            row.success = !!reply?.text && !reply.notice && !row.fallback && reply.model === model && reply.requestedSpeed === options.speed;
            row.sane = row.success && relevance.test(reply.text) && !/(?:\x60{3}|~{3})/u.test(reply.text) &&
              (name === 'review' ? !!reply.qualityReview : name === 'hint' ? /^[^?\n]{1,450}\?$/u.test(reply.text)
                : /^[^?\n]{1,600}\??$/u.test(reply.text));
          } catch (error) {
            row.failure = Number.isInteger(error?.status) ? 'HTTP ' + error.status :
              ['AbortError', 'TimeoutError'].includes(error?.name) ? 'timeout' : 'request';
          }
          row.complete = Math.round(performance.now() - row.started);
          rows.push(row);
          report({ route, name, round: round + 1, firstModelTextMs: row.first ?? null, completeMs: row.complete, tokens: summarize([row]).tokens,
            outcome: row.failure ?? (row.fallback ? 'fallback' : row.sane ? 'ok' : row.success ? 'check' : 'failed') });
        }
      }
    }
    return Object.fromEntries(routes.map(route => [route, summarize(rows.filter(row => row.route === route))]));
  } finally {
    delete globalThis.__bioAskBenchmark;
    await vite.close();
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    live: { type: 'boolean' }, 'subscription-fast': { type: 'boolean' }, route: { type: 'string', default: 'both' }, rounds: { type: 'string', default: '3' }
  } });
  const routes = values.route === 'both' ? ['api', 'subscription'] : [values.route];
  const rounds = Number(values.rounds);
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 20 || !routes.every(route => ['api', 'subscription'].includes(route))) {
    throw new Error('Invalid options');
  }
  if (!values.live) {
    console.log('No calls made. Use --live with --rounds=1..20 and --route=both|api|subscription.');
    return;
  }
  if (values['subscription-fast']) {
    if (values.route !== 'subscription') throw new Error('Fast mode requires subscription only');
    options.speed = 'fast';
  }
  const { loadEnv } = await import('vite');
  const keys = routes.flatMap(route => route === 'api' ? ['OPENAI_API_KEY'] : ['LLM_AUTH_URL', 'LLM_AUTH_API_KEY']);
  const local = loadEnv('tutor-live', process.cwd(), keys);
  for (const key of keys) {
    if (!process.env[key]) process.env[key] = local[key] ?? '';
    if (!process.env[key]?.trim()) {
      console.error('Missing ' + key);
      process.exitCode = 1;
      return;
    }
  }
  Object.assign(process.env, { TUTOR_MODEL: model, OPENAI_BASE_URL: apiBase, OPENAI_RESPONSES_WEBSOCKET_MODE: 'off',
    CHATGPT_RESPONSES_WEBSOCKET_MODE: 'off', CHATGPT_CODEX_ENDPOINT: '', LLM_PROXY_URL: '', OPENAI_LOG: 'off' });
  globalThis.fetch = transport(globalThis.fetch, routes.includes('subscription') ? new URL(process.env.LLM_AUTH_URL).origin : undefined);
  const result = await benchmark(routes, rounds, info => console.error(JSON.stringify(info)));
  console.log(JSON.stringify({ model, speed: options.speed, thinkingLevel: options.thinkingLevel, rounds, result }, null, 2));
  if (Object.values(result).some(summary => summary.success < summary.attempts)) process.exitCode = 1;
}

if (import.meta.main) main().catch(() => {
  console.error('Benchmark setup failed. Check the options and model configuration.');
  process.exitCode = 1;
});
