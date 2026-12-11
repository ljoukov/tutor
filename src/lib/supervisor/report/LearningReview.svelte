<script lang="ts">
  import { invalidate } from '$app/navigation';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import type { ReviewProblem, SupervisorAnalysis } from '#lib/server/supervisor-analysis.js';
  import { problemUrl } from './format.js';

  let { analysis, uid, date }: {
    analysis: Promise<SupervisorAnalysis | null>; uid: string; date: string | null;
  } = $props();

  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const eventDay = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
  });
</script>

{#snippet problemLink(problem: ReviewProblem, event?: string, description?: string)}
  {@const rating = problem.rating}
  <a class="problem-link" href={problemUrl(uid, problem.id, event, date)}
    aria-label={description ?? (rating ? problem.title + ' · ' + rating.difficulty + ' ' + rating.score : undefined)}>
    <span>{problem.title}</span>
    {#if rating}
      <span class="problem-rating">
        <DifficultyLabel {rating} compact />
      </span>
    {/if}
  </a>
{/snippet}

<section aria-labelledby="learning-review">
  <h2 id="learning-review">Learning review</h2>
  {#await analysis}
    <div class="status">
      <LoadingStatus label="Loading learning review" compact />
      <div class="placeholder" aria-hidden="true"></div>
    </div>
  {:then review}
    {#if !review}
      <div class="status">
        <p role="alert">Could not load the learning review.</p>
        <button class="button" type="button" onclick={() => invalidate('bio:supervisor-analysis')}>Try again</button>
      </div>
    {:else if review.picks.length || (review.assessment?.observation && review.evidence.length)}
      <div class="review-grid">
        {#if review.picks.length}
          <section class="recommendation" aria-labelledby="next-problems">
            <h3 id="next-problems">Next problems</h3>
            <ol class="picks">
              {#each review.picks as pick, index (pick.id)}
                <li class:primary={index === 0}>
                  {@render problemLink(pick)}
                  {#if index === 0 && review.rationale}<p>{review.rationale}</p>{/if}
                  {#if index === 0 && review.assessment?.nextCheck}
                    <dl class="next-check">
                      <div><dt>Look for</dt><dd>{review.assessment.nextCheck.successCheck}</dd></div>
                      <div><dt>If stuck</dt><dd>{review.assessment.nextCheck.ifBlocked}</dd></div>
                    </dl>
                  {/if}
                </li>
              {/each}
            </ol>
          </section>
        {/if}
        {#if review.assessment?.observation && review.evidence.length}
          <section class="evidence" aria-labelledby="learning-evidence">
            <h3 id="learning-evidence">What the work shows</h3>
            <p>{review.assessment.observation.text}</p>
            <ul class="sources" aria-label="Evidence">
              {#each review.evidence as source (source.event)}
                {@const timestamp = eventDay.format(new Date(source.at)) + ' UTC'}
                {@const rating = source.problem.rating}
                <li>
                  {@render problemLink(source.problem, source.event, [
                    source.problem.title, rating && (rating.difficulty + ' ' + rating.score), source.label, timestamp
                  ].filter(Boolean).join(' · '))}
                  <span class="source-date">{source.label} · <time datetime={source.at}>{timestamp}</time></span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      </div>
      <footer class="meta">
        {#if review.pending}
          <span>Updated review pending</span>
        {:else if review.updatedAt}
          <span>Updated <time datetime={review.updatedAt}>{day.format(new Date(review.updatedAt))}</time></span>
        {/if}
      </footer>
    {:else}
      <div class="status">
        <p>{review.pending ? 'The first learning review is pending.' : 'A learning review appears after a practice submission is analysed.'}</p>
      </div>
    {/if}
  {/await}
</section>

<style>
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); margin-bottom: .8rem; }
  h3 { font-size: .96rem; font-weight: 700; margin: 0 0 .65rem; }
  p { margin: .3rem 0 0; line-height: 1.55; }
  .review-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; gap: 1rem clamp(1rem, 3vw, 2rem); }
  .review-grid:has(> :only-child) { grid-template-columns: minmax(0, 44rem); }
  .recommendation { background: var(--hero); border: 1px solid var(--hero-line); padding: clamp(.8rem, 2vw, 1.2rem); border-radius: .55rem; }
  .picks, .sources { list-style: none; padding: 0; margin: 0; }
  .picks > li + li { border-top: 1px solid var(--hero-line); margin-top: .55rem; padding-top: .55rem; }
  .problem-link { display: inline-flex; align-items: baseline; flex-wrap: wrap; gap: .16rem .5rem; font-weight: 640; color: var(--link); text-underline-offset: .18em; max-width: 100%; overflow-wrap: anywhere; }
  .problem-rating { white-space: nowrap; }
  .primary > .problem-link { font: 560 clamp(1.35rem, 2.8vw, 1.8rem)/1.17 var(--display); }
  .primary > p { margin-top: .55rem; }
  .next-check { display: grid; gap: .55rem; margin: .8rem 0 0; padding-inline-start: .7rem; border-inline-start: 2px solid var(--hero-line); font-size: .9rem; }
  .next-check dt { font-weight: 690; }
  .next-check dd { line-height: 1.45; margin: .1rem 0 0; }
  .evidence { padding: .8rem 0; border-top: 1px solid var(--line); }
  .evidence p { overflow-wrap: anywhere; }
  .sources { margin-top: .65rem; }
  .sources li { margin-top: .5rem; }
  .sources a { font-size: .87rem; }
  .source-date { display: block; color: var(--muted); font-size: .77rem; margin-top: .13rem; }
  .meta { color: var(--muted); font-size: .82rem; line-height: 1.5; margin-top: .55rem; }
  .meta:empty { display: none; }
  .status { min-block-size: 8rem; padding-block: .4rem; }
  .status button { margin-top: .6rem; }
  .placeholder { margin-top: .7rem; max-width: 42rem; height: 4rem; border-radius: .4rem; background: var(--hero); }
  @media (max-width: 720px) { .review-grid { grid-template-columns: minmax(0, 1fr); } }
  @media (any-pointer: coarse) { .problem-link { min-height: 44px; align-content: center; } }
</style>
