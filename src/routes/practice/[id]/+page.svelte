<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { page } from '$app/state';
  import StudyWorkbench from '#lib/components/workbench/StudyWorkbench.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const practice = getProgress();
  const query = $derived(data.lesson ? `?topic=${data.lesson.id}` : '');
</script>

<svelte:head><title>{data.question.title} · BIO Tutor</title></svelte:head>

<div class="practice-frame">
  <div class="toolbar">
    <a class="back" href={`/curriculum${query}`}>
      <ChevronLeft size={17} aria-hidden="true" /> {data.lesson?.title ?? 'Curriculum'}
    </a>
    <nav aria-label="Practice problems">
      {#if data.previous}
        <a href={`/practice/${data.previous}${query}`} aria-label="Previous problem"><ChevronLeft size={19} aria-hidden="true" /></a>
      {:else}
        <span aria-hidden="true"><ChevronLeft size={19} /></span>
      {/if}
      {#if data.next}
        <a href={`/practice/${data.next}${query}`} aria-label="Next problem"><ChevronRight size={19} aria-hidden="true" /></a>
      {:else}
        <span aria-hidden="true"><ChevronRight size={19} /></span>
      {/if}
    </nav>
  </div>
  <StudyWorkbench question={data.question} accountId={page.data.user?.id ?? null}
    onAttempt={(result) => practice.recordAttempt(data.question.id, result)} />
</div>

<style>
  .practice-frame { width: min(1500px, 100% - clamp(1.3rem, 4vw, 3.5rem)); margin: 0 auto; padding-bottom: 2rem; }
  .toolbar { display: flex; justify-content: space-between; align-items: center; padding-block: .7rem; color: var(--editor-ink); }
  .back { display: flex; align-items: center; gap: .25rem; font-weight: 640; text-decoration: none; min-height: 40px; }
  .back:hover { text-decoration: underline; }
  nav { display: flex; gap: .4rem; }
  nav :is(a, span) { display: grid; place-items: center; width: 42px; height: 40px; border: 1px solid var(--editor-line); border-radius: .3rem; background: var(--editor-panel); }
  nav a:hover { border-color: var(--editor-focus); }
  nav span { opacity: .4; }
</style>
