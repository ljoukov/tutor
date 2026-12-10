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
  <section class="continue" aria-label={opening ? 'Next problem' : undefined}
    aria-labelledby={opening ? undefined : 'next-title'}>
    <div class="card-details">
      <div class="problem-context">
        {#if !opening && primary}
          {#if primary.context}<p>{primary.context}</p>{/if}
          <DifficultyLabel difficulty={primary.difficulty} />
        {/if}
      </div>
      <div class="card-title">
        {#if opening}<div class="card-placeholder" role="status" aria-label="Finding your next problem"></div>
        {:else}<h2 id="next-title" title={primary?.heading}>{primary?.heading ?? 'Pick a problem'}</h2>{/if}
      </div>
    </div>
    <div class="card-action">
      {#if !opening}
        <a class="button start" href={primary?.href ?? '/curriculum?view=bank'}>
          {primary?.label ?? 'Problem bank'}<ArrowRight size={17} aria-hidden="true" />
        </a>
      {/if}
    </div>
  </section>
  <HomeDestinations />
  {#if preview?.example}
    <WorkedExample example={preview.example} previewHref={preview.href} />
  {/if}
</div>

<style>
  .home { max-width: 55rem; padding-block: clamp(1.65rem, 5vh, 3.4rem) 3rem; }
  header { margin-bottom: clamp(1.4rem, 3vw, 2.1rem); }
  .greeting { min-block-size: 1lh; margin: 0 0 .55rem; line-height: 1.55; color: var(--muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  h1 { font-size: clamp(2.5rem, 2.15rem + 2vw, 3.55rem); }
  .continue { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 1.25rem; padding: 1.15rem clamp(1.15rem, 3vw, 2rem); border: 1px solid var(--hero-line); border-radius: .7rem; background: var(--hero); }
  .card-details { display: grid; gap: .35rem; min-inline-size: 0; }
  .problem-context { display: flex; align-items: baseline; gap: .65rem; height: 1lh; font-size: .92rem; line-height: 1.4; }
  .problem-context p { color: var(--hero-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .card-title { block-size: 2lh; font-size: clamp(1.65rem, 1.45rem + 1vw, 2.15rem); line-height: 1.13; }
  .card-placeholder { inline-size: min(65%, 13rem); block-size: .52em; margin-block-start: .22em; background: var(--hero-line); border-radius: .15em; }
  .card-title h2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; font-size: inherit; line-height: inherit; }
  .card-action { min-block-size: 44px; inline-size: 12.25rem; max-inline-size: 100%; }
  .start { inline-size: 100%; gap: .65rem; min-height: 44px; background: var(--accent); color: var(--on-accent); border-color: transparent; white-space: nowrap; }
  .start:hover { background: var(--accent-hover); }
  @media (max-width: 540px) {
    .continue { grid-template-columns: minmax(0, 1fr); gap: .65rem; }
  }
</style>
