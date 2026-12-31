import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';
import { workflowPlugin } from 'workflow/sveltekit';
import appPackage from './package.json' with { type: 'json' };
import { pythonRuntimeAssets } from './src/lib/python/runtime-assets.ts';

const require = createRequire(import.meta.url);
const pythonRuntimeBytes = Object.fromEntries(pythonRuntimeAssets.map((asset) => [
  asset, statSync(require.resolve(`pyodide/${asset}`)).size
]));

// Static Svelte tooling already holds the config loader. Starting the workflow
// builder there would recursively await the same config and skip diagnostics.
const staticAnalysis = /(?:^|[/\\])(?:svelte-check|svelte-language-server)(?:[/\\]|$)/.test(process.argv[1] ?? '');

function builtCommit() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.trim() || spawnSync('git', ['rev-parse', '--verify', 'HEAD'], {
    encoding: 'utf8', timeout: 1_000, stdio: ['ignore', 'pipe', 'ignore']
  }).stdout?.trim();
  return commit && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(commit) ? commit.toLowerCase() : null;
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), ['SUPERVISOR_APP', 'BIO_DEV_AUTH_PROJECT']);
  const supervisor = env.SUPERVISOR_APP === '1';
  const liveDevelopment = command === 'serve' && Boolean(env.BIO_DEV_AUTH_PROJECT);
  const localSupervisor = liveDevelopment && supervisor;
  return {
    ...(liveDevelopment && { server: { host: '127.0.0.1', strictPort: true } }),
    ...(localSupervisor && { cacheDir: 'node_modules/.vite-supervisor' }),
    define: {
      __BIO_BUILD__: JSON.stringify({ version: appPackage.version, builtAt: new Date().toISOString(), commit: builtCommit() }),
      __BIO_PYTHON_BYTES__: JSON.stringify(pythonRuntimeBytes)
    },
    plugins: [
      sveltekit({
        ...(localSupervisor && { outDir: '.svelte-kit-supervisor' }),
        version: { name: appPackage.version, pollInterval: 0 },
        preprocess: vitePreprocess(),
        adapter: adapter({ runtime: 'nodejs24.x', regions: ['pdx1'], maxDuration: 240 })
      }),
      // The builder loads another SvelteKit instance, replacing the test server's env.
      ...(staticAnalysis || supervisor || mode === 'test' ? [] : [workflowPlugin()])
    ]
  };
});
