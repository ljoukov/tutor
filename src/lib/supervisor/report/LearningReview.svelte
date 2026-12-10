<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import type { AnalysisSource, ReviewClaim } from '#lib/progress/session-analysis.js';
  import type { SupervisorAnalysis } from '#lib/server/supervisor-analysis.js';
  import { problemUrl } from './format.js';

  type PlanStep = NonNullable<SupervisorAnalysis['plan']>['introduce'][number];

  let { analysis, uid, date }: {
    analysis: Promise<SupervisorAnalysis | null>; uid: string; date: string | null;
  } = $props();

  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const eventDay = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC'
  });
  const legacyLabels = { strength: 'Strength', progress: 'Progress', 'next-step': 'Next step', uncertainty: 'Open question' };
  const tracks = [1, 2, 3] as const;
  const coaching = {
    probe: 'Find the first step the student cannot explain yet.',
    trace: 'Have the student trace a small case.',
    reflect: 'Ask the student to explain a decision.',
    verify: 'Ask for an edge case or a check of what must stay true.',
    'fade-support': 'Let the student attempt it independently before offering a cue.'
  };

  function coverage({ from, to, coding, written, ask }: NonNullable<SupervisorAnalysis['assessment']>['covered']) {
    const dateRange = day.formatRange(new Date(from), new Date(to));
    const totals = [
      coding && (coding + (coding === 1 ? ' code submission' : ' code submissions')),
      written && (written + (written === 1 ? ' written answer' : ' written answers')),
      ask && (ask + (ask === 1 ? ' Ask turn' : ' Ask turns'))
    ].filter(Boolean);
    return [dateRange, ...totals].join(' · ');
  }
</script>

{#snippet sources(evidence: AnalysisSource[], titles: SupervisorAnalysis['sourceTitles'])}
  {#if evidence.length}
    <ul class="sources" aria-label="Evidence">
      {#each new Map(evidence.map((source) => [source.event, source])).values() as source (source.event)}
        {@const id = source.problemId ?? 'general-ask'}
        {@const timestamp = eventDay.format(new Date(source.at)) + ' UTC'}
        <li>
          <a href={problemUrl(uid, id, source.event, date)} aria-label={[titles[id], source.label, timestamp].filter(Boolean).join(' · ')}>
            {titles[id] ?? source.label} <ArrowUpRight size={12} aria-hidden="true" />
          </a>
          <span>{titles[id] ? source.label + ' · ' : ''}<time datetime={source.at}>{timestamp}</time></span>
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

{#snippet claim(finding: ReviewClaim, titles: SupervisorAnalysis['sourceTitles'])}
  <h4>{finding.title}</h4>
  <p>{finding.observation}</p>
  {@render sources(finding.evidence, titles)}
{/snippet}

{#snippet alternatives(picks: SupervisorAnalysis['picks'])}
  {#if picks.length > 1}
    <details class="alternatives">
      <summary>Other suggested problems</summary>
      <ul>
        {#each picks.slice(1) as candidate (candidate.id)}
          <li><a href={problemUrl(uid, candidate.id, undefined, date)}>{candidate.title}</a></li>
        {/each}
      </ul>
    </details>
  {/if}
{/snippet}

{#snippet trainingStep(step: PlanStep)}
  <p class="topic-name"><span>Q{step.track}</span> <strong>{step.title}</strong></p>
  <p>{step.why}</p>
  <p class="milestone"><strong>Milestone</strong> {step.milestone}</p>
{/snippet}

{#snippet roundOnePlan(review: SupervisorAnalysis)}
  {@const plan = review.plan}
  <section class="round-one-plan" aria-labelledby="round-one-plan">
    <h3 id="round-one-plan">Round One plan</h3>
    {#if plan && (plan.extend || plan.introduce.length || plan.checkpoint)}
      <div class="plan-grid">
        {#if plan.extend}
          <div class="plan-column">
            <h4>Build on current skills</h4>
            {@render trainingStep(plan.extend)}
            {@render sources(plan.extend.evidence, review.sourceTitles)}
          </div>
        {/if}
        {#if plan.introduce.length}
          <div class="plan-column">
            <h4>Open new topics</h4>
            <ul class="new-topics">
              {#each plan.introduce as step (step.topicId)}
                <li>{@render trainingStep(step)}</li>
              {/each}
            </ul>
          </div>
        {/if}
        {#if plan.checkpoint}
          <div class="plan-column">
            <h4>Contest checkpoint</h4>
            <p>{plan.checkpoint.action}</p>
            <p class="milestone"><strong>Ready when</strong> {plan.checkpoint.standard}</p>
          </div>
        {/if}
      </div>
    {/if}
    <details class="topic-coverage">
      <summary>Coding topic coverage</summary>
      {#if review.topics === null}
        <p class="coverage-description">Topic coverage is temporarily unavailable.</p>
      {:else}
        <div class="coverage-grid">
          {#each tracks as track}
            {@const topics = review.topics.filter((topic) => topic.track === track)}
            {@const untried = topics.filter((topic) => !topic.attempted)}
            <section aria-label={'Q' + track + ' topic coverage'}>
              <h4>Q{track}</h4>
              {#if untried.length}
                <p class="coverage-description">No coding submission recorded</p>
                <ul aria-label="Topics with no coding submission">
                  {#each untried as topic (topic.id)}<li>{topic.title}</li>{/each}
                </ul>
              {:else}
                <p class="coverage-description">Coding submissions recorded for all {topics.length} topics.</p>
              {/if}
            </section>
          {/each}
        </div>
      {/if}
    </details>
  </section>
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
    {:else if review.assessment || review.picks.length}
      {@const assessment = review.assessment}
      {@const profile = assessment && 'profile' in assessment ? assessment.profile : null}
      {@const next = review.picks[0]}
      {@const probe = next && review.source === 'model' && profile?.probe?.questionId === next.id ? profile.probe : null}
      {#if assessment}
        <p class="thesis">{assessment.summary}</p>
      {/if}
      {@render roundOnePlan(review)}
      <div class="review-grid">
        {#if profile && (profile.strengths.length || profile.growthEdge || profile.outlook)}
          <div class="assessment">
            {#if profile.strengths.length}
              <section class="judgment">
                <h3>Demonstrated strengths</h3>
                <ul class="strengths">
                  {#each profile.strengths as strength}
                    <li>{@render claim(strength, review.sourceTitles)}</li>
                  {/each}
                </ul>
              </section>
            {/if}
            {#if profile.growthEdge}
              <section class="judgment">
                <h3>Priority gap</h3>
                {@render claim(profile.growthEdge, review.sourceTitles)}
              </section>
            {/if}
            {#if profile.outlook}
              <section class="judgment">
                <h3>Near-term trajectory</h3>
                {@render claim(profile.outlook, review.sourceTitles)}
              </section>
            {/if}
          </div>
        {:else if assessment && 'findings' in assessment && assessment.findings.length}
          <details class="legacy">
            <summary>Notes from the previous review</summary>
            <ul class="strengths">
              {#each assessment.findings as finding}
                <li>
                  <h4>{legacyLabels[finding.kind]}</h4>
                  <p>{finding.observation}</p>
                  {@render sources(finding.evidence, review.sourceTitles)}
                </li>
              {/each}
            </ul>
          </details>
        {/if}

        {#if next}
          <article class="recommendation" aria-labelledby="next-diagnostic">
            <h3 id="next-diagnostic">{probe ? 'Next diagnostic' : review.source === 'fallback' ? 'Course recommendation' : 'Next problem'}</h3>
            <a class="pick" href={problemUrl(uid, next.id, undefined, date)}>{next.title}</a>
            {#if probe}
              <p>{probe.why}</p>
              <dl class="decision">
                <div><dt>Success check</dt><dd>{probe.successCheck}</dd></div>
                <div><dt>If ready to advance</dt><dd>{probe.ifReady}</dd></div>
                <div><dt>If they get stuck</dt><dd>{probe.ifBlocked}</dd></div>
              </dl>
            {:else if assessment && 'objective' in assessment && review.source === 'model'}
              <p>{assessment.objective}</p>
              <dl class="decision">
                <div><dt>Success check</dt><dd>{assessment.successCheck}</dd></div>
              </dl>
            {:else}
              <p>{review.rationale}</p>
            {/if}
            {@render alternatives(review.picks)}
          </article>
        {/if}
      </div>

      {#if assessment}
        <p class="coaching"><strong>Ask coaching focus</strong> {coaching[assessment.coaching]}</p>
      {/if}
      <footer class="meta">
        {#if assessment && (assessment.covered.coding || assessment.covered.written || assessment.covered.ask)}
          <span><strong>{profile ? 'Cited evidence' : 'Recorded evidence'}</strong> {coverage(assessment.covered)}</span>
        {/if}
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
      {@render roundOnePlan(review)}
    {/if}
  {/await}
</section>

<style>
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); margin-bottom: .8rem; }
  h3 { font-size: .92rem; font-weight: 700; margin: 0 0 .65rem; }
  h4 { font-size: 1.02rem; line-height: 1.35; font-weight: 660; margin: 0; }
  p { margin-top: .3rem; line-height: 1.5; }
  .thesis {
    max-width: 65ch; margin: 0 0 1.2rem;
    font: 520 clamp(1.22rem, 2.25vw, 1.6rem)/1.28 var(--display);
  }
  .round-one-plan {
    margin-block: 0 1.25rem; padding: .95rem clamp(.75rem, 2vw, 1.2rem); background: var(--panel);
    border: 1px solid var(--line); border-radius: .55rem; overflow-wrap: anywhere;
  }
  .round-one-plan h3 { font: 560 1.28rem/1.2 var(--display); margin-bottom: .65rem; }
  .plan-grid, .coverage-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .8rem 1.15rem; }
  .plan-column { border-top: 1px solid var(--line); padding-top: .55rem; font-size: .91rem; }
  .plan-column h4 { margin: 0 0 .35rem; color: var(--muted); font-size: .84rem; }
  .topic-name span { color: var(--muted); margin-inline-end: .24rem; font-size: .77rem; }
  .milestone { padding-inline-start: .55rem; border-inline-start: 2px solid var(--line); }
  .milestone strong { margin-inline-end: .1rem; }
  .new-topics { list-style: none; padding: 0; margin: 0; }
  .new-topics li + li { margin-block-start: .7rem; }
  .topic-coverage { margin-top: .55rem; }
  .topic-coverage summary { font-size: .84rem; min-height: 28px; padding-block: .2rem; }
  .coverage-grid { padding-top: .5rem; }
  .coverage-grid h4 { font-size: .87rem; }
  .coverage-grid ul { padding-inline-start: 1.05rem; margin: .25rem 0 0; font-size: .86rem; line-height: 1.45; }
  .coverage-description { color: var(--muted); font-size: .82rem; }
  .review-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); align-items: start; gap: 1.1rem clamp(1rem, 3vw, 2.3rem); }
  .review-grid:has(> :only-child) { grid-template-columns: minmax(0, 42rem); }
  .review-grid:empty, .meta:empty { display: none; }
  .judgment { padding-block: .8rem; border-top: 1px solid var(--line); }
  .judgment h3 { color: var(--muted); }
  .strengths { list-style: none; margin: 0; padding: 0; }
  .strengths > li + li { margin-top: .9rem; }
  .sources { display: flex; flex-wrap: wrap; gap: .4rem .95rem; margin: .5rem 0 0; padding: 0; list-style: none; }
  .sources li { border-inline-start: 2px solid var(--line); padding-inline-start: .55rem; min-width: 0; }
  .sources a, .alternatives a { color: var(--link); text-underline-offset: .18em; }
  .sources a { display: inline-flex; gap: .25rem; align-items: center; font-size: .84rem; font-weight: 620; }
  .sources a :global(svg) { flex: none; }
  .sources span { display: block; color: var(--muted); font-size: .75rem; margin-top: .13rem; }

  .recommendation { background: var(--hero); border: 1px solid var(--hero-line); padding: clamp(.9rem, 2vw, 1.3rem); border-radius: .55rem; }
  .pick { display: inline-block; font: 550 clamp(1.4rem, 3vw, 1.9rem)/1.12 var(--display); text-decoration-thickness: 1px; text-underline-offset: .16em; }
  .recommendation p { margin-top: .6rem; }
  .decision { margin: .8rem 0 0; }
  .decision > div { padding-block: .56rem; border-top: 1px solid var(--hero-line); }
  .decision > div:last-child { padding-bottom: 0; }
  .decision dt { font-size: .88rem; font-weight: 690; }
  .decision dd { margin: .22rem 0 0; line-height: 1.45; font-size: .93rem; }
  .alternatives { margin-top: .8rem; font-size: .85rem; }
  .alternatives ul { margin: .45rem 0 0; padding-inline-start: 1.25rem; }
  summary { cursor: pointer; color: var(--muted); }
  .legacy { border-top: 1px solid var(--line); padding-top: .7rem; }
  .legacy ul { margin-top: .7rem; }

  .coaching { font-size: .92rem; margin-top: .85rem; }
  .meta { display: flex; flex-wrap: wrap; gap: .2rem 1rem; color: var(--muted); font-size: .82rem; line-height: 1.5; margin-top: .55rem; }
  .meta strong, .coaching strong { margin-inline-end: .15rem; }
  .status { min-block-size: 8rem; padding-block: .4rem; }
  .status button { margin-top: .6rem; }
  .placeholder { margin-top: .7rem; max-width: 37rem; height: 4rem; border-radius: .4rem; background: var(--hero); }
  @media (max-width: 720px) { .review-grid { grid-template-columns: minmax(0, 1fr); } }
  @media (any-pointer: coarse) {
    .sources a, .alternatives a { min-height: 44px; display: inline-flex; align-items: center; }
    .topic-coverage summary { min-height: 44px; }
  }
</style>
