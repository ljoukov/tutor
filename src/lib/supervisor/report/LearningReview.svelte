<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import type { SupervisorAnalysis } from '#lib/server/supervisor-analysis.js';
  import type { QualityEntry } from '#lib/supervisor/code-quality.js';
  import CodeQuality from './CodeQuality.svelte';
  import ProblemLink from './ProblemLink.svelte';

  let { analysis, quality, uid, date }: {
    analysis: Promise<SupervisorAnalysis | null>; quality: Promise<QualityEntry[] | null>;
    uid: string; date: string | null;
  } = $props();

  const labels = {
    empty: 'No submissions yet', queued: 'Review queued', running: 'Review running', retrying: 'Retry scheduled',
    stalled: 'Review stalled', outdated: 'Review needs updating', fallback: 'Analysis unavailable', ready: 'Review complete'
  };
  const eventDay = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
  });
  const timestamp = (at: string) => eventDay.format(new Date(at)) + ' UTC';

  let review = $state.raw<SupervisorAnalysis>();
  let entries = $state.raw<QualityEntry[]>();
  let qualityFailed = $state(false);
  let failure = $state('');
  let request = $state<'GET' | 'POST'>();
  const busy = $derived(Boolean(review?.pending || review?.qualityPending));
  let controller: AbortController;
  let revision = 0;
  let historyRevision = 0;

  // The parent keys this view by account. Keep the last verified results during a refresh.
  $effect(() => {
    const initial = analysis;
    const history = quality;
    controller = new AbortController();
    const current = ++revision;
    const currentHistory = ++historyRevision;
    request = undefined;
    failure = '';
    void initial.then((value) => {
      if (current !== revision) return;
      if (value) review = value;
      else failure = 'Could not load the learning review.';
    });
    void history.then((value) => {
      if (currentHistory !== historyRevision) return;
      qualityFailed = !value;
      if (value) entries = value;
    });
    return () => { revision++; historyRevision++; controller.abort(); };
  });

  async function update(method: 'GET' | 'POST') {
    if (request) return;
    const current = ++revision;
    request = method;
    failure = '';
    try {
      const response = await fetch('/student/' + encodeURIComponent(uid) + '/learning-review', {
        method, redirect: 'error', cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)])
      });
      if (!response.ok) throw new Error();
      const value: SupervisorAnalysis & { quality?: QualityEntry[] | null } = await response.json();
      if (current !== revision) return;
      review = value;
      if (value.quality !== undefined) {
        historyRevision++;
        qualityFailed = value.quality === null;
        if (value.quality) entries = value.quality;
      }
    } catch {
      if (current === revision) failure = method === 'POST'
        ? 'Could not confirm that the review started. Check its status before trying again.'
        : 'Could not refresh the review status.';
    } finally {
      if (current === revision) request = undefined;
    }
  }

  $effect(() => {
    if (!busy || request || failure) return;
    const timer = setTimeout(() => void update('GET'), 5000);
    return () => clearTimeout(timer);
  });
</script>

<CodeQuality {uid} {entries} refreshing={review?.qualityPending ?? false}
  unavailable={qualityFailed} retry={() => void update('GET')} />

<section class="learning" aria-labelledby="learning-review">
  <header>
    <h2 id="learning-review">Learning review</h2>
    <button type="button" class="button" disabled={!review || review.status === 'empty' || busy || !!request || !!failure}
      onclick={() => void update('POST')}>
      <RefreshCw size={15} aria-hidden="true" />
      {request === 'POST' ? 'Starting…' : busy ? 'Review in progress' : 'Run review'}
    </button>
  </header>
  {#if failure}
    <div class="error">
      <p role="alert">{failure}</p>
      <button class="button" type="button" onclick={() => void update('GET')}>{review ? 'Check status' : 'Try again'}</button>
    </div>
  {/if}
  {#if !review && !failure}
    <div class="status">
      <LoadingStatus label="Loading learning review" compact />
      <div class="placeholder" aria-hidden="true"></div>
    </div>
  {:else if review}
    <div class="meta" role="status">
      <strong class:ready={review.status === 'ready'}>{labels[review.status]}</strong>
      {#if review.updatedAt}
        <span>Last run <time datetime={review.updatedAt}>{timestamp(review.updatedAt)}</time></span>
      {/if}
      {#if review.latestAt}
        <span>Last submission <time datetime={review.latestAt}>{timestamp(review.latestAt)}</time></span>
      {/if}
    </div>
    {#if review.status === 'empty'}
      <p>A learning review starts after a coding submission or a graded written answer.</p>
    {:else}
      {#if review.qualityPending}
        <p class="note">Reviewing saved code.</p>
      {:else if review.qualityIncomplete}
        <p class="note">Some code reviews could not finish. Run the review again to check missing first solutions.</p>
      {/if}
      {#if review.status === 'fallback'}
        <p class="note">The last run could only suggest practice. Run the review again for a new assessment.</p>
      {:else if review.status === 'stalled' || review.status === 'outdated'}
        <p class="note">Run the review to update the assessment and check saved solutions.</p>
      {/if}
      {#if review.picksAdjusted}
        <p class="note">Suggestions have been adjusted for current progress.</p>
      {/if}
      <div class="review-grid">
        {#if review.picks.length}
          <section class="recommendation" aria-labelledby="next-problems">
            <h3 id="next-problems">Next problems</h3>
            <ol class="picks">
              {#each review.picks as pick, index (pick.id)}
                <li class:primary={index === 0}>
                  <div class="pick"><ProblemLink {uid} {date} problem={pick} /></div>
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
            {#if review.assessmentAt && (review.status !== 'ready' || review.assessmentAt !== review.updatedAt)}
              <p class="note">Assessment from <time datetime={review.assessmentAt}>{timestamp(review.assessmentAt)}</time></p>
            {/if}
            <p>{review.assessment.observation.text}</p>
            <ul class="sources" aria-label="Evidence">
              {#each review.evidence as source (source.event)}
                {@const at = timestamp(source.at)}
                {@const rating = source.problem.rating}
                <li>
                  <ProblemLink {uid} {date} problem={source.problem} event={source.event} description={[
                    source.problem.title, rating && (rating.difficulty + ' ' + rating.score), source.label, at
                  ].filter(Boolean).join(' · ')} />
                  <span class="source-date">{source.label} · <time datetime={source.at}>{at}</time></span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      </div>
    {/if}
  {/if}
</section>

<style>
  .learning { border-top: 1px solid var(--line); margin-top: clamp(1rem, 2.3vw, 1.8rem); padding-top: clamp(1rem, 2.3vw, 1.6rem); }
  header, .error { display: flex; align-items: center; justify-content: space-between; gap: .5rem; flex-wrap: wrap; }
  button { font-size: .86rem; }
  button:disabled { color: var(--muted); cursor: default; }
  .error { margin-block: .5rem; color: var(--editor-error); }
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); }
  h3 { font-size: .96rem; font-weight: 700; margin: 0 0 .65rem; }
  p { margin: .3rem 0 0; line-height: 1.55; }
  .review-grid { margin-top: .9rem; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; gap: 1rem clamp(1rem, 3vw, 2rem); }
  .review-grid:has(> :only-child) { grid-template-columns: minmax(0, 44rem); }
  .recommendation { background: var(--hero); border: 1px solid var(--hero-line); padding: clamp(.8rem, 2vw, 1.2rem); border-radius: .55rem; }
  .picks, .sources { list-style: none; padding: 0; margin: 0; }
  .picks > li + li { border-top: 1px solid var(--hero-line); margin-top: .55rem; padding-top: .55rem; }
  .pick { font-weight: 640; }
  .primary > .pick { font: 560 clamp(1.35rem, 2.8vw, 1.8rem)/1.17 var(--display); }
  .primary > p { margin-top: .55rem; }
  .next-check { display: grid; gap: .55rem; margin: .8rem 0 0; padding-inline-start: .7rem; border-inline-start: 2px solid var(--hero-line); font-size: .9rem; }
  .next-check dt { font-weight: 690; }
  .next-check dd { line-height: 1.45; margin: .1rem 0 0; }
  .evidence { padding: .8rem 0; border-top: 1px solid var(--line); }
  .evidence p { overflow-wrap: anywhere; }
  .sources { margin-top: .65rem; }
  .sources li { margin-top: .5rem; font-size: .87rem; }
  .source-date { display: block; color: var(--muted); font-size: .77rem; margin-top: .13rem; }
  .meta, .note { color: var(--muted); font-size: .87rem; line-height: 1.5; }
  .meta { display: flex; flex-wrap: wrap; gap: .25rem 1.1rem; margin-top: .55rem; }
  .meta strong { color: var(--amber); }
  .meta strong.ready { color: var(--sage); }
  .status { min-block-size: 8rem; padding-block: .4rem; }
  .placeholder { margin-top: .7rem; max-width: 42rem; height: 4rem; border-radius: .4rem; background: var(--hero); }
  @media (max-width: 720px) { .review-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
