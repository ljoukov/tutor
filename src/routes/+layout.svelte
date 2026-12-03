<script lang="ts">
  import '@fontsource-variable/instrument-sans';
  import '@fontsource-variable/newsreader';
  import '@fontsource/ibm-plex-mono/400.css';
  import '@fontsource/ibm-plex-mono/500.css';
  import '../app.css';
  import { page } from '$app/state';
  import { announceSignOut } from '#lib/auth/browser-session.js';
  import type { LayoutProps } from './$types';
  let { children, data }: LayoutProps = $props();
  $effect(() => {
    if (!data.supervisorMode && !data.user && page.url.pathname === '/signed-out') announceSignOut();
  });
</script>

<svelte:head><link rel="icon" href="/favicon.svg" type="image/svg+xml" /></svelte:head>

{#if data.learnerShell && data.user}
  <data.learnerShell {data} user={data.user} {children} />
{:else}
  {@render children()}
{/if}
