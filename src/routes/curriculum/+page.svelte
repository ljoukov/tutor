<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Search from '@lucide/svelte/icons/search';
  import { findQuestion, questionTrack } from '#lib/curriculum/index.js';
  import { platformLibrary, pythonLibrary, searchLibrary } from '#lib/curriculum/exercise-library.js';
  import { courseLessons, courseStages } from '#lib/curriculum/topics.js';
  import { syllabusTactics } from '#lib/curriculum/skill-evidence.js';
  import TopicPicker from '#lib/components/TopicPicker.svelte';
  import WorkedExample from '#lib/components/sections/WorkedExample.svelte';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import CourseWrittenExercises from '#lib/components/sections/CourseWrittenExercises.svelte';
  import type { PageProps } from './$types';
  import { getProgress } from '#lib/progress/context.svelte.js';

  let { data }: PageProps = $props();
  const practice = getProgress();
  const platformSources = new Map(pythonLibrary.map((entry) => [entry.question.id, entry.source]));
  const selected = $derived(courseLessons.find((lesson) => lesson.id === page.url.searchParams.get('topic')) ?? courseLessons[0]);
  const stage = $derived(courseStages.find((entry) => entry.id === selected.stage) ?? courseStages[0]);
  const index = $derived(courseLessons.indexOf(selected));
  const exerciseGroups = $derived.by(() => {
    const steps = new Set(selected.steps);
    return [
      { title: 'Building blocks', ids: [...steps] },
      { title: steps.size ? 'Apply it' : 'Python', ids: selected.exercises.filter((id) => !steps.has(id)) }
    ].map(({ title, ids }) => ({ title, questions: ids.flatMap((id) => {
      const question = findQuestion(id);
      return question ? [question] : [];
    }) })).filter((group) => group.questions.length);
  });
  const writtenExercises = $derived(data.lessonText);
  let libraryReady = $state(false);
  onMount(() => { libraryReady = true; });
  let library = $state<'python' | 'written' | 'platform'>('python');
  let filter = $state('');
  let libraryLimit = $state(12);
  const query = $derived(filter.trim().toLowerCase());
  const codeBank = $derived(searchLibrary(library === 'platform' ? platformLibrary : pythonLibrary, filter));
  const matchingWritten = $derived(data.textRows.filter((exercise) => `${exercise.title} ${exercise.prompt} ${'detail' in exercise ? exercise.detail ?? '' : ''}`.toLowerCase().includes(query)));
  const libraryCount = $derived(library === 'written' ? matchingWritten.length : codeBank.length);

  function openLibrary(next: typeof library) {
    library = next;
    libraryLimit = 12;
  }
</script>

<svelte:head><title>Curriculum · BIO</title></svelte:head>

<div class="page">
  <header class="heading">
    <h1>Curriculum</h1>
    <div class="page-actions">
      <TopicPicker selected={selected.id} />
      <a href="#exercises">Exercise library <ArrowDown size={16} aria-hidden="true" /></a>
    </div>
  </header>
  <section class="lesson" aria-labelledby="lesson-heading">
    <header class="topic-intro">
      <p class="eyebrow">{stage.title} · {index + 1} of {courseLessons.length}</p>
      <h2 id="lesson-heading">{selected.title}</h2>
      <p class="description">{selected.focus}</p>
      <details class="technique">
        <summary>Checkpoints</summary>
        <ul>{#each selected.checkpoints as checkpoint (checkpoint)}<li>{checkpoint}</li>{/each}</ul>
      </details>
    </header>
    {#key selected.id}{#if walkthroughs[selected.id]}<WorkedExample example={walkthroughs[selected.id]} ready={libraryReady} />{/if}{/key}
    <div class="practice-columns" class:only-written={!exerciseGroups.length}>
      {#if exerciseGroups.length}
        <section class="coding">
          {#each exerciseGroups as group (group.title)}
            <h3>{group.title}</h3>
            <div class="problem-list">
              {#each group.questions as question (question.id)}
                {@const source = platformSources.get(question.id)}
                <ProblemRow title={question.title} description={source ? `${source.platform} ${source.id} · ${question.skill}` : question.skill} track={questionTrack(question)}
                  href={`/practice/${question.id}?topic=${selected.id}`} solved={practice.progress[question.id]?.solved} />
              {/each}
            </div>
          {/each}
        </section>
      {/if}
      {#if writtenExercises.length}
        <section class="written">
          <h3>Text problems</h3>
          <CourseWrittenExercises exercises={writtenExercises} />
        </section>
      {/if}
    </div>
    <nav class="adjacent" aria-label="Adjacent topics">
      {#if index > 0}<a href={`/curriculum?topic=${courseLessons[index - 1].id}`}><ArrowLeft size={15} aria-hidden="true" /> Previous topic</a>{/if}
      {#if courseLessons[index + 1]}<a class="next" href={`/curriculum?topic=${courseLessons[index + 1].id}`}>Next topic <ArrowRight size={15} aria-hidden="true" /></a>{/if}
    </nav>
  </section>

  <section class="library" id="exercises" aria-labelledby="bank-heading">
    <div class="library-head">
      <h2 id="bank-heading">Exercise library</h2>
      <label>
        <Search size={16} aria-hidden="true" />
        <input type="search" disabled={!libraryReady} aria-label="Find a skill or exercise" placeholder="Find a skill or exercise" bind:value={filter} oninput={() => libraryLimit = 12} />
      </label>
    </div>
    <div class="library-types" aria-label="Exercise kind">
      <button type="button" disabled={!libraryReady} aria-pressed={library === 'python'} onclick={() => openLibrary('python')}>Python</button>
      <button type="button" disabled={!libraryReady} aria-pressed={library === 'written'} onclick={() => openLibrary('written')}>Text problems</button>
      <button type="button" disabled={!libraryReady} aria-pressed={library === 'platform'} onclick={() => openLibrary('platform')}>LeetCode &amp; Codeforces</button>
    </div>

    {#if !libraryCount}<p class="empty">No exercises match your search.</p>{/if}
    {#if library === 'written'}
      <CourseWrittenExercises exercises={matchingWritten.slice(0, libraryLimit)} />
    {:else}
      <div class="problem-list">
        {#each codeBank.slice(0, libraryLimit) as { question, source } (question.id)}
          <div class="library-result">
            <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)}
              href={`/practice/${question.id}`} solved={practice.progress[question.id]?.solved} />
            {#if source}
              <a class="original" href={source.url} target="_blank" rel="noreferrer"
                aria-label={`Source for ${question.title} on ${source.platform} (opens in a new tab)`}>
                {source.platform} {source.id}<ArrowUpRight size={13} aria-hidden="true" />
              </a>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
    {#if libraryCount > libraryLimit}
      <button class="button more" onclick={() => libraryLimit += 12}>Show more</button>
    {/if}
  </section>

  <details class="evidence">
    <summary>Past-paper references by technique</summary>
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
  .heading { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
  .heading a, .adjacent a { display: inline-flex; min-height: 44px; align-items: center; gap: .35rem; font-weight: 640; font-size: .9rem; color: var(--link); text-decoration: none; }
  .heading a:hover, .adjacent a:hover { text-decoration: underline; text-underline-offset: .2em; }
  .page-actions { display: flex; align-items: center; gap: 1.1rem; }
  .topic-intro { margin-top: clamp(1.25rem, 3vw, 2.4rem); padding-top: clamp(1.25rem, 2.3vw, 1.9rem); border-top: 1px solid var(--line); }
  .topic-intro .eyebrow { margin-bottom: .6rem; }
  .topic-intro h2 { max-width: 31ch; text-wrap: balance; }
  .practice-columns { display: grid; grid-template-columns: 1.06fr 1fr; gap: clamp(1.5rem,4vw,3.25rem); align-items: start; margin-top: clamp(1.1rem,2vw,1.75rem); }
  .practice-columns > section { min-width: 0; }
  .practice-columns.only-written { grid-template-columns: minmax(0, 52rem); }
  .technique { color: var(--muted); margin-top: .25rem; }
  .technique summary { display: list-item; width: fit-content; padding: .4rem .2rem .4rem 0; cursor: pointer; font-size: .92rem; }
  .technique ul { max-width: 70ch; line-height: 1.6; margin: .35rem 0 .7rem; padding-left: 1.25rem; }
  .lesson { min-width: 0; overflow-anchor: none; }
  .library-types { display: flex; flex-wrap: wrap; gap: .35rem; }
  .library-types button {
    min-height: 44px; display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: .35rem;
    background: var(--panel); color: var(--muted); font-size: .88rem; font-weight: 620; text-decoration: none; padding: .45rem .65rem;
  }
  .library-types button[aria-pressed='true'] { color: var(--ink); border-color: var(--link); background: var(--hover); }
  .library-types button:hover { border-color: var(--link); }
  .lesson h2 { margin-top: .4rem; }
  .description { max-width: 68ch; font-size: 1.04rem; line-height: 1.58; margin-top: .8rem; color: var(--muted); }
  .problem-list { border-top: 1px solid var(--line); margin-top: 1rem; }
  .lesson h3 { margin: 0 0 .75rem; font: 500 clamp(1.55rem,2.3vw,1.95rem)/1.16 var(--display); }
  .coding .problem-list + h3 { margin-top: 1.25rem; }
  .coding .problem-list { margin-top: 0; }
  .adjacent { display: flex; align-items: center; gap: .8rem; margin-top: .95rem; }
  .next { margin-left: auto; }
  .more { margin-top: .8rem; }
  .library { border-top: 1px solid var(--line); margin-top: 1.5rem; padding-top: 1.25rem; scroll-margin-top: 4.5rem; }
  .library-head { display: flex; justify-content: space-between; align-items: end; gap: 1rem; }
  .library label { position: relative; width: min(100%, 18rem); }
  .library label :global(svg) { position: absolute; top: 50%; left: .65rem; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
  input { min-height: 44px; width: 100%; border: 1px solid var(--line); border-radius: .35rem; padding: .45rem .65rem .45rem 2rem; background: var(--panel); color: var(--ink); }
  .library-types { margin: .7rem 0; }
  .library-result { display: grid; grid-template-columns: minmax(0, 1fr) auto; border-bottom: 1px solid var(--line); align-items: center; }
  .library-result :global(.problem) { border: 0; }
  .original { display: inline-flex; align-items: center; gap: .2rem; min-height: 44px; padding-inline: .65rem; color: var(--muted); font-size: .79rem; white-space: nowrap; text-decoration: none; }
  .original:hover { color: var(--link); text-decoration: underline; }
  .empty { color: var(--muted); font-size: .88rem; line-height: 1.5; }
  .evidence { margin-top: 2rem; border-top: 1px solid var(--line); padding-top: 1rem; }
  .evidence summary { padding-block: .4rem; font-weight: 640; cursor: pointer; }
  .evidence p { color: var(--muted); line-height: 1.5; margin-top: .4rem; }
  .evidence-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: .8rem; padding-top: .8rem; }
  .evidence-list article { border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); padding: .8rem; }
  .evidence-list h3 { font-size: 1rem; }
  .evidence-list article > div { display: flex; flex-wrap: wrap; gap: .35rem .65rem; font-size: .84rem; margin-top: .6rem; color: var(--link); text-underline-offset: .2em; }
  @media (max-width: 740px) { .heading { align-items: flex-start; flex-direction: column; gap: .7rem; } .practice-columns { grid-template-columns: minmax(0, 1fr); gap: 1.4rem; } .topic-intro { margin-top: .75rem; } }
  @media (max-width: 460px) { .library-head { align-items: start; flex-direction: column; } .original { padding-inline: .25rem; } }
  @media (any-pointer: coarse) { input { font-size: 1rem; } .technique summary { min-height: 44px; padding-block: .75rem; } }
</style>
