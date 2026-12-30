<script lang="ts">
  import { page } from '$app/state';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ListFilter from '@lucide/svelte/icons/list-filter';
  import { onMount } from 'svelte';
  import { curriculumBankHref, curriculumBankReturn, isCurriculumBank } from '#lib/curriculum/navigation.js';
  import { courseLessons } from '#lib/curriculum/topics.js';
  import CurriculumTopic from '#lib/components/sections/CurriculumTopic.svelte';
  import Techniques from '#lib/components/sections/Techniques.svelte';
  import CurriculumTopics from '#lib/components/sections/CurriculumTopics.svelte';
  import ExerciseBank from '#lib/components/sections/ExerciseBank.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  let ready = $state(false);
  onMount(() => { ready = true; });

  const current = $derived(page.shallow?.url ?? page.url);
  const location = $derived(ready ? current : new URL(current.pathname + current.search, 'https://bio.invalid'));
  const methods = $derived(location.searchParams.get('view') === 'techniques');
  const bank = $derived(isCurriculumBank(location));
  const selected = $derived(courseLessons.find((lesson) => lesson.id === location.searchParams.get('topic')));
  type Written = Awaited<PageProps['data']['written']>;
  let settled = $state.raw<{ source: Promise<Written>; result: Written }>();
  const written = $derived(data.written instanceof Promise
    ? settled?.source === data.written ? settled.result : undefined
    : data.written);
  const hasMoreText = $derived(written?.textRows.some(({ id, skillIds }) =>
    skillIds.some((skill) => skill === selected?.id) && !written.lessonText.some((row) => row.id === id)) ?? false);

  $effect(() => {
    const source = data.written;
    if (!(source instanceof Promise)) return;
    let disposed = false;
    void source.then((result) => {
      if (!disposed) settled = { source, result };
    }, () => {
      if (!disposed) settled = { source, result: { textRows: [], lessonText: [], unavailable: true } };
    });
    return () => { disposed = true; };
  });
</script>

<svelte:head><title>{bank ? 'Problem bank' : methods ? 'Techniques' : 'Explore'} · BIO</title></svelte:head>

<div class="page" id={bank ? 'exercises' : undefined}>
  <h1>Explore</h1>

  <nav class="views" aria-label="Explore views">
    <a href="/curriculum" aria-current={bank || methods ? undefined : selected ? 'location' : 'page'}>
      <BookOpen size={17} aria-hidden="true" /> Topics
    </a>
    <a href="/curriculum?view=techniques" aria-current={methods ? 'page' : undefined}>Techniques</a>
    <a href={bank ? curriculumBankReturn(location) ?? curriculumBankHref() : curriculumBankHref()} aria-current={bank ? 'page' : undefined}>
      <ListFilter size={17} aria-hidden="true" /> Problem bank
    </a>
  </nav>

  {#if methods}
    <Techniques />
  {:else if bank}
    <ExerciseBank textRows={written?.textRows} textUnavailable={written?.unavailable} />
  {:else if selected}
    {#key selected.id}
      <CurriculumTopic lesson={selected} text={written?.lessonText} textUnavailable={written?.unavailable} {hasMoreText} />
    {/key}
  {:else}
    <CurriculumTopics />
  {/if}
</div>

<style>
  .page { padding-block-start: max(2.75rem, min(5vw, 4rem)); }
  #exercises { scroll-margin-top: 4.5rem; }
  .views { display: flex; align-items: stretch; gap: clamp(.4rem, 2vw, 1rem); margin: .72rem 0 clamp(1.1rem, 3vw, 1.65rem); border-bottom: 1px solid var(--line); }
  .views a { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; padding: .38rem .72rem; border-bottom: 2px solid transparent; color: var(--muted); font-size: .94rem; font-weight: 620; text-decoration: none; }
  .views a:hover { color: var(--ink); background: var(--hover); border-radius: .3rem .3rem 0 0; }
  .views a[aria-current] { border-color: var(--link); color: var(--ink); }
  .views a[aria-current] :global(svg) { color: var(--link); }
  @media (max-width: 1000px) { #exercises { scroll-margin-top: 6.5rem; } }
  @media (max-width: 520px) {
    .views { gap: .2rem; flex-wrap: wrap; }
    .views a { font-size: .88rem; padding-inline: .4rem; }
    .views :global(svg) { display: none; }
  }
</style>
