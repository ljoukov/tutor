<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { blindTitle } from '#lib/curriculum/check-mode.js';
  import { isRoundCheck } from '#lib/curriculum/round-one/index.js';
  import { choosePracticeRecommendations, resumeDraft, stepReturn, type PracticeChoice } from '#lib/curriculum/next-exercise.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import type { RecentDraft } from '#lib/progress/recommendations.svelte.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import DailyWelcome from '#lib/components/focus/DailyWelcome.svelte';
  import HomeDestinations from '#lib/components/HomeDestinations.svelte';

  const practice = getProgress();
  const paper = getPaperLock();
  const opening = $derived(!paper.active && (paper.status === 'loading' || !practice.progressReady));
  const recommendations = $derived(paper.active ? [] : choosePracticeRecommendations(practice.progress, practice.recommendation, practice.now));
  const account = $derived(page.data.user?.id);
  let mounted = $state(false);
  onMount(() => { mounted = true; });

  function recentEdit(id: string, saved: RecentDraft | null) {
    try {
      const local = JSON.parse(localStorage.getItem('bio:recent-draft:' + encodeURIComponent(id)) ?? 'null') as RecentDraft | null;
      if (local && (!saved || local.updatedAt >= saved.updatedAt)) return local;
    } catch { /* The account copy can still be resumed. */ }
    return saved;
  }
  const draft = $derived(mounted && !paper.active && account && practice.syncStatus !== 'locked'
    ? resumeDraft(practice.progress, recentEdit(account, practice.recentDraft), new Date(), practice.recommendation?.basedOnTextAt)
    : undefined);
  const returning = $derived(mounted && !paper.active && practice.progressReady && practice.syncStatus !== 'locked'
    ? stepReturn(account, practice.progress, new Date(), undefined, practice.recommendation?.basedOnTextAt)
    : undefined);
  const next = $derived(draft ?? returning ?? recommendations[0]);
  const alternatives = $derived(recommendations.filter(item => item.question.id !== next?.question.id).slice(0, 2));
  const practiced = $derived(!!practice.recommendation || Object.keys(practice.progress).length > 0);
  const primary = $derived(paper.active
    ? { heading: paper.active.year + ' paper', reason: 'Your timed sitting is in progress.', label: 'Resume sitting',
        href: '/curriculum/papers/sit/' + paper.active.year + '?' + new URLSearchParams({ attempt: paper.active.id }) }
    : next ? {
      heading: heading(next),
      rating: codingDifficultyRating(next.question.id),
      reason: draft?.reason ?? returning?.reason ?? explanation(recommendations[0]),
      label: draft ? 'Resume draft' : returning?.returnLabel ?? (practice.progress[next.question.id]?.solved ? 'Revisit problem'
        : isMixedCheck(next) ? 'Start mixed check' : practiced ? 'Continue practice' : 'Start practice'),
      href: next.href
    }
    : { heading: 'Choose a problem', label: 'Problem bank', href: '/curriculum?view=bank' });

  function isMixedCheck(choice: Pick<PracticeChoice, 'kind' | 'question'>) {
    return (choice.kind === 'check' || choice.kind === 'transfer') && isRoundCheck(choice.question.id) &&
      !practice.progress[choice.question.id];
  }

  function heading(choice: Pick<PracticeChoice, 'kind' | 'question'>) {
    if (choice.kind !== 'check' && choice.kind !== 'transfer') return choice.question.title;
    // Warm-ups have no independent assessment criterion. Keep the real
    // checks uncued even when an old course placement was ordinary practice.
    if (choice.kind === 'check' && !isRoundCheck(choice.question.id)) return choice.question.title;
    return blindTitle(choice.question);
  }

  function explanation(choice: PracticeChoice) {
    if (choice.kind === 'repair') {
      return choice.earlierCheck ? 'Revisit an earlier problem with a smaller step.' : 'Try a smaller step before you go back to your problem.';
    }
    if (choice.kind === 'check' && !isRoundCheck(choice.question.id)) return 'A short warm-up before a full problem.';
    if (isMixedCheck(choice)) {
      return choice.kind === 'transfer' ? choice.reason : 'Solve without hints to count this as “On my own”.';
    }
    if (choice.kind === 'check' || choice.kind === 'transfer' || choice.priority === 'return') return choice.reason;
    return choice.topic?.title ?? choice.reason;
  }
</script>

<svelte:head><title>BIO practice</title></svelte:head>

<div class="page home">
  <header>
    <p class="greeting"><DailyWelcome fallback="British Informatics Olympiad · Round 1" /></p>
    <h1>BIO practice</h1>
  </header>
  <section class="recommendations" aria-label="Recommended practice">
    {#if opening}
      <div class="continue" role="status" aria-label="Finding your next problem">
        <div aria-hidden="true"><span class="placeholder-title"></span><span class="placeholder-reason"></span></div>
        <span class="placeholder-action" aria-hidden="true"></span>
      </div>
      <div class="more" aria-hidden="true"></div>
    {:else}
      <a class="continue" href={primary.href} aria-label={primary.label} aria-describedby="next-title next-reason">
        <div>
          <h2 id="next-title">{primary.heading}{#if primary.rating} <DifficultyLabel rating={primary.rating} />{/if}</h2>
          <p id="next-reason">{primary.reason ?? ''}</p>
        </div>
        <span class="button primary choice-action">{primary.label}<ArrowRight size={16} aria-hidden="true" /></span>
      </a>
      <div class="more">
        {#if alternatives.length}
          <details>
            <summary>Other problems</summary>
            <div class="more-choices" role="group" aria-label="More practice choices">
              {#each alternatives as choice (choice.question.id)}
                <a href={choice.href}>
                  <span>{heading(choice)} <DifficultyLabel rating={codingDifficultyRating(choice.question.id)} /></span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              {/each}
            </div>
          </details>
        {/if}
      </div>
    {/if}
  </section>
  <HomeDestinations />
</div>

<style>
  .home { max-width: 55rem; padding-block: clamp(1.65rem, 5vh, 3.4rem) 3rem; }
  header { margin-bottom: clamp(1.4rem, 3vw, 2.1rem); }
  .greeting { min-block-size: 1lh; margin: 0 0 .55rem; line-height: 1.55; color: var(--muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  h1 { font-size: clamp(2.5rem, 2.15rem + 2vw, 3.55rem); }
  .recommendations { border-block: 1px solid var(--line); }
  .continue {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: center;
    align-items: center;
    gap: .8rem 1rem;
    min-block-size: 8.5rem;
    padding: .875rem 1.1rem;
    color: var(--ink);
    background: var(--hero);
    text-decoration: none;
  }
  a.continue:hover, .more-choices a:hover { background: var(--hover); }
  a.continue:hover .choice-action { background: var(--accent-hover); border-color: var(--accent-hover); }
  a:focus-visible { outline-offset: -3px; }
  #next-reason { margin-top: .38rem; color: var(--muted); font-size: .95rem; line-height: 1.35; overflow-wrap: anywhere; }
  h2 { font-size: var(--section-title); line-height: 1.12; overflow-wrap: anywhere; }
  h2 :global(.rated-label) { font-family: 'Instrument Sans Variable', sans-serif; letter-spacing: normal; vertical-align: middle; margin-inline-start: .22rem; }
  .choice-action { justify-self: start; white-space: nowrap; }
  .more { min-block-size: 2.75rem; }
  summary { width: fit-content; padding: .75rem .22rem; cursor: pointer; color: var(--link); font-size: .92rem; line-height: 1.25rem; }
  .more-choices a { text-decoration: none; display: flex; align-items: center; justify-content: space-between; gap: .75rem; min-block-size: 3rem; border-top: 1px solid var(--line); color: var(--ink); padding-inline: .45rem; }
  .more-choices :global(.rated-label) { margin-inline-start: .45rem; }
  .more-choices a :global(svg) { color: var(--link); flex: none; }
  .placeholder-title, .placeholder-reason, .placeholder-action { display: block; border-radius: .25rem; background: var(--line); }
  .placeholder-title { inline-size: min(80%, 13rem); block-size: 1.1rem; margin-block: .35rem; }
  .placeholder-reason { inline-size: min(75%, 16rem); block-size: .6rem; margin-block: .75rem .3rem; }
  .placeholder-action { inline-size: 10rem; block-size: 44px; border-radius: .42rem; }
  @media (max-width: 760px) {
    .continue { grid-template-columns: minmax(0, 1fr); min-block-size: 12rem; padding-inline: .8rem; }
  }
  @media (max-width: 430px) {
    .continue { min-block-size: 13.75rem; }
    h2 { font-size: 1.55rem; }
  }
  @media (max-width: 355px) {
    .continue { min-block-size: 15rem; }
  }
</style>
