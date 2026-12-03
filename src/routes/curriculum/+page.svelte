<script lang="ts">
  import { page } from '$app/state';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import { onMount } from 'svelte';
  import { curriculumBankHref, isCurriculumBank } from '#lib/curriculum/navigation.js';
  import { courseLessons } from '#lib/curriculum/topics.js';
  import CurriculumTopic from '#lib/components/sections/CurriculumTopic.svelte';
  import CurriculumTopics from '#lib/components/sections/CurriculumTopics.svelte';
  import ExerciseBank from '#lib/components/sections/ExerciseBank.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  let ready = $state(false);
  onMount(() => { ready = true; });

  const bank = $derived(isCurriculumBank(ready ? page.url : new URL(page.url.pathname + page.url.search, 'https://bio.invalid')));
  const selected = $derived(courseLessons.find((lesson) => lesson.id === page.url.searchParams.get('topic')));
  const hasMoreText = $derived(data.textRows.some(({ id, skillIds }) =>
    skillIds.some((skill) => skill === selected?.id) && !data.lessonText.some((row) => row.id === id)));
</script>

<svelte:head><title>{bank ? 'Problem bank' : 'Explore'} · BIO</title></svelte:head>

<div class="page" id={bank ? 'exercises' : undefined}>
  <header class="heading">
    <h1 id={bank ? 'bank-heading' : undefined}>{bank ? 'Problem bank' : 'Explore'}</h1>
    <a class="paper-link" href="/curriculum/papers">Paper practice <ArrowRight size={16} aria-hidden="true" /></a>
  </header>

  <nav class="views" aria-label="Explore views">
    <a href="/curriculum" aria-current={bank ? undefined : selected ? 'location' : 'page'}>Topics</a>
    <a href={curriculumBankHref()} aria-current={bank ? 'page' : undefined}>Problem bank</a>
  </nav>

  {#if bank}
    <ExerciseBank textRows={data.textRows} />
  {:else if selected}
    {#key selected.id}<CurriculumTopic lesson={selected} text={data.lessonText} {hasMoreText} {ready} />{/key}
  {:else}
    <CurriculumTopics />
  {/if}
</div>

<style>
  #exercises { scroll-margin-top: 4.5rem; }
  .heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .25rem 1rem; }
  .paper-link { display: inline-flex; align-items: center; gap: .35rem; min-height: 44px; color: var(--link); text-decoration: none; font-size: .91rem; font-weight: 640; }
  .paper-link:hover { text-decoration: underline; text-underline-offset: .2em; }
  .views { display: flex; align-items: stretch; gap: .88rem; margin: .72rem 0 clamp(1.1rem, 3vw, 1.65rem); border-bottom: 1px solid var(--line); }
  .views a { display: inline-flex; align-items: center; min-height: 44px; padding: .38rem .42rem; border-bottom: 2px solid transparent; color: var(--muted); font-size: .94rem; font-weight: 620; text-decoration: none; }
  .views a:hover { color: var(--ink); background: var(--hover); }
  .views a[aria-current] { border-color: var(--link); color: var(--ink); }
  @media (max-width: 1000px) { #exercises { scroll-margin-top: 6.5rem; } }
  @media (max-width: 470px) {
    .heading h1 { font-size: clamp(1.9rem, 7.8vw, 2.55rem); }
    .paper-link { font-size: .83rem; }
  }
  @media (max-width: 360px) {
    .heading:has(#bank-heading) { column-gap: .5rem; }
    #bank-heading { font-size: 1.75rem; }
  }
</style>
