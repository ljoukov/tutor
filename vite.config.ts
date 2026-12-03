import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';
import { workflowPlugin } from 'workflow/sveltekit';

// Static Svelte tooling already holds the config loader. Starting the workflow
// builder there would recursively await the same config and skip diagnostics.
const staticAnalysis = /(?:^|[/\\])(?:svelte-check|svelte-language-server)(?:[/\\]|$)/.test(process.argv[1] ?? '');

export default defineConfig(({ mode }) => {
  const supervisor = loadEnv(mode, process.cwd(), 'SUPERVISOR_APP').SUPERVISOR_APP === '1';
  return {
    plugins: [
      sveltekit({
        preprocess: vitePreprocess(),
        adapter: adapter({ runtime: 'nodejs24.x', regions: ['pdx1'], maxDuration: 240 })
      }),
      // The builder loads another SvelteKit instance, replacing the test server's env.
      ...(staticAnalysis || supervisor || mode === 'test' ? [] : [workflowPlugin()])
    ]
  };
});
