<script lang="ts">
  import '@fontsource-variable/instrument-sans';
  import '@fontsource-variable/newsreader';
  import '@fontsource/ibm-plex-mono/400.css';
  import '@fontsource/ibm-plex-mono/500.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { announceSignOut } from '#lib/auth/browser-session.js';
  import type { LayoutProps } from './$types';
  let { children, data }: LayoutProps = $props();
  onMount(() => {
    if (!navigator.maxTouchPoints) return;
    // Safari emits these for a two-finger pinch even inside nested scrolling panes.
    const preventTouchZoom = (event: Event) => event.preventDefault();
    const options = { capture: true, passive: false };
    document.addEventListener('gesturestart', preventTouchZoom, options);
    document.addEventListener('gesturechange', preventTouchZoom, options);
    return () => {
      document.removeEventListener('gesturestart', preventTouchZoom, true);
      document.removeEventListener('gesturechange', preventTouchZoom, true);
    };
  });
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
