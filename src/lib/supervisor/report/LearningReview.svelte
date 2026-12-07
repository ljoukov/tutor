<script lang="ts">
  import { invalidate } from '$app/navigation';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import type { SupervisorAnalysis } from '#lib/server/supervisor-analysis.js';
  import { problemUrl } from './format.js';

  let { analysis, uid, date }: {
    analysis: Promise<SupervisorAnalysis | null>; uid: string; date: string | null;
  } = $props();
  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const format = (value: string) => day.format(new Date(value));
  const labels = { strength: 'Strength', progress: 'Progress', 'next-step': 'Next step', uncertainty: 'Uncertainty' };
  const coaching = { probe: 'Find the first unresolved step', trace: 'Trace a small case', reflect: 'Explain a decision',
    verify: 'Check an edge case or invariant', 'fade-support': 'Practise independently with fewer cues' };
</script>

<section aria-labelledby="learning-review">
  <h2 id="learning-review">Learning review</h2>
  {#await analysis}
    <div class="status"><LoadingStatus label="Loading learning review" compact /></div>
  {:then review}
    {#if !review}
      <div class="status"><p role="alert">Could not load the learning review.</p>
        <button class="button" onclick={() => invalidate('bio:supervisor-analysis')}>Try again</button></div>
    {:else if review.assessment || review.picks.length}
      {@const assessment = review.assessment}
      <div class="review-grid">
        <article class="recommendation">
          <h3>Next problem</h3>
          {#if review.picks[0]}
            <a class="pick" href={problemUrl(uid, review.picks[0].id, undefined, date)}>{review.picks[0].title}</a>
            <p>{review.rationale}</p>
            {#if assessment && review.source === 'model' && assessment.objective !== review.rationale}<p>{assessment.objective}</p>{/if}
            {#if assessment && review.source === 'model'}<p><strong>Success check</strong> {assessment.successCheck}</p>{/if}
            {#if review.picks.length > 1}<details><summary>Other suggested problems</summary>
              <ul>{#each review.picks.slice(1) as pick (pick.id)}<li><a href={problemUrl(uid, pick.id, undefined, date)}>{pick.title}</a></li>{/each}</ul>
            </details>{/if}
          {:else}<p>No next problem was selected.</p>{/if}
        </article>
        <article class="assessment">
          <h3>Current ability and progress</h3>
          {#if assessment}
            <p>{assessment.summary}</p>
            <p class="meta">{assessment.confidence[0].toUpperCase() + assessment.confidence.slice(1)} confidence ·
              {format(assessment.covered.from)} to {format(assessment.covered.to)} ·
              {assessment.covered.coding} code submissions, {assessment.covered.written} written answers, {assessment.covered.ask} Ask turns</p>
            {#if assessment.findings.length}
              <ol>{#each assessment.findings as finding}
                <li><strong>{labels[finding.kind]}</strong><p>{finding.observation}</p>
                  <div class="sources">{#each finding.evidence as evidence (evidence.event)}
                    <a href={problemUrl(uid, evidence.problemId ?? 'general-ask', evidence.event, date)}>{evidence.label} · {format(evidence.at)}</a>
                  {/each}</div>
                </li>
              {/each}</ol>
            {/if}
            <p><strong>Ask coaching focus</strong> {coaching[assessment.coaching]}</p>
          {:else}<p>No model assessment is available for this recommendation yet.</p>{/if}
        </article>
      </div>
      <p class="meta footer">{#if review.updatedAt}Updated {format(review.updatedAt)}. {/if}{#if review.pending}New analysis pending. {/if}
        {review.source === 'fallback' ? 'Recommendation based on course rules.' : 'Assessment based on work recorded in BIO.'}</p>
    {:else}
      <div class="status"><p>{review.pending ? 'The first learning review is pending.' : 'A learning review appears after a practice submission is analysed.'}</p></div>
    {/if}
  {/await}
</section>

<style>
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); margin-bottom: .75rem; }
  h3 { font: inherit; font-size: .94rem; font-weight: 650; margin: 0 0 .5rem; }
  .review-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); align-items: start; gap: 1.2rem clamp(1rem, 3vw, 2.2rem); }
  .recommendation { background: var(--hero); border: 1px solid var(--hero-line); border-radius: .55rem; padding: .95rem 1rem; }
  .pick { font: 560 clamp(1.25rem, 3vw, 1.8rem)/1.15 var(--display); text-decoration-thickness: 1px; text-underline-offset: .18em; }
  p { margin: .5rem 0 0; line-height: 1.5; }
  .meta { color: var(--muted); font-size: .82rem; }
  .footer { margin-top: .9rem; }
  .assessment ol { list-style: none; margin: .8rem 0; padding: 0; }
  .assessment li { border-top: 1px solid var(--line); padding: .6rem 0; }
  .assessment li p { margin-top: .2rem; }
  strong { font-weight: 650; }
  details { margin-top: .7rem; }
  ul { margin: .35rem 0 0; padding-left: 1.3rem; }
  .sources { display: flex; flex-wrap: wrap; gap: .2rem .65rem; font-size: .82rem; }
  .status { min-height: 7.25rem; padding-top: .4rem; }
  .status button { margin-top: .6rem; }
  @media (max-width: 700px) { .review-grid { grid-template-columns: 1fr; } }
</style>
