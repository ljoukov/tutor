<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficulty } from '#lib/curriculum/difficulty.js';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { skillById } from '#lib/curriculum/skills.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import DailyWelcome from '#lib/components/focus/DailyWelcome.svelte';
  import HomeDestinations from '#lib/components/HomeDestinations.svelte';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import WorkedExample from '#lib/components/sections/WorkedExample.svelte';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';

  const practice = getProgress();
  const paper = getPaperLock();
  const next = $derived(chooseNextExercise(practice.progress, practice.recommendation, undefined, practice.now));
  const opening = $derived(!paper.active && (paper.status === 'loading' || !practice.progressReady));
  const practiced = $derived(!!practice.recommendation || Object.keys(practice.progress).length > 0);
  const preview = $derived(!opening && !paper.active && next && next.kind !== 'check' && next.kind !== 'transfer' && next.lesson
    ? { example: walkthroughs[next.lesson.id], href: '/curriculum?topic=' + next.lesson.id + '#worked-example' }
    : null);
  const primary = $derived(paper.active
    ? { heading: paper.active.year + ' paper', context: 'Timed sitting', label: 'Resume sitting',
        href: '/curriculum/papers/sit/' + paper.active.year + '?' + new URLSearchParams({ attempt: paper.active.id }) }
    : next ? {
      heading: next.question.title,
      difficulty: codingDifficulty(next.question.id),
      context: next.kind === 'transfer' ? 'Mixed practice' : next.lesson ? skillById(next.lesson.id)?.title ?? next.lesson.title : '',
      label: practice.progress[next.question.id]?.solved ? 'Revisit problem' : practiced ? 'Continue practice' : 'Start practice',
      href: next.href
    }
    : null);
</script>

<svelte:head><title>BIO practice</title></svelte:head>

<div class="page home">
  <header>
    <p class="greeting"><DailyWelcome fallback="British Informatics Olympiad · Round 1" /></p>
    <h1>BIO practice</h1>
  </header>
  <section class="continue" class:pending={opening} aria-label={opening || !primary ? 'Next problem' : undefined}
    aria-labelledby={!opening && primary ? 'next-title' : undefined}>
    {#if opening}
      <LoadingStatus label="Finding your next problem…" />
    {:else if primary}
      <div class="card-details">
        <div class="problem-context">
          {#if primary.context}<p>{primary.context}</p>{/if}
          <DifficultyLabel difficulty={primary.difficulty} />
        </div>
        <h2 id="next-title" title={primary.heading}>{primary.heading}</h2>
      </div>
      <a class="button start" href={primary.href}>{primary.label}<ArrowRight size={17} aria-hidden="true" /></a>
    {:else}
      <h2>Pick a problem</h2>
      <a class="button start" href="/curriculum?view=bank">Problem bank<ArrowRight size={17} aria-hidden="true" /></a>
    {/if}
  </section>
  <HomeDestinations />
  {#if preview?.example}
    <WorkedExample example={preview.example} previewHref={preview.href} />
  {/if}
</div>

<style>
  .home { max-width: 55rem; padding-block: clamp(1.65rem, 5vh, 3.4rem) 3rem; }
  header { margin-bottom: clamp(1.4rem, 3vw, 2.1rem); }
  .greeting { margin: 0 0 .55rem; line-height: 1.55; color: var(--muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  h1 { font-size: clamp(2.5rem, 2.15rem + 2vw, 3.55rem); }
  .continue { display: flex; align-items: center; justify-content: space-between; gap: 1.25rem; block-size: 9rem; padding: 1.15rem clamp(1.15rem, 3vw, 2rem); border: 1px solid var(--hero-line); border-radius: .7rem; background: var(--hero); }
  .card-details { min-inline-size: 0; }
  .problem-context { display: flex; align-items: baseline; gap: .65rem; min-height: 1.26rem; margin-bottom: .35rem; }
  .problem-context p { color: var(--hero-muted); font-size: .92rem; line-height: 1.35; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  h2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; font-size: clamp(1.65rem, 1.45rem + 1vw, 2.15rem); }
  .start { flex: none; gap: .65rem; min-height: 44px; background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .start:hover { background: var(--accent-hover); }
  @media (max-width: 540px) {
    .continue { align-items: start; flex-direction: column; gap: .65rem; block-size: 11.35rem; }
    .card-details { max-inline-size: 100%; }
    .continue.pending { justify-content: center; }
  }
</style>
