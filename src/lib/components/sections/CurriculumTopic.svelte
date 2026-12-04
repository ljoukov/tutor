<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import { codingDifficulty } from '#lib/curriculum/difficulty.js';
  import { findQuestion, questionTrack } from '#lib/curriculum/index.js';
  import { curriculumBankHref } from '#lib/curriculum/navigation.js';
  import { adaptiveExercise, guidedExercises, skillById } from '#lib/curriculum/skills.js';
  import { chooseUnsolvedExerciseForSkill, topicProblemHref, unsolvedCodingForTopic } from '#lib/curriculum/topic-practice.js';
  import { courseLessons, type Lesson } from '#lib/curriculum/topics.js';
  import { bioTracks } from '#lib/curriculum/units.js';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import type { Difficulty } from '#lib/curriculum/difficulty.js';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import CourseWrittenExercises from './CourseWrittenExercises.svelte';
  import WorkedExample from './WorkedExample.svelte';

  let { lesson, text, textUnavailable = false, hasMoreText, ready }: {
    lesson: Lesson;
    text?: { id: string; title: string; detail?: string; difficulty?: Difficulty }[];
    textUnavailable?: boolean;
    hasMoreText: boolean;
    ready: boolean;
  } = $props();
  const practice = getProgress();
  const paper = getPaperLock();
  const skill = $derived(skillById(lesson.id));
  const track = $derived(bioTracks.find(({ number }) => number === skill?.track));
  const group = $derived(courseLessons.filter(({ id, stage }) => track ? skillById(id)?.track === track.number : stage === 'exam'));
  const index = $derived(group.indexOf(lesson));
  const previous = $derived(group[index - 1]);
  const following = $derived(group[index + 1]);
  const example = $derived(walkthroughs[lesson.id]);
  const unsolved = $derived.by(() => {
    if (!practice.progressReady) return [];
    const guided = guidedExercises(lesson.id);
    const problemIds = new Set(skill ? [...guided, ...unsolvedCodingForTopic(skill.id, practice.progress).map(({ id }) => id)] : guided);
    return [...problemIds].flatMap((id) => {
      const question = !practice.progress[id]?.solved && findQuestion(id);
      return question ? [question] : [];
    });
  });
  const next = $derived(!practice.progressReady || paper.active ? undefined : skill
    ? chooseUnsolvedExerciseForSkill(skill.id, practice.progress, practice.now)
    : unsolved[0] && { question: unsolved[0], href: topicProblemHref(unsolved[0].id, lesson.id) });
  const alternatives = $derived(unsolved.filter(({ id }) => id !== next?.question.id && adaptiveExercise(id)?.role !== 'transfer').slice(0, 2));
  const allSolved = $derived(practice.progressReady && !unsolved.length);
  const hasCoding = $derived(Boolean(skill || lesson.exercises.length));

  function topicTitle(entry: Lesson) {
    return skillById(entry.id)?.title ?? entry.title.replace(/^Mixed practice · /, '');
  }
</script>

<section class="lesson" aria-labelledby="lesson-heading">
  <header class="topic-intro">
    <a class="group-link" href={track ? '/curriculum#topics-q' + track.number : '/curriculum#mixed-topic-heading'}>
      <ArrowLeft size={14} aria-hidden="true" />
      {track ? 'Q' + track.number + ' · ' + track.title : 'Mixed practice'}
    </a>
    <h2 id="lesson-heading">{topicTitle(lesson)}</h2>
    <p class="description">{lesson.focus}</p>
  </header>

  {#if next}
    <div class="topic-action">
      <div>
        <p>Suggested problem</p>
        <div class="rated-title"><strong>{next.question.title}</strong><DifficultyLabel difficulty={codingDifficulty(next.question.id)} /></div>
      </div>
      <a class="button primary" href={next.href}>Open problem <ArrowRight size={16} aria-hidden="true" /></a>
    </div>
  {/if}

  {#if example}<WorkedExample {example} {ready} />{/if}

  <div class="practice-columns" class:single-column={!hasCoding}>
    {#if hasCoding}
      <section aria-labelledby="topic-coding-title">
        <h3 id="topic-coding-title">Coding problems</h3>
        {#if alternatives.length}
          <div class="problem-list">
            {#each alternatives as question (question.id)}
              <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)} difficulty={codingDifficulty(question.id)}
                href={topicProblemHref(question.id, lesson.id)} />
            {/each}
          </div>
        {:else if skill && allSolved}
          <p class="topic-complete">You’ve solved every coding problem in this topic.</p>
        {/if}
        {#if skill}
          <a class="quiet-link" href={curriculumBankHref({ skill: skill.id, status: allSolved ? 'solved' : 'unsolved' })}>
            {allSolved ? 'Review solved problems' : 'More problems'} <ArrowRight size={15} aria-hidden="true" />
          </a>
        {/if}
      </section>
    {/if}
    <section aria-labelledby="topic-text-title">
      <h3 id="topic-text-title">Text problems</h3>
      <div class="text-content">
        {#if !text}
          <div class="text-placeholder">
            <LoadingStatus label="Loading text problems…" compact />
            <div class="placeholder-line" aria-hidden="true"></div>
            <div class="placeholder-line" aria-hidden="true"></div>
          </div>
        {:else}
          {#if textUnavailable}
            <p class="text-notice">Some text problems are temporarily unavailable.
              <button type="button" class="quiet-link" onclick={() => invalidate('bio:paper-status')}>Retry</button>
            </p>
          {:else if !text.length}
            <p class="text-notice">No text problems are available for this topic.</p>
          {/if}
          <CourseWrittenExercises exercises={text} />
          {#if skill && hasMoreText}
            <a class="quiet-link" href={curriculumBankHref({ skill: skill.id, kind: 'written' })}>
              More text problems <ArrowRight size={15} aria-hidden="true" />
            </a>
          {/if}
        {/if}
      </div>
    </section>
  </div>

  {#if previous || following}
    <nav class="adjacent" aria-label="Adjacent topics">
      {#if previous}<a href={'/curriculum?topic=' + previous.id}><ArrowLeft size={15} aria-hidden="true" /> {topicTitle(previous)}</a>{/if}
      {#if following}<a class="next" href={'/curriculum?topic=' + following.id}>{topicTitle(following)} <ArrowRight size={15} aria-hidden="true" /></a>{/if}
    </nav>
  {/if}
</section>

<style>
  .lesson { min-width: 0; }
  .topic-intro { margin-bottom: 1rem; }
  .group-link { display: inline-flex; align-items: center; gap: .42rem; min-height: 44px; margin-top: -.65rem; margin-bottom: .2rem; color: var(--link); font-size: .85rem; font-weight: 620; text-decoration: none; }
  .group-link:hover { text-decoration: underline; text-underline-offset: .2em; }
  .topic-intro h2 { max-width: 29ch; text-wrap: balance; }
  .description { max-width: 68ch; margin-top: .55rem; color: var(--muted); line-height: 1.55; }
  .topic-action { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; gap: .65rem 1.25rem; background: var(--hero); border: 1px solid var(--hero-line); border-radius: .55rem; margin: .85rem 0 1rem; padding: .8rem clamp(.85rem, 2.4vw, 1.3rem); }
  .topic-action p { margin-bottom: .15rem; color: var(--hero-muted); font-size: .85rem; }
  .rated-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .1rem .65rem; }
  .rated-title strong { font: 520 1.46rem/1.2 var(--display); }
  .practice-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem clamp(1.2rem, 4vw, 3.2rem); margin-top: clamp(1.3rem, 3vw, 2rem); }
  .practice-columns > section { min-width: 0; }
  .practice-columns.single-column { grid-template-columns: minmax(0, 45rem); }
  .problem-list { border-top: 1px solid var(--line); }
  .text-content { min-height: 9.75rem; }
  .text-placeholder { display: grid; gap: .9rem; align-content: start; border-top: 1px solid var(--line); padding: .8rem .45rem; }
  .placeholder-line { width: min(65%, 15rem); height: .65rem; border-radius: .25rem; background: var(--hover); }
  .text-notice { color: var(--muted); font-size: .9rem; line-height: 1.4; }
  button.quiet-link { background: none; border: 0; cursor: pointer; margin-inline-start: .35rem; }
  h3 { margin-bottom: .6rem; font: 520 clamp(1.32rem, 1.12rem + .8vw, 1.7rem)/1.15 var(--display); }
  .topic-complete { margin-bottom: .15rem; color: var(--muted); line-height: 1.4; }
  .quiet-link, .adjacent a { display: inline-flex; align-items: center; gap: .42rem; min-height: 44px; color: var(--link); text-decoration: none; font-size: .9rem; font-weight: 620; }
  .quiet-link:hover, .adjacent a:hover { text-decoration: underline; text-underline-offset: .2em; }
  .quiet-link { margin-top: .2rem; }
  .adjacent { display: flex; flex-wrap: wrap; align-items: center; gap: .15rem .65rem; margin-top: .95rem; padding-top: .35rem; border-top: 1px solid var(--line); }
  .adjacent a :global(svg) { flex: none; }
  .next { margin-left: auto; }
  @media (max-width: 740px) {
    .practice-columns { grid-template-columns: minmax(0, 1fr); }
  }
</style>
