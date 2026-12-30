<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import { codingDifficulty, codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { questionTrack } from '#lib/curriculum/index.js';
  import { curriculumBankHref, curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import { skillById } from '#lib/curriculum/skills.js';
  import { chooseUnsolvedExerciseForSkill, codingForTopic, topicProblemHref } from '#lib/curriculum/topic-practice.js';
  import { techniques } from '#lib/curriculum/techniques/index.js';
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

  let { lesson, text, textUnavailable = false, hasMoreText }: {
    lesson: Lesson;
    text?: { id: string; title: string; detail?: string; difficulty?: Difficulty }[];
    textUnavailable?: boolean;
    hasMoreText: boolean;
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
  const problems = $derived(codingForTopic(lesson.id));
  const verified = $derived(practice.activityStatus === 'ready');
  const unsolved = $derived(problems.filter(({ id }) => !solved(id)));
  const next = $derived(!verified || !paper.allowsAssistance ? undefined : skill
    ? chooseUnsolvedExerciseForSkill(skill.id, practice.progress, practice.now)
    : unsolved[0] && { question: unsolved[0], href: topicProblemHref(unsolved[0].id, lesson.id) });
  const alternatives = $derived([...unsolved, ...problems.filter(({ id }) => solved(id))]
    .filter(({ id }) => id !== next?.question.id).slice(0, 2));
  const allSolved = $derived(verified && problems.length > 0 && !unsolved.length);
  const checking = $derived(practice.activityStatus === 'loading' || paper.status === 'loading');
  const bankStatus = $derived(allSolved ? 'solved' : verified ? 'unsolved' : undefined);
  const bankHref = $derived(skill && curriculumBankHref({ skill: skill.id, status: bankStatus }));

  function solved(id: string) {
    return verified && Boolean(practice.progress[id]?.solved);
  }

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
    {#if techniques.some(item => item.skill === lesson.id)}
      <a class="group-link" href={'/curriculum?view=techniques&focus=' + lesson.id}>
        Past-paper techniques <ArrowRight size={14} aria-hidden="true" />
      </a>
    {/if}
  </header>

  {#if example}<WorkedExample {example} />{/if}

  <section class="topic-practice" aria-labelledby="topic-practice-title">
    <h3 id="topic-practice-title">Practice this topic</h3>
    {#if problems.length && !paper.active}
      <div class="topic-action">
        <div>
          <p>Suggested problem</p>
          {#if next}
            <div class="rated-title"><strong>{next.question.title}</strong><DifficultyLabel difficulty={codingDifficulty(next.question.id)} rating={codingDifficultyRating(next.question.id)} /></div>
          {:else if checking}
            <LoadingStatus label="Finding your next problem…" compact />
          {:else if allSolved}
            <p class="suggestion-note">You’ve solved every coding problem in this topic.</p>
          {:else if paper.status === 'unavailable'}
            <p class="suggestion-note">Paper status is unavailable.</p>
          {:else}
            <p class="suggestion-note">Your current progress is unavailable.</p>
          {/if}
        </div>
        {#if next}
          <a class="button primary" href={next.href}>Open problem <ArrowRight size={16} aria-hidden="true" /></a>
        {:else if checking}
          <span class="button-placeholder" aria-hidden="true"></span>
        {:else if bankHref}
          <a class="button" href={bankHref}>{allSolved ? 'Review solved problems' : 'Browse problems'} <ArrowRight size={16} aria-hidden="true" /></a>
        {/if}
      </div>
    {/if}

    <div class="practice-columns" class:single-column={!problems.length}>
      {#if problems.length}
        <section aria-labelledby="topic-coding-title">
          <h4 id="topic-coding-title">Coding problems</h4>
          <div class="problem-list">
            {#each alternatives as question (question.id)}
              <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)} difficulty={codingDifficulty(question.id)} rating={codingDifficultyRating(question.id)}
                solved={solved(question.id)} href={topicProblemHref(question.id, lesson.id)} />
            {/each}
          </div>
          {#if bankHref && (next || checking || paper.active)}
            <a class="quiet-link" href={bankHref}>More problems <ArrowRight size={15} aria-hidden="true" /></a>
          {/if}
        </section>
      {/if}
      <section aria-labelledby="topic-text-title">
        <h4 id="topic-text-title">Text problems</h4>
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
  </section>

  {#if previous || following}
    <nav class="adjacent" aria-label="Adjacent topics">
      {#if previous}<a href={curriculumTopicHref(previous.id)}><ArrowLeft size={15} aria-hidden="true" /> {topicTitle(previous)}</a>{/if}
      {#if following}<a class="next" href={curriculumTopicHref(following.id)}>{topicTitle(following)} <ArrowRight size={15} aria-hidden="true" /></a>{/if}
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
  .topic-practice { margin-top: clamp(1.3rem, 3vw, 2rem); }
  .topic-action { display: grid; grid-template-columns: minmax(0, 1fr) auto; justify-items: start; align-items: center; gap: .65rem 1.25rem; background: var(--hero); border: 1px solid var(--hero-line); border-radius: .55rem; margin: .85rem 0 1rem; padding: .8rem clamp(.85rem, 2.4vw, 1.3rem); }
  .topic-action > div { min-block-size: 3.1rem; }
  .topic-action p { margin-bottom: .15rem; color: var(--hero-muted); font-size: .85rem; }
  .rated-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .1rem .65rem; }
  .rated-title strong { font: 520 1.46rem/1.2 var(--display); }
  .button-placeholder { inline-size: 9.5rem; block-size: 44px; border-radius: .45rem; background: var(--hero-line); }
  .practice-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem clamp(1.2rem, 4vw, 3.2rem); }
  .practice-columns > section { min-width: 0; }
  .practice-columns.single-column { grid-template-columns: minmax(0, 45rem); }
  .problem-list { border-top: 1px solid var(--line); }
  .text-content { min-height: 9.75rem; }
  .text-placeholder { display: grid; gap: .9rem; align-content: start; border-top: 1px solid var(--line); padding: .8rem .45rem; }
  .placeholder-line { width: min(65%, 15rem); height: .65rem; border-radius: .25rem; background: var(--hover); }
  .text-notice { color: var(--muted); font-size: .9rem; line-height: 1.4; }
  button.quiet-link { background: none; border: 0; cursor: pointer; margin-inline-start: .35rem; }
  h3 { margin-bottom: .6rem; font: 520 clamp(1.32rem, 1.12rem + .8vw, 1.7rem)/1.15 var(--display); }
  h4 { margin: 0 0 .6rem; font-size: 1rem; font-weight: 650; }
  .topic-action .suggestion-note { color: var(--ink); line-height: 1.4; }
  .quiet-link, .adjacent a { display: inline-flex; align-items: center; gap: .42rem; min-height: 44px; color: var(--link); text-decoration: none; font-size: .9rem; font-weight: 620; }
  .quiet-link:hover, .adjacent a:hover { text-decoration: underline; text-underline-offset: .2em; }
  .quiet-link { margin-top: .2rem; }
  .adjacent { display: flex; flex-wrap: wrap; align-items: center; gap: .15rem .65rem; margin-top: .95rem; padding-top: .35rem; border-top: 1px solid var(--line); }
  .adjacent a :global(svg) { flex: none; }
  .next { margin-left: auto; }
  @media (max-width: 740px) {
    .practice-columns { grid-template-columns: minmax(0, 1fr); }
    .topic-action { grid-template-columns: minmax(0, 1fr); }
  }
</style>
