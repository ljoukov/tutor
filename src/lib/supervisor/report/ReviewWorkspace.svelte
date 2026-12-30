<script lang="ts">
  import { invalidate } from '$app/navigation';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import DifficultyNote from '#lib/components/DifficultyNote.svelte';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import { problemUrl, reportUrl } from '#lib/supervisor/report/format.js';
  import ProblemStatement from '#lib/supervisor/report/ProblemStatement.svelte';
  import ProblemReplay from '#lib/supervisor/report/ProblemReplay.svelte';
  import SolutionReview from '#lib/components/quality/SolutionReview.svelte';
  import type { ReplayPage, ReviewProblem } from '#lib/supervisor/replay.js';
  import type { StudentIdentity } from '#lib/supervisor/report.js';

  let { data }: { data: { problem: ReviewProblem; student: StudentIdentity; date: string | null; replay: Promise<ReplayPage | null> } } = $props();
  const historyTitle = $derived(data.problem.kind === 'ask' ? 'Conversation history' : 'Problem history');
  const reviewing = $derived(data.problem.kind === 'coding' && page.url.searchParams.get('view') === 'quality');
  const eventId = $derived(page.url.searchParams.get('event'));
</script>

<svelte:head><title>{data.problem.title} · BIO Supervisor</title></svelte:head>
<div class="page review" class:reviewing>
  <header>
    <a href={reportUrl(data.student.uid, data.date, 7)}><ArrowLeft size={15} aria-hidden="true"/>{data.student.name}</a>
    <div class="title"><h1>{data.problem.title}</h1><span><DifficultyLabel rating={data.problem.rating} /></span></div>
    <DifficultyNote reason={data.problem.rating?.reason} />
    {#if reviewing}
      <a href={problemUrl(data.student.uid, data.problem.id, eventId ?? undefined, data.date)}>View problem history</a>
    {:else if data.problem.kind !== 'ask'}<a class="history-link" href="#review-history">Jump to history</a>{/if}
  </header>
  {#if reviewing}
    <details>
      <summary>Read the problem statement</summary>
      <ProblemStatement problem={data.problem} />
    </details>
  {/if}
  <div class="desk" class:general={data.problem.kind === 'ask'} class:reviewing>
    {#if !reviewing && data.problem.kind !== 'ask'}<ProblemStatement problem={data.problem} />{/if}
    <div id="review-history">
      {#await data.replay}
        <section class="status" aria-label={reviewing ? 'Code review' : historyTitle}><h2>{reviewing ? 'Code review' : historyTitle}</h2><LoadingStatus label="Loading history" compact /></section>
      {:then replay}
        {#if replay}
          {#key replay}
            {#if reviewing}
              {@const selected = replay.events[replay.selection]}
              {#if selected?.acceptedAttemptId && selected.id === eventId}
                <SolutionReview uid={data.student.uid} problemId={data.problem.id} attemptId={selected.acceptedAttemptId}
                  at={selected.at} snapshot={selected.snapshot} />
              {:else}
                <p role="status">This accepted submission could not be found.</p>
              {/if}
            {:else}
              <ProblemReplay {replay} uid={data.student.uid} problem={data.problem} date={data.date} />
            {/if}
          {/key}
        {:else}
          <section class="status" aria-label={historyTitle}><h2>{historyTitle}</h2>
            <p role="alert">Could not load this problem’s history.</p>
            <button type="button" class="button" onclick={() => invalidate('bio:supervisor-replay')}>Try again</button>
          </section>
        {/if}
      {/await}
    </div>
  </div>
</div>

<style>
  .review { max-width: 1224px; }
  header { margin-block-end: 1.35rem; }
  header a { display: inline-flex; align-items: center; gap: .45rem; min-height: 36px; color: var(--link); font-size: .9rem; }
  .title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .8rem; }
  h1 { font-size: clamp(2.15rem, 5vw, 3.8rem); overflow-wrap: anywhere; }
  .history-link { display: none; }
  #review-history { min-width: 0; }
  .desk { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); align-items: start; gap: clamp(1rem, 3vw, 2.5rem); }
  .desk.general { grid-template-columns: minmax(0, 48rem); }
  .desk.reviewing { grid-template-columns: minmax(0, 1fr); }
  .reviewing > header { margin-bottom: 0; line-height: 1.4; }
  .reviewing .title { align-items: center; }
  .reviewing :global(.difficulty-note) { max-inline-size: 46rem; }
  details { margin-bottom: .85rem; }
  summary { cursor: pointer; padding-block: .7rem; color: var(--link); font-weight: 620; line-height: 1.4; }
  .status { min-block-size: 27rem; border-top: 2px solid var(--line); padding-block-start: 1.1rem; }
  .status p { margin-block: 1rem; }
  @media (max-width: 820px) { .desk { grid-template-columns: minmax(0, 1fr); } .history-link { display: inline-flex; } }
</style>
