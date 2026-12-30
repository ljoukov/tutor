<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import ProgressPapers from '#lib/components/sections/ProgressPapers.svelte';
  import WrittenProgress from '#lib/components/sections/WrittenProgress.svelte';
  import type { readPaperResults } from '#lib/server/paper-results.js';
  import type { SupervisorProgress } from '#lib/server/supervisor-reports.js';
  import type { TechniqueProgress } from '#lib/progress/round-one.js';
  import type { WrittenResult } from '#lib/progress/text-completion.js';
  import ProblemLink from './ProblemLink.svelte';

  let { uid, date, progress, paperMarks, written }: {
    uid: string;
    date: string | null;
    progress: Promise<SupervisorProgress | null>;
    paperMarks: ReturnType<typeof readPaperResults>;
    written: Promise<WrittenResult[] | null>;
  } = $props();

  // StudentReportView keys this component by account. Keep the previous result during a refresh.
  let last = $state.raw<SupervisorProgress>();
  let current = $state.raw<{ request: typeof progress; overview: SupervisorProgress | null }>();
  const latest = $derived(current?.request === progress ? current.overview : undefined);
  const overview = $derived(latest ?? last);
  const time = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
  const stageNames = { unstarted: 'Not checked yet', practised: 'Practised', solo: 'Independent', transfer: 'Used again' };
  const resultNames = { step: 'Step solved', practice: 'Solved', check: 'Independent check', transfer: 'Used again', attempt: 'Attempted' };
  const results = $derived(paperMarks.then(papers => ({ papers: papers ?? [], paperResultsUnavailable: papers === null })));
  let expanded = $state<Record<string, boolean>>({});

  $effect(() => {
    const request = progress;
    void request.then((overview) => {
      if (request !== progress) return;
      current = { request, overview };
      if (overview) last = overview;
    });
  });
</script>

{#snippet techniqueRow(technique: TechniqueProgress, report: SupervisorProgress)}
  {@const check = technique.nextCheck && report.problems[technique.nextCheck]}
  {@const focus = report.criteria[technique.id]}
  {@const writtenProblem = technique.written && report.problems[technique.written.id]}
  <li class="technique">
    <div class="line">
      <h4>{technique.title}</h4>
      {#if technique.attempted}
        <span class="stage" data-stage={technique.stage}>{stageNames[technique.stage]}</span>
      {/if}
      {#if technique.reviewDue}<strong class="due">Review due</strong>{/if}
    </div>
    <p class="criterion">{focus.criterion}</p>
    {#each technique.evidence as item (item.attemptId)}
      {@const problem = report.problems[item.id]}
      <div class="evidence">
        {#if problem}
          <ProblemLink {uid} {date} {problem} event={'saved-' + item.attemptId} />
        {/if}
        <span>{resultNames[item.kind]}{item.assistance === 'used' ? ' with help' : ''}</span>
        <time datetime={item.at}>{time.format(Date.parse(item.at))} UTC</time>
      </div>
    {/each}
    {#if technique.written && writtenProblem}
      <div class="evidence">
        <ProblemLink {uid} {date} problem={writtenProblem} />
        <span>Written · {technique.written.verdict}</span>
      </div>
    {/if}
    {#if check}
      <div class="evidence"><span>Next check</span><ProblemLink {uid} {date} problem={check} /></div>
    {:else if technique.stage !== 'transfer' || technique.reviewDue}
      <p class="availability">{focus.hasCheck ? 'No fresh check available yet' : 'No separate coding check'}</p>
    {/if}
  </li>
{/snippet}

<section aria-labelledby="coding-progress">
  <h2 id="coding-progress">Round One progress</h2>
  <div class="coverage" aria-busy={latest === undefined}>
    {#if overview}
      <div class="summary">
        <div>
          <h3>Topics practised</h3>
          <p class="total">{overview.covered}<span>/ {overview.total}</span></p>
        </div>
        <div class="totals">
          <span class="solved">{overview.solved} coding {overview.solved === 1 ? 'problem' : 'problems'} solved</span>
          {#if overview.steps}<span> · {overview.steps} {overview.steps === 1 ? 'stepping stone' : 'stepping stones'}</span>{/if}
          {#if overview.covered}
            <p>Techniques · {overview.techniques.practised} practised · {overview.techniques.solo} independent · {overview.techniques.transfer} used again</p>
          {/if}
        </div>
      </div>
      {#if overview.steps}<p class="rule">Stepping stones count towards problems solved. Topic practice starts with a full problem.</p>{/if}
      {#each overview.tracks as track (track.number)}
        <details class="track" data-track={track.number}>
          <summary>
            <span class="name"><ChevronRight size={16} aria-hidden="true"/><b>Q{track.number}</b> {track.title}</span>
            <span class="rail" style:--cells={track.skills.length} aria-hidden="true">
              {#each track.skills as topic (topic.id)}
                <span class:practised={topic.practised > 0}></span>
              {/each}
            </span>
            <span class="count" aria-label={track.covered + ' of ' + track.skills.length + ' topics practised'}>{track.covered} / {track.skills.length}</span>
          </summary>
          <div class="topics">
            {#each track.skills as topic (topic.id)}
              <details class="topic" data-topic={topic.id} ontoggle={event => expanded[topic.id] = event.currentTarget.open}>
                <summary>
                  <span class="name"><ChevronRight size={14} aria-hidden="true"/>{topic.title}</span>
                  {#if topic.attempted}
                    <span class="topic-totals">
                      {#if topic.practised}
                        <span>{topic.practised} / {topic.techniques.length} techniques practised</span>
                        <span>{topic.solo} independent</span>
                        <span>{topic.transfer} used again</span>
                      {:else}
                        Started
                      {/if}
                    </span>
                  {/if}
                </summary>
                {#if expanded[topic.id]}
                  <ul>
                    {#each topic.techniques as technique (technique.id)}
                      {@render techniqueRow(technique, overview)}
                    {/each}
                  </ul>
                {/if}
              </details>
            {/each}
          </div>
        </details>
      {/each}
    {:else if latest === undefined}
      <LoadingStatus label="Loading coding progress" compact />
    {/if}
    {#if latest === null}
      <div class="unavailable">
        <p role="status">{last ? 'Could not refresh coding progress.' : 'Coding progress is temporarily unavailable.'}</p>
        <button class="button" type="button" onclick={() => invalidate('bio:supervisor-progress')}>Try again</button>
      </div>
    {/if}
  </div>

  <WrittenProgress results={written} student={uid} />

  <ProgressPapers supervisor {results} />
</section>

<style>
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); margin-bottom: .8rem; }
  h3, h4 { margin: 0; font-size: .95rem; font-weight: 660; line-height: 1.35; }
  .coverage { min-block-size: 18.25rem; padding: clamp(.9rem, 2.5vw, 1.55rem); background: var(--panel); border: 1px solid var(--line); border-radius: .6rem; }
  .summary, .line, .evidence, .unavailable, .topic-totals {
    display: flex; align-items: baseline; flex-wrap: wrap; gap: .22rem .9rem;
  }
  .summary { align-items: end; margin-bottom: .65rem; gap: .5rem clamp(1rem, 3vw, 2rem); }
  .total { margin-top: .25rem; font: 530 clamp(2rem, 1.85rem + 1.4vw, 3rem)/1 var(--display); font-variant-numeric: lining-nums tabular-nums; }
  .total span { margin-inline-start: .2em; font-size: .65em; color: var(--muted); }
  .totals { font-size: .91rem; line-height: 1.45; padding-bottom: .12rem; color: var(--muted); }
  .solved { font-weight: 620; font-size: .94rem; color: var(--ink); }
  .rule, .topic-totals, .evidence, .availability, .criterion { color: var(--muted); font-size: .88rem; line-height: 1.45; }
  .rule { margin-bottom: .75rem; }
  .track { --tone: var(--blue); --tint: var(--blue-soft); }
  .track[data-track='2'] { --tone: var(--sage); --tint: var(--sage-soft); }
  .track[data-track='3'] { --tone: var(--amber); --tint: var(--amber-soft); }
  details { border-top: 1px solid var(--line); }
  summary { display: flex; align-items: center; gap: .4rem 1rem; cursor: pointer; min-height: 3.1rem; padding-block: .45rem; }
  summary::-webkit-details-marker { display: none; }
  summary:hover .name { color: var(--link); }
  .name { display: flex; align-items: center; gap: .52rem; font-weight: 620; line-height: 1.3; }
  .name :global(svg) { color: var(--link); flex: none; }
  details[open] > summary :global(svg) { transform: rotate(90deg); }
  .name b { flex: none; font: 600 .91rem/1 var(--mono); color: var(--tone); }
  .count { flex: none; min-width: 4.5rem; text-align: right; font: 550 .9rem/1.35 var(--mono); }
  .rail { width: 32%; display: grid; grid-template-columns: repeat(var(--cells), minmax(0, 1fr)); gap: .22rem; margin-left: auto; }
  .rail span { height: .5rem; border: 1px solid var(--line); border-radius: .18rem; background: var(--tint); }
  .rail .practised { border-color: var(--tone); background: var(--tone); }
  .topics { padding-left: clamp(.35rem, 2vw, 1.5rem); }
  .topic summary { min-height: 2.8rem; justify-content: space-between; flex-wrap: wrap; font-size: .91rem; }
  .topic-totals { gap: .1rem .8rem; font-variant-numeric: tabular-nums; }
  .topic ul { list-style: none; margin: 0; padding: 0 0 .35rem 1.35rem; }
  .technique { border-top: 1px solid var(--line); padding: .8rem 0; }
  .criterion { margin-top: .22rem; }
  .stage, .due { font-size: .85rem; font-weight: 600; color: var(--muted); }
  .stage[data-stage='solo'], .stage[data-stage='transfer'] { color: var(--sage); }
  .due { color: var(--amber); }
  .evidence, .availability { margin-top: .32rem; }
  .unavailable { color: var(--muted); }
  @media (max-width: 47rem) {
    .track > summary { display: grid; grid-template-columns: minmax(0, 1fr) auto; row-gap: .45rem; padding-block: .75rem; }
    .rail { width: 100%; grid-area: 2 / 1 / auto / -1; }
    .topic-totals { padding-left: 1.35rem; }
    .topic summary { gap: .15rem; justify-content: center; align-items: start; flex-direction: column; }
    .coverage { min-block-size: 21.5rem; }
  }
</style>
