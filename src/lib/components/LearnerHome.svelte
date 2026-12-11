<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficulty } from '#lib/curriculum/difficulty.js';
  import { choosePracticeRecommendations, type PracticeChoice } from '#lib/curriculum/next-exercise.js';
  import { skillById } from '#lib/curriculum/skills.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import DailyWelcome from '#lib/components/focus/DailyWelcome.svelte';
  import HomeDestinations from '#lib/components/HomeDestinations.svelte';
  import WorkedExample from '#lib/components/sections/WorkedExample.svelte';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';

  const practice = getProgress();
  const paper = getPaperLock();
  const opening = $derived(!paper.active && (paper.status === 'loading' || !practice.progressReady));
  const recommendations = $derived(paper.active ? [] : choosePracticeRecommendations(practice.progress, practice.recommendation, practice.now));
  const next = $derived(recommendations[0]);
  const alternatives = $derived(recommendations.slice(1));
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
      context: topic(next),
      label: practice.progress[next.question.id]?.solved ? 'Revisit problem' : practiced ? 'Continue practice' : 'Start practice',
      href: next.href
    }
    : { heading: 'Pick a problem', label: 'Problem bank', href: '/curriculum?view=bank' });

  function topic(choice: PracticeChoice) {
    const skill = skillById(choice.skillId);
    return choice.kind === 'transfer' ? (skill ? `Q${skill.track} · Mixed practice` : 'Mixed practice')
      : skill?.title ?? choice.lesson?.title ?? '';
  }
</script>

{#snippet difficultyBadge(difficulty: ReturnType<typeof codingDifficulty>)}
  {#if difficulty}
    <span class="difficulty-badge" title={difficulty + ' difficulty'}>
      <DifficultyLabel {difficulty} compact />
      <span class="sr-only">{difficulty} difficulty</span>
    </span>
  {/if}
{/snippet}

{#snippet choiceDetails(heading: string, context?: string, difficulty?: ReturnType<typeof codingDifficulty>, id?: string)}
  <div class="choice-details">
    {#if context}
      <p class="choice-topic"><span>{context}</span>{#if difficulty}&nbsp;{@render difficultyBadge(difficulty)}{/if}</p>
    {/if}
    <h2 class="choice-title" {id}>{heading}</h2>
  </div>
{/snippet}

{#snippet placeholder()}
  <div class="choice-details" aria-hidden="true"><span class="placeholder-topic"></span><span class="placeholder-title"></span></div>
{/snippet}

<svelte:head><title>BIO practice</title></svelte:head>

<div class="page home">
  <header>
    <p class="greeting"><DailyWelcome fallback="British Informatics Olympiad · Round 1" /></p>
    <h1>BIO practice</h1>
  </header>
  <section class="recommendations" aria-label="Recommended practice">
    {#if opening}
      <div class="choice continue" role="status" aria-label="Finding your next problem">
        {@render placeholder()}
        <span class="placeholder-action" aria-hidden="true"></span>
      </div>
      <div class="more-choices" aria-hidden="true">
        <div class="choice">{@render placeholder()}</div>
        <div class="choice">{@render placeholder()}</div>
      </div>
    {:else}
      <a class="choice continue" href={primary.href} aria-label={primary.label} aria-describedby="next-title">
        {@render choiceDetails(primary.heading, primary.context, primary.difficulty, 'next-title')}
        <span class="button primary choice-action">{primary.label}<ArrowRight size={16} aria-hidden="true" /></span>
      </a>
      {#if alternatives.length}
        <div class="more-choices" role="group" aria-label="More practice choices">
          {#each alternatives as choice (choice.question.id)}
            <a class="choice" href={choice.href}>
              {@render choiceDetails(choice.question.title, topic(choice), codingDifficulty(choice.question.id))}
              <ArrowRight class="choice-arrow" size={16} aria-hidden="true" />
            </a>
          {/each}
        </div>
      {/if}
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
  .greeting { min-block-size: 1lh; margin: 0 0 .55rem; line-height: 1.55; color: var(--muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  h1 { font-size: clamp(2.5rem, 2.15rem + 2vw, 3.55rem); }
  .recommendations {
    --row-gap: .5rem;
    --row-padding: .75rem;
    --row-inset: 1rem;
    border-block: 1px solid var(--line);
  }
  .choice {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: center;
    align-items: center;
    gap: var(--row-gap) var(--row-inset);
    min-block-size: 4.6875rem;
    padding: var(--row-padding) var(--row-inset);
    color: var(--ink);
    text-decoration: none;
  }
  .choice.continue { min-block-size: 5.875rem; padding-block: 1rem; background: var(--hero); }
  .more-choices .choice { border-block-start: 1px solid var(--line); }
  a.choice:hover { background: var(--hero-panel); }
  a.choice.continue:hover { background: var(--hover); }
  a.choice:hover .choice-action { background: var(--accent-hover); border-color: var(--accent-hover); }
  a.choice:focus-visible { outline-offset: -3px; }
  .choice-topic { color: var(--muted); font-size: .875rem; line-height: 1.3; overflow-wrap: anywhere; }
  .choice-title { margin-block-start: .25rem; font-size: clamp(1.24rem, 1.12rem + .4vw, 1.46rem); font-weight: 545; line-height: 1.12; overflow-wrap: anywhere; }
  .continue .choice-title { font-size: var(--section-title); }
  .choice-action { justify-self: start; white-space: nowrap; }
  .choice :global(.choice-arrow) { color: var(--muted); }
  .difficulty-badge { white-space: nowrap; }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .placeholder-topic, .placeholder-title, .placeholder-action { display: block; border-radius: .25rem; background: var(--line); }
  .placeholder-topic { inline-size: min(60%, 9rem); block-size: .5rem; margin-block: .35rem .6rem; }
  .placeholder-title { inline-size: min(80%, 13rem); block-size: .75rem; margin-block: .35rem; }
  .placeholder-action { inline-size: 10rem; block-size: 44px; border-radius: .42rem; }
  @media (max-width: 540px) {
    .recommendations { --row-inset: var(--row-padding); }
    .choice.continue { grid-template-columns: minmax(0, 1fr); min-block-size: 8.625rem; align-content: start; }
  }
  @media (max-width: 360px) {
    /* Reserve room for a title to wrap while keeping the action directly below it. */
    .choice.continue { min-block-size: 10.25rem; }
  }
</style>
