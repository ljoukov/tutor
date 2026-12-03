<script lang="ts">
  import { page } from '$app/state';
  import { findQuestion, drills, questions, units } from '#lib/curriculum/index.js';
  import { courseLessons, courseStages, writtenBank, writtenForLesson } from '#lib/curriculum/course.js';
  import { analysedProgrammingQuestions, syllabusTactics } from '#lib/curriculum/skill-evidence.js';
  import CourseMap from '#lib/components/CourseMap.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import CourseWrittenExercises from '#lib/components/sections/CourseWrittenExercises.svelte';
  import { getProgress } from '#lib/progress/context.svelte.js';

  const practice = getProgress();
  const unitsById = new Map(units.map((unit) => [unit.id, unit]));
  const selected = $derived(courseLessons.find((lesson) => lesson.id === page.url.searchParams.get('topic')) ?? courseLessons[0]);
  const stage = $derived(courseStages.find((entry) => entry.id === selected.stage) ?? courseStages[0]);
  const stageTopics = $derived(courseLessons.filter((entry) => entry.stage === stage.id));
  const index = $derived(courseLessons.indexOf(selected));
  const codeExercises = $derived(selected.exercises.flatMap((id) => {
    const question = findQuestion(id);
    return question ? [question] : [];
  }));
  const writtenExercises = $derived(writtenForLesson(selected).slice(0, selected.exercises.length ? 3 : 6));
  let library = $state<'python' | 'written' | 'external'>('python');
  let filter = $state('');
  let libraryLimit = $state(12);
  const query = $derived(filter.trim().toLowerCase());
  const codeBank = $derived(questions.filter((question) =>
    `${question.title} ${question.skill} ${unitsById.get(question.unitId)?.title ?? ''}`.toLowerCase().includes(query)));
  const matchingWritten = $derived(writtenBank.filter((exercise) => `${exercise.skill} ${exercise.prompt}`.toLowerCase().includes(query)));
  const externalDrills = $derived(drills.filter((drill) =>
    `${drill.title} ${drill.topic} ${drill.difficulty} ${drill.url.includes('codeforces.com') ? 'Codeforces' : 'LeetCode'}`.toLowerCase().includes(query)));
  const libraryCount = $derived(library === 'python' ? codeBank.length : library === 'written' ? matchingWritten.length : externalDrills.length);

  function openLibrary(next: typeof library) {
    library = next;
    filter = '';
    libraryLimit = 12;
  }
</script>

<svelte:head><title>Curriculum · BIO Tutor</title></svelte:head>

<div class="page">
  <h1>Curriculum</h1>
  <p class="page-lede">Progress from precise Python programs to timed BIO practice. The topics come from Round One papers and mark schemes from 2007 to 2026.</p>
  <div class="course">
    <aside class="picker" data-sveltekit-reset="false">
      <h2>Course stages</h2>
      <CourseMap active={stage.id} />
    </aside>

    <section class="lesson" aria-labelledby="lesson-heading">
      <nav class="topic-links" aria-label={`${stage.title} topics`} data-sveltekit-reset="false">
        {#each stageTopics as topic (topic.id)}
          <a href={`/curriculum?topic=${topic.id}`} aria-current={topic.id === selected.id ? 'page' : undefined}>{topic.title}</a>
        {/each}
      </nav>
      <div class="lesson-body">
        <p class="eyebrow">{stage.title} · {index + 1} of {courseLessons.length}</p>
        <h2 id="lesson-heading">{selected.title}</h2>
        <p class="description">{selected.focus}</p>
        <ul class="checkpoints">
          {#each selected.checkpoints as checkpoint (checkpoint)}<li>{checkpoint}</li>{/each}
        </ul>
        {#if codeExercises.length}
          <div class="problem-list">
            {#each codeExercises as question (question.id)}
              <ProblemRow title={question.title} description={question.skill} track={unitsById.get(question.unitId)?.track}
                href={`/practice/${question.id}?topic=${selected.id}`} solved={practice.progress[question.id]?.solved} />
            {/each}
          </div>
        {/if}
        {#if writtenExercises.length}
          <h3>Written practice</h3>
          <CourseWrittenExercises exercises={writtenExercises} />
        {/if}
        {#if courseLessons[index + 1]}
          <a class="button next" href={`/curriculum?topic=${courseLessons[index + 1].id}`}>Next topic</a>
        {/if}
      </div>
    </section>
  </div>

  <section class="library" aria-labelledby="bank-heading">
    <div class="library-head">
      <h2 id="bank-heading">Exercise library</h2>
      <label>
        <span>Find a skill or exercise</span>
        <input type="search" placeholder="e.g. breadth-first search" bind:value={filter} oninput={() => libraryLimit = 12} />
      </label>
    </div>
    <div class="library-types" aria-label="Exercise kind">
      <button type="button" aria-pressed={library === 'python'} onclick={() => openLibrary('python')}>Python</button>
      <button type="button" aria-pressed={library === 'written'} onclick={() => openLibrary('written')}>Written</button>
      <button type="button" aria-pressed={library === 'external'} onclick={() => openLibrary('external')}>LeetCode &amp; Codeforces</button>
    </div>

    {#if !libraryCount}<p class="empty">No exercises match your search.</p>{/if}
    {#if library === 'python'}
      <div class="problem-list">
        {#each codeBank.slice(0, libraryLimit) as question (question.id)}
          <ProblemRow title={question.title} description={question.skill} track={unitsById.get(question.unitId)?.track}
            href={`/practice/${question.id}`} solved={practice.progress[question.id]?.solved} />
        {/each}
      </div>
    {:else if library === 'written'}
      <CourseWrittenExercises exercises={matchingWritten.slice(0, libraryLimit)} />
    {:else}
      <div class="drill-list">
        {#each externalDrills.slice(0, libraryLimit) as drill (drill.id)}
          <article>
            <a href={drill.url} target="_blank" rel="noreferrer">{drill.title}</a>
            <span>{drill.url.includes('codeforces.com') ? 'Codeforces' : 'LeetCode'} · {drill.topic} · {drill.difficulty}</span>
            <p>{drill.check}</p>
          </article>
        {/each}
      </div>
    {/if}
    {#if libraryCount > libraryLimit}
      <button class="button more" onclick={() => libraryLimit += 12}>Show more</button>
    {/if}
  </section>

  <details class="evidence">
    <summary>Past-paper references by technique</summary>
    <p>These techniques recur across the {analysedProgrammingQuestions} main programming questions and their written parts.</p>
    <div class="evidence-list">
      {#each syllabusTactics as tactic (tactic.id)}
        <article>
          <h3>{tactic.title}</h3>
          <p>{tactic.practiceFocus}</p>
          <div>
            {#each tactic.sourceRefs as reference (reference.label)}
              <a href={reference.url} target="_blank" rel="noreferrer">{reference.year} {reference.question}</a>
            {/each}
          </div>
        </article>
      {/each}
    </div>
  </details>
</div>

<style>
  .course { display: grid; grid-template-columns: minmax(215px, .34fr) minmax(0, 1fr); gap: clamp(1rem, 4vw, 3rem); margin-top: 2rem; align-items: start; }
  .picker { min-width: 0; border: 1px solid var(--line); padding: 1rem; background: var(--panel); border-radius: .5rem; }
  .picker h2 { font: 650 1.05rem 'Instrument Sans Variable', sans-serif; letter-spacing: 0; margin-bottom: .75rem; }
  .lesson { min-width: 0; overflow-anchor: none; }
  .topic-links, .library-types { display: flex; flex-wrap: wrap; gap: .45rem; }
  .topic-links a, .library-types button {
    min-height: 41px; display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: .35rem;
    background: var(--panel); color: var(--muted); font-size: .88rem; font-weight: 620; text-decoration: none; padding: .45rem .65rem;
  }
  .topic-links a[aria-current], .library-types button[aria-pressed='true'] { color: var(--ink); border-color: var(--link); background: var(--hover); }
  .topic-links a:hover, .library-types button:hover { border-color: var(--link); }
  .lesson-body { min-height: 32rem; padding-top: 1.3rem; }
  .lesson h2 { margin-top: .4rem; }
  .description { line-height: 1.6; margin-top: .65rem; color: var(--muted); }
  .checkpoints { padding-left: 1.2rem; line-height: 1.55; }
  .checkpoints li + li { margin-top: .35rem; }
  .problem-list { border-top: 1px solid var(--line); margin-top: 1rem; }
  .lesson h3 { margin: 1.25rem 0 .65rem; font-size: 1.1rem; }
  .next, .more { margin-top: 1rem; }
  .library { border-top: 1px solid var(--line); margin-top: 2.5rem; padding-top: 1.7rem; }
  .library-head { display: flex; justify-content: space-between; align-items: end; gap: 1rem; }
  .library label { display: grid; gap: .25rem; font-size: .9rem; }
  input { min-height: 42px; max-width: 100%; border: 1px solid var(--line); border-radius: .35rem; padding: .45rem .65rem; background: var(--panel); color: var(--ink); }
  .library-types { margin: 1rem 0; }
  .drill-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .65rem; }
  .drill-list article { background: var(--panel); border: 1px solid var(--line); border-radius: .36rem; padding: .75rem; display: grid; align-content: start; gap: .32rem; }
  .drill-list a { font-weight: 650; text-underline-offset: .22em; }
  .drill-list span, .drill-list p, .empty { color: var(--muted); font-size: .88rem; line-height: 1.5; }
  .evidence { margin-top: 2rem; border-top: 1px solid var(--line); padding-top: 1rem; }
  .evidence summary { padding-block: .4rem; font-weight: 640; cursor: pointer; }
  .evidence p { color: var(--muted); line-height: 1.5; margin-top: .4rem; }
  .evidence-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: .8rem; padding-top: .8rem; }
  .evidence-list article { border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); padding: .8rem; }
  .evidence-list h3 { font-size: 1rem; }
  .evidence-list article > div { display: flex; flex-wrap: wrap; gap: .35rem .65rem; font-size: .84rem; margin-top: .6rem; color: var(--link); text-underline-offset: .2em; }
  @media (max-width: 740px) { .course { grid-template-columns: 1fr; } .lesson-body { min-height: 24rem; } .drill-list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 460px) { .library-head { align-items: start; flex-direction: column; } .drill-list { grid-template-columns: 1fr; } }
  @media (any-pointer: coarse) { input { font-size: 1rem; } }
</style>
