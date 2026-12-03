<script lang="ts">
  import '@fontsource-variable/instrument-sans';
  import '@fontsource-variable/newsreader';
  import '@fontsource/ibm-plex-mono/400.css';
  import '@fontsource/ibm-plex-mono/500.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import { provideProgress } from '#lib/progress/context.svelte.ts';
  import type { LayoutProps } from './$types';

  let { children, data }: LayoutProps = $props();
  const practice = provideProgress();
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

<AppHeader user={data.user} authConfigured={data.authConfigured} />
<main id="main-content" tabindex="-1">
  {@render children()}
</main>
