<script lang="ts">
  import '@fontsource-variable/instrument-sans';
  import '@fontsource-variable/newsreader';
  import '@fontsource/ibm-plex-mono/400.css';
  import '@fontsource/ibm-plex-mono/500.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { provideWorkspaceCommands } from '#lib/components/workbench/commands.svelte.ts';
  import { provideAsk } from '#lib/tutor/context.svelte.ts';
  import AskSurface from '#lib/components/AskSurface.svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import { provideProgress } from '#lib/progress/context.svelte.ts';
  import type { LayoutProps } from './$types';

  let { children, data }: LayoutProps = $props();
  const practice = provideProgress();
  const ask = provideAsk();
  provideWorkspaceCommands();
  onMount(() => {
    practice.setAccount(data.user?.id ?? null);
    return practice.start();
  });
  $effect(() => practice.setAccount(data.user?.id ?? null));
</script>

<svelte:head>
  <meta name="description" content="Practise Python for Round One of the British Informatics Olympiad." />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
</svelte:head>

<div class="app" class:workspace={page.url.pathname.startsWith('/practice/')}>
  <AppHeader user={data.user} authConfigured={data.authConfigured} />
  <div class="page-shell" class:open={ask.open}>
    <main id="main-content" tabindex="-1">
      {@render children()}
    </main>
    {#key data.user?.id ?? null}<AskSurface />{/key}
  </div>
</div>

<style>
  .app { --ask-width: 328px; --app-header-height: 69px; }
  .app.workspace { --app-header-height: 48px; }
  main { min-width: 0; }
  .workspace main { min-height: calc(100dvh - var(--app-header-height)); }
  @media (min-width: 1180px) { .page-shell.open { padding-inline-end: var(--ask-width); } }
</style>
