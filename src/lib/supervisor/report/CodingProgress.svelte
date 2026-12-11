<script lang="ts">
  import { invalidate } from '$app/navigation';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import QualityGem from '#lib/components/QualityGem.svelte';
  import type { ProgressOverview } from '#lib/progress/overview.js';
  import type { RoundOnePaperEvidence } from '#lib/progress/recommendation.js';

  let { progress, paperMarks }: { progress: Promise<ProgressOverview | null>; paperMarks: Promise<RoundOnePaperEvidence[]> } = $props();
  let last = $state.raw<ProgressOverview>();
  let current = $state.raw<{ request: typeof progress; overview: ProgressOverview | null }>();
  const latest = $derived(current?.request === progress ? current.overview : undefined);
  const overview = $derived(latest ?? last);
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

  $effect(() => {
    const request = progress;
    void request.then((overview) => {
      if (request !== progress) return;
      current = { request, overview };
      if (overview) last = overview;
    });
  });
</script>

<section aria-labelledby="coding-progress">
  <h2 id="coding-progress">Coding progress</h2>
  <div class="coverage" aria-busy={latest === undefined}>
    <p class="total-label">Core topics covered</p>
    {#if overview}
      <div class="summary">
        <p class="total">{overview.covered}<span> / {overview.total}</span></p>
        <p class="solved">{overview.solved} coding {overview.solved === 1 ? 'problem' : 'problems'} solved</p>
      </div>
      <p class="rule">One accepted solution covers its topic.</p>
      <div class="tracks">
        {#each overview.tracks as track (track.number)}
          <section class="track" data-track={track.number} aria-label={'Q' + track.number + ' topic coverage'}>
            <div class="track-header">
              <h3><span>Q{track.number}</span> {track.title}</h3>
              <p class="count" aria-label={`${track.covered} of ${track.skills.length} topics covered`}>{track.covered} / {track.skills.length}</p>
            </div>
            <div class="rail" style:--cells={track.skills.length} aria-hidden="true">
              {#each track.skills as skill (skill.id)}<span class:covered={skill.stage !== 'unstarted'}></span>{/each}
            </div>
            {#if track.covered}
              <ul class="topics" aria-label="Covered topics">
                {#each track.skills.filter(({ stage }) => stage !== 'unstarted') as skill (skill.id)}<li>{skill.title}</li>{/each}
              </ul>
            {/if}
          </section>
        {/each}
      </div>
      {#if overview.covered < overview.total}
        <details>
          <summary>Topics still to cover</summary>
          <div class="tracks remaining">
            {#each overview.tracks.filter(({ covered, skills }) => covered < skills.length) as track (track.number)}
              <section aria-label={'Q' + track.number + ' remaining topics'}>
                <h3>Q{track.number} {track.title}</h3>
                <ul class="topics">
                  {#each track.skills.filter(({ stage }) => stage === 'unstarted') as skill (skill.id)}
                    <li>{skill.title}{#if skill.attempted} <span>· Attempted</span>{/if}</li>
                  {/each}
                </ul>
              </section>
            {/each}
          </div>
        </details>
      {/if}
    {:else if latest === undefined}
      <p class="pending-count" aria-hidden="true"></p>
      <LoadingStatus label="Loading coding progress" compact />
    {/if}
    {#if latest === null}
      <div class="unavailable">
        <p role="status">{last ? 'Could not refresh coding progress.' : 'Coding progress is temporarily unavailable.'}</p>
        <button class="button" type="button" onclick={() => invalidate('bio:supervisor-progress')}>Try again</button>
      </div>
    {/if}
  </div>

  <section class="quality" aria-labelledby="supervisor-quality-title" aria-busy={latest === undefined}>
    <div class="quality-summary">
      <QualityGem artwork={3} size={48} />
      <div>
        <h3 id="supervisor-quality-title">Quality Gems</h3>
        {#if overview}
          {#if overview.quality.rated.length}
            <p><strong>{overview.quality.gems}</strong> from {overview.quality.rated.length} {overview.quality.rated.length === 1 ? 'rated problem' : 'rated problems'}</p>
          {:else}
            <p>No rated solutions yet.</p>
          {/if}
        {:else if latest === undefined}
          <LoadingStatus label="Loading Quality Gems…" compact />
        {:else}
          <p role="status">Quality Gems are temporarily unavailable.</p>
        {/if}
      </div>
    </div>
    {#if overview?.quality.rated.length}
      <details class="quality-breakdown">
        <summary>Best score by problem</summary>
        <ul>
          {#each overview.quality.rated as entry (entry.id)}
            <li><span>{entry.title}</span><strong>{entry.gems} / 3</strong></li>
          {/each}
        </ul>
      </details>
    {/if}
  </section>

  {#await paperMarks then papers}
    {#if papers.length}
      <section class="paper-marks" aria-labelledby="paper-marks-title">
        <h3 id="paper-marks-title">Timed paper marks</h3>
        <ul>
          {#each papers as paper}
            <li>
              <strong>{paper.year} paper</strong>
              <time datetime={new Date(paper.endedAt).toISOString()}>{date.format(paper.endedAt)}</time>
              {#if paper.score !== null}<strong>{paper.score} / {paper.maximum} total</strong>{/if}
              <ul aria-label="Marks by question">
                {#each paper.questions as { number, coding, written } (number)}
                  {#if coding.score !== null}<li>Q{number} coding <strong>{coding.score} / {coding.maximum}</strong></li>{/if}
                  {#if written.score !== null}<li>Q{number} written <strong>{written.score} / {written.maximum}</strong></li>{/if}
                {/each}
              </ul>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/await}
</section>

<style>
  h2 { font-size: clamp(1.65rem, 2.8vw, 2.2rem); margin-bottom: .8rem; }
  .coverage { min-block-size: 13.5rem; padding: clamp(.9rem, 2.5vw, 1.55rem); background: var(--panel); border: 1px solid var(--line); border-radius: .6rem; }
  .total-label, h3 { font-size: .94rem; font-weight: 660; line-height: 1.35; }
  .summary, .unavailable { display: flex; align-items: baseline; flex-wrap: wrap; gap: .22rem .9rem; }
  .summary { margin-block: .3rem .45rem; }
  .total { font: 530 clamp(2rem, 1.85rem + 1.4vw, 3rem)/1.05 var(--display); font-variant-numeric: lining-nums tabular-nums; }
  .total span { font-size: .65em; color: var(--muted); }
  .solved { font-weight: 620; font-size: .94rem; }
  .rule, .topics span, summary, time { color: var(--muted); font-size: .84rem; }
  .tracks { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .75rem 1.25rem; margin-block-start: .9rem; }
  .track { --tone: var(--blue); --tint: var(--blue-soft); }
  .track[data-track='2'] { --tone: var(--sage); --tint: var(--sage-soft); }
  .track[data-track='3'] { --tone: var(--amber); --tint: var(--amber-soft); }
  .track-header { display: flex; align-items: baseline; gap: .38rem .6rem; justify-content: space-between; }
  .track h3 span { color: var(--tone); font-family: var(--mono); margin-inline-end: .24rem; }
  .count { flex: none; font: 590 .84rem/1.35 var(--mono); }
  .rail { display: grid; grid-template-columns: repeat(var(--cells), minmax(0, 1fr)); gap: .28rem; margin-block: .36rem; }
  .rail span { height: .56rem; border: 1px solid var(--line); border-radius: .2rem; background: var(--tint); }
  .rail .covered { border-color: var(--tone); background: var(--tone); }
  .topics { padding-inline-start: 1.1rem; margin: .35rem 0 0; font-size: .89rem; line-height: 1.45; }
  details { border-block-start: 1px solid var(--line); margin-block-start: .9rem; }
  summary { cursor: pointer; width: fit-content; min-height: 2rem; align-content: center; }
  .remaining { margin-block-start: .25rem; }
  .pending-count { width: 4.1rem; height: 1.7rem; border-radius: .23rem; background: var(--soft); margin-block: .6rem; }
  .unavailable { margin-block-start: .75rem; color: var(--muted); }
  .paper-marks { margin-block-start: 1.1rem; }
  .quality { margin-block-start: 1rem; min-block-size: 7rem; padding: .75rem 1rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--panel); }
  .quality-summary { display: flex; align-items: center; gap: .55rem; }
  .quality-summary p { color: var(--muted); font-size: .88rem; }
  .quality-summary strong { color: var(--ink); font-variant-numeric: tabular-nums; }
  .quality-breakdown { margin-block-start: .25rem; }
  .quality-breakdown ul { padding: 0; margin: .1rem 0 0; list-style: none; }
  .quality-breakdown li { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; border-block-start: 1px solid var(--line); padding: .35rem 0; font-size: .88rem; }
  .quality-breakdown strong { flex: none; font-variant-numeric: tabular-nums; }
  .paper-marks ul { list-style: none; margin: .42rem 0 0; padding: 0; }
  .paper-marks > ul > li { border-block-start: 1px solid var(--line); padding-block: .55rem; font-size: .9rem; }
  time { margin-inline: .4rem .65rem; }
  .paper-marks li ul { display: flex; flex-wrap: wrap; gap: .22rem .8rem; }
  @media (max-width: 47rem) { .coverage { min-block-size: 19rem; } }
  @media (any-pointer: coarse) { summary { min-height: 44px; } }
</style>
