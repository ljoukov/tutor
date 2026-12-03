<script lang="ts">
  import '@fontsource-variable/instrument-sans';
  import '@fontsource-variable/newsreader';
  import '@fontsource/ibm-plex-mono/400.css';
  import '@fontsource/ibm-plex-mono/500.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import { provideProgress } from '#lib/progress/context.svelte.ts';

  let { children } = $props();
  const practice = provideProgress();
  onMount(practice.start);
</script>

<svelte:head>
  <meta name="description" content="Practise Python for Round One of the British Informatics Olympiad." />
  <meta name="theme-color" content="#f5f5ed" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
</svelte:head>

<AppHeader />
<main id="main-content" tabindex="-1">
  {@render children()}
</main>
