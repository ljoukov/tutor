<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import { codingDifficulty } from '#lib/curriculum/difficulty.js';
  import { findQuestion, questionTrack } from '#lib/curriculum/index.js';
  import { chooseExerciseForSkill } from '#lib/curriculum/next-exercise.js';
  import { courseLessons, courseStages } from '#lib/curriculum/topics.js';
  import { guidedExercises, skillById } from '#lib/curriculum/skills.js';
  import { syllabusTactics } from '#lib/curriculum/skill-evidence.js';
  import TopicPicker from '#lib/components/TopicPicker.svelte';
  import WorkedExample from '#lib/components/sections/WorkedExample.svelte';
  import ExerciseBank from '#lib/components/sections/ExerciseBank.svelte';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import CourseWrittenExercises from '#lib/components/sections/CourseWrittenExercises.svelte';
  import type { PageProps } from './$types';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';

  let { data }: PageProps = $props();
  const practice = getProgress();
  const paper = getPaperLock();
  const selected = $derived(courseLessons.find((lesson) => lesson.id === page.url.searchParams.get('topic')) ?? courseLessons[0]);
  const stage = $derived(courseStages.find((entry) => entry.id === selected.stage) ?? courseStages[0]);
  const index = $derived(courseLessons.indexOf(selected));
  const skill = $derived(skillById(selected.id));
  const next = $derived(!paper.active && skill ? chooseExerciseForSkill(skill.id, practice.progress, practice.now) : undefined);
  const exercises = $derived(guidedExercises(selected.id).flatMap((id) => {
    const question = findQuestion(id);
    return question && id !== next?.question.id ? [question] : [];
  }));
  const skillBank = $derived('/curriculum?topic=' + selected.id + '&skill=' + selected.id + '#exercises');
  const example = $derived(walkthroughs[selected.id]);
  let ready = $state(false);
  onMount(() => { ready = true; });
</script>

<svelte:head><title>Curriculum · BIO</title></svelte:head>

<div class="page">
  <header class="heading">
    <h1>Curriculum</h1>
    <div class="page-actions">
      <TopicPicker selected={selected.id} />
      <a href="#exercises">Problem bank <ArrowDown size={16} aria-hidden="true" /></a>
    </div>
    <a class="paper-link" href="/curriculum/papers">Paper practice <ArrowRight size={16} aria-hidden="true" /></a>
  </header>

  <section class="lesson" aria-labelledby="lesson-heading">
    <header class="topic-intro">
      <p class="eyebrow">{stage.title}</p>
      <h2 id="lesson-heading">{selected.title}</h2>
      <p class="description">{selected.focus}</p>
    </header>

    {#if next}
      <div class="topic-action">
        <div>
          <span>{next.kind === 'repair' ? 'Build up to it' : next.kind === 'check' ? 'Quick check' : 'Apply it'}</span>
          <div class="rated-title"><strong>{next.question.title}</strong><DifficultyLabel difficulty={codingDifficulty(next.question.id)} /></div>
        </div>
        <div class="topic-links">
          {#if next.kind === 'repair' && example}
            <a class="quiet-link" href="#worked-example">Worked example</a>
          {/if}
          <a class="button start" href={next.href}>
            {next.kind === 'repair' ? 'Try a smaller problem' : next.kind === 'check' ? 'Try the check' : 'Open problem'}
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    {/if}

    {#key selected.id}{#if example}<WorkedExample {example} {ready} />{/if}{/key}

    <div class="practice-columns" class:only-written={!exercises.length}>
      {#if exercises.length}
        <section class="coding" aria-labelledby="topic-practice-title">
          <h3 id="topic-practice-title">{skill ? 'More practice' : 'Coding problems'}</h3>
          <div class="problem-list">
            {#each exercises as question (question.id)}
              <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)} difficulty={codingDifficulty(question.id)}
                href={'/practice/' + question.id + '?topic=' + selected.id} solved={practice.progress[question.id]?.solved} />
            {/each}
          </div>
          {#if skill}
            <a class="quiet-link skill-bank" href={skillBank}>All problems for this skill <ArrowDown size={15} aria-hidden="true" /></a>
          {/if}
        </section>
      {/if}
      {#if data.lessonText.length}
        <section class="written" aria-labelledby="topic-text-title">
          <h3 id="topic-text-title">Text problems</h3>
          <CourseWrittenExercises exercises={data.lessonText} />
        </section>
      {/if}
    </div>

    <nav class="adjacent" aria-label="Adjacent topics">
      {#if index > 0}<a href={'/curriculum?topic=' + courseLessons[index - 1].id}><ArrowLeft size={15} aria-hidden="true" /> Previous topic</a>{/if}
      {#if courseLessons[index + 1]}<a class="next" href={'/curriculum?topic=' + courseLessons[index + 1].id}>Next topic <ArrowRight size={15} aria-hidden="true" /></a>{/if}
    </nav>
  </section>

  <ExerciseBank textRows={data.textRows} />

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
  .heading { display: grid; grid-template-columns: minmax(0,1fr) auto auto; align-items: center; gap: .5rem 1.1rem; }
  .paper-link { min-height: 44px; justify-self: end; }
  .heading a, .adjacent a, .quiet-link { display: inline-flex; min-height: 44px; align-items: center; gap: .35rem; font-weight: 640; font-size: .9rem; color: var(--link); text-decoration: none; }
  .heading a:hover, .adjacent a:hover, .quiet-link:hover { text-decoration: underline; text-underline-offset: .2em; }
  .page-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem 1.1rem; }
  .topic-intro { margin-top: clamp(1.25rem, 3vw, 2.4rem); padding-top: clamp(1.25rem, 2.3vw, 1.9rem); border-top: 1px solid var(--line); }
  .topic-intro .eyebrow { margin-bottom: .6rem; }
  .topic-intro h2 { max-width: 31ch; text-wrap: balance; }
  .description { max-width: 68ch; font-size: 1.04rem; line-height: 1.58; margin-top: .8rem; color: var(--muted); }
  .topic-action { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; gap: .65rem 1.25rem; background: var(--hero); border: 1px solid var(--hero-line); border-radius: .55rem; margin: 1.2rem 0 .8rem; padding: .8rem clamp(.85rem, 2.4vw, 1.3rem); }
  .topic-action > div:first-child { display: grid; gap: .15rem; }
  .topic-action span { color: var(--muted); font-size: .84rem; }
  .rated-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .16rem .65rem; }
  .topic-action strong { font: 500 1.45rem/1.2 var(--display); }
  .topic-links { display: flex; flex-wrap: wrap; align-items: center; gap: .1rem .85rem; }
  .start { gap: .5rem; min-height: 44px; background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .start:hover { background: var(--accent-hover); }
  .practice-columns { display: grid; grid-template-columns: 1.06fr 1fr; gap: clamp(1.5rem,4vw,3.25rem); align-items: start; margin-top: clamp(1.15rem,3vw,2rem); }
  .practice-columns > section { min-width: 0; }
  .practice-columns.only-written { grid-template-columns: minmax(0, 52rem); }
  .lesson { min-width: 0; }
  .problem-list { border-top: 1px solid var(--line); }
  .lesson h3 { margin: 0 0 .75rem; font: 500 clamp(1.45rem,2.2vw,1.9rem)/1.16 var(--display); }
  .skill-bank { margin-top: .25rem; }
  .adjacent { display: flex; align-items: center; gap: .8rem; margin-top: .95rem; }
  .next { margin-left: auto; }
  .evidence { margin-top: 2rem; border-top: 1px solid var(--line); padding-top: 1rem; }
  .evidence summary { padding-block: .4rem; font-weight: 640; cursor: pointer; }
  .evidence p { color: var(--muted); line-height: 1.5; margin-top: .4rem; }
  .evidence-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: .8rem; padding-top: .8rem; }
  .evidence-list article { border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); padding: .8rem; }
  .evidence-list h3 { font-size: 1rem; }
  .evidence-list article > div { display: flex; flex-wrap: wrap; gap: .35rem .65rem; font-size: .84rem; margin-top: .6rem; color: var(--link); text-underline-offset: .2em; }
  @media (max-width: 740px) {
    .heading { grid-template-columns: minmax(0,1fr) auto; gap: .5rem; }
    .paper-link { grid-area: 1/2; }
    .page-actions { grid-column: 1/-1; }
    .practice-columns { grid-template-columns: minmax(0, 1fr); gap: 1.4rem; }
    .topic-intro { margin-top: .75rem; }
  }
</style>
