<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import DifficultyNote from '#lib/components/DifficultyNote.svelte';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import { reportUrl } from '#lib/supervisor/report/format.js';
  import ProblemStatement from '#lib/supervisor/report/ProblemStatement.svelte';
  import ProblemReplay from '#lib/supervisor/report/ProblemReplay.svelte';
  import type { ReplayPage, ReviewProblem } from '#lib/supervisor/replay.js';
  import type { StudentIdentity } from '#lib/supervisor/report.js';

  let { data }: { data: { problem: ReviewProblem; student: StudentIdentity; date: string | null; replay: Promise<ReplayPage | null> } } = $props();
  const historyTitle = $derived(data.problem.kind === 'ask' ? 'Conversation history' : 'Problem history');
</script>

<svelte:head><title>{data.problem.title} · BIO Supervisor</title></svelte:head>
<div class="page review">
  <header>
    <a href={reportUrl(data.student.uid, data.date, 7)}><ArrowLeft size={15} aria-hidden="true"/>{data.student.name}</a>
    <div class="title"><h1>{data.problem.title}</h1><span><DifficultyLabel rating={data.problem.rating} /></span></div>
    <DifficultyNote reason={data.problem.rating?.reason} />
    {#if data.problem.kind !== 'ask'}<a class="history-link" href="#review-history">Jump to history</a>{/if}
  </header>
  <div class="desk" class:general={data.problem.kind === 'ask'}>
    {#if data.problem.kind !== 'ask'}<ProblemStatement problem={data.problem} />{/if}
    <div id="review-history">
      {#await data.replay}
        <section class="status" aria-label={historyTitle}><h2>{historyTitle}</h2><LoadingStatus label="Loading history" compact /></section>
      {:then replay}
        {#if replay}
          {#key replay}<ProblemReplay {replay} uid={data.student.uid} problem={data.problem} date={data.date} />{/key}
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
  .status { min-block-size: 27rem; border-top: 2px solid var(--line); padding-block-start: 1rem; }
  .status p { margin-block: 1rem; }
  @media (max-width: 820px) { .desk { grid-template-columns: minmax(0, 1fr); } .history-link { display: inline-flex; } }
</style>
