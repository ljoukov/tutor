<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { findQuestion, studyDays, drills, questions, units } from '#lib/curriculum/index.ts';
  import CurriculumGrid from '#lib/components/CurriculumGrid.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  const practice = getProgress();
  const unitsById = new Map(units.map((unit) => [unit.id, unit]));
  const current = $derived(studyDays.find((entry) => entry.day === Number(page.url.searchParams.get('day'))) ?? studyDays[0]);
  let search = $state('');
  let drillLimit = $state(15);
  const availableDrills = $derived(drills.filter((drill) =>
    `${drill.title} ${drill.topic} ${drill.difficulty}`.toLowerCase().includes(search.trim().toLowerCase())));

  function selectDay(day: number) {
    const url = new URL(page.url.href);
    url.searchParams.set('day', String(day));
    void goto(url, { shallow: true, reset: false });
  }
</script>

<svelte:head><title>Curriculum · BIO Tutor</title></svelte:head>

<div class="page">
  <h1>Curriculum</h1>
  <p class="page-lede">A {studyDays.length}-day plan for BIO Round 1, built from past papers.</p>
  {#if current}
    <div class="curriculum">
      <aside class="day-picker">
        <h2>Study days</h2>
        <CurriculumGrid days={studyDays} selectedDay={current.day} onSelect={selectDay} />
      </aside>
      <section class="day" aria-labelledby="day-heading">
        <p class="eyebrow">Day {current.day} · {current.phase}</p>
        <h2 id="day-heading">{current.title}</h2>
        {#if current.description}<p class="day-description">{current.description}</p>{/if}
        <div class="problem-list">
          {#each current.assignments as assignment (assignment.track)}
            {@const question = assignment.questionId ? findQuestion(assignment.questionId) : undefined}
            <ProblemRow title={assignment.title} description={assignment.description} track={assignment.track}
              href={question ? `/practice/${question.id}` : assignment.url} external={!question}
              solved={question ? practice.progress[question.id]?.solved : false} />
          {/each}
        </div>
        {#if current.assignments.some((entry) => entry.questionId)}
          <div class="sources">
            {#each current.assignments.filter((entry) => entry.questionId) as entry (entry.track)}
              <a href={entry.url} target="_blank" rel="noreferrer">{entry.title} · Source</a>
            {/each}
          </div>
        {/if}
      </section>
    </div>
  {/if}

  <section class="drills" aria-labelledby="python-heading">
    <h2 id="python-heading">Python problems</h2>
    <div class="problem-list">
      {#each questions as question (question.id)}
        <ProblemRow title={question.title} description={question.skill} track={unitsById.get(question.unitId)?.track}
          href={`/practice/${question.id}`} solved={practice.progress[question.id]?.solved} />
      {/each}
    </div>
  </section>

  {#if drills.length}
    <section class="drills" aria-labelledby="drills-heading">
      <div class="drills-header">
        <h2 id="drills-heading">Supplementary drills</h2>
        <label>
          <span>Find a drill</span>
          <input type="search" placeholder="Topic or title" bind:value={search} oninput={() => drillLimit = 15} />
        </label>
      </div>
      <div class="drill-list">
        {#each availableDrills.slice(0, drillLimit) as drill (drill.id)}
          <a href={drill.url} target="_blank" rel="noreferrer">
            <strong>{drill.title}</strong>
            <span>{drill.topic} · {drill.difficulty}</span>
          </a>
        {:else}
          <p>No drills match your search.</p>
        {/each}
      </div>
      {#if availableDrills.length > drillLimit}
        <button class="button" onclick={() => drillLimit += 15}>Show more</button>
      {/if}
    </section>
  {/if}
</div>

<style>
  .curriculum { display: grid; grid-template-columns: minmax(230px, .36fr) minmax(0, 1fr); gap: clamp(1rem, 4vw, 3.35rem); margin-top: 2rem; align-items: start; }
  .day-picker { min-width: 0; border: 1px solid var(--line); padding: 1rem; background: var(--panel); border-radius: .5rem; }
  .day-picker h2 { font: 650 1.05rem 'Instrument Sans Variable', sans-serif; letter-spacing: 0; margin-bottom: .75rem; }
  .day { padding: .2rem 0 0; min-height: 24rem; overflow-anchor: none; }
  .day h2 { margin-top: .4rem; }
  .day-description { line-height: 1.55; margin-top: .55rem; color: var(--muted); }
  .problem-list { border-top: 1px solid var(--line); margin-top: 1rem; }
  .sources { display: flex; flex-wrap: wrap; gap: .65rem 1rem; margin-top: .85rem; font-size: .9rem; color: var(--leaf); text-underline-offset: .2em; }
  .drills { border-top: 1px solid var(--line); margin-top: 2rem; padding-top: 1.7rem; }
  .drills-header { display: flex; justify-content: space-between; align-items: end; gap: 1rem; }
  .drills label { display: grid; gap: .25rem; font-size: .9rem; }
  input { min-height: 42px; border: 1px solid var(--line); border-radius: .35rem; padding: .45rem .65rem; background: var(--panel); color: var(--ink); }
  .drill-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .65rem; margin: 1rem 0; }
  .drill-list a { background: var(--panel); border: 1px solid var(--line); border-radius: .36rem; padding: .7rem; display: grid; align-content: start; gap: .32rem; text-decoration: none; }
  .drill-list a:hover { border-color: var(--leaf); }
  .drill-list span { color: var(--muted); font-size: .87rem; }
  @media (max-width: 690px) { .curriculum { grid-template-columns: 1fr; } .day { min-height: 20rem; } .drill-list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 440px) { .drills-header { align-items: start; flex-direction: column; } .drill-list { grid-template-columns: 1fr; } }
</style>
