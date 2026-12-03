<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import { findQuestion, questionTrack, questions, papers } from '#lib/curriculum/index.ts';
  import { courseStages } from '#lib/curriculum/course.js';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { practiceSequence } from '#lib/curriculum/sequence.js';
  import CourseMap from '#lib/components/CourseMap.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import DailyWelcome from '#lib/components/focus/DailyWelcome.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  const practice = getProgress();
  const hasPracticed = $derived(Object.keys(practice.progress).length > 0);
  const solved = $derived(questions.filter((question) => practice.progress[question.id]?.solved).length);
  const upcoming = $derived(practiceSequence.filter(({ question }) => !practice.progress[question.id]?.solved).slice(0, 3));
  const next = $derived(chooseNextExercise(practice.progress, practice.recommendation));
  const lesson = $derived(next?.lesson);
  const stage = $derived(courseStages.find((entry) => entry.id === lesson?.stage));
  const currentExercises = $derived(lesson ? lesson.exercises.flatMap((id) => {
    const question = findQuestion(id);
    return question ? [{ question, href: `/practice/${id}?topic=${lesson.id}` }] : [];
  }) : next ? upcoming : practiceSequence.slice(-3));
  const upcomingTopics = $derived.by(() => {
    const groups = new Map<string, typeof upcoming>();
    for (const entry of upcoming) {
      if (currentExercises.some(({ question }) => question.id === entry.question.id)) continue;
      const title = entry.lesson?.title ?? 'More practice';
      const group = groups.get(title) ?? [];
      group.push(entry);
      groups.set(title, group);
    }
    return groups;
  });
  const years = papers.map((paper) => paper.year);
</script>

<svelte:head><title>BIO</title></svelte:head>

<div class="page dashboard">
  <section class="intro" aria-labelledby="page-title">
    <div class="hero-copy">
      <p class="eyebrow"><DailyWelcome fallback="British Informatics Olympiad · Round 1" /></p>
      <h1 id="page-title">BIO practice</h1>
      {#if next}
        <p class="recommended"><strong>{next.question.title}</strong>{#if next.reason}<span>{next.reason}</span>{/if}</p>
        <a class="button start" href={next.href}>{hasPracticed ? 'Continue practice' : 'Start practice'}</a>
      {:else}
        <a class="button start" href="/curriculum#exercises">Revisit exercises</a>
      {/if}
    </div>
    <div class="hero-curriculum">
      <CourseMap active={stage?.id ?? ''} darkBackdrop />
    </div>
    <details class="mobile-stages">
      <summary>Course stages</summary>
      <CourseMap active={stage?.id ?? ''} darkBackdrop />
    </details>
  </section>

  <div class="dashboard-content">
    <section class="practice" aria-labelledby="topic-heading">
      <div class="section-head">
        <div>
          <p class="eyebrow">{stage?.title ?? 'Exercise library'}</p>
          <h2 id="topic-heading">{lesson?.title ?? (next ? 'More practice' : 'Revisit exercises')}</h2>
        </div>
      </div>
      <div class="problem-list">
        {#each currentExercises as { question, href } (question.id)}
          <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)}
            {href} solved={practice.progress[question.id]?.solved} />
        {/each}
      </div>
      {#each upcomingTopics as [title, entries] (title)}
        <h3 class="next-topic">{title}</h3>
        <div class="problem-list">
          {#each entries as { question, href } (question.id)}
            <ProblemRow title={question.title} description={question.skill} track={questionTrack(question)} {href} />
          {/each}
        </div>
      {/each}
    </section>

    <aside class="overview" aria-labelledby="practice-summary">
      <div class="summary-heading">
        <CircleCheck size={17} aria-hidden="true" />
        <h2 id="practice-summary">Practice progress</h2>
      </div>
      <div class="score"><strong>{solved}</strong><span> / {questions.length} solved</span></div>
      <progress value={solved} max={Math.max(1, questions.length)} aria-label="Practice problems solved"></progress>
      <p class="daily-note">{practice.activity.todaySolved >= 2 ? `${practice.activity.todaySolved} solved today` : `${practice.activity.todaySolved} of 2 solved today`}</p>
      <a class="quick-link" href="/progress">View progress <ChevronRight size={16} aria-hidden="true" /></a>
      <a class="archive-link" href="/papers">
        <BookOpen size={20} aria-hidden="true" />
        <span><strong>Paper practice</strong><small>{Math.min(...years)}–{Math.max(...years)}</small></span>
        <ChevronRight size={16} class="archive-chevron" aria-hidden="true" />
      </a>
    </aside>
  </div>
</div>

<style>
  .dashboard { padding-top: clamp(1rem, 3.7vw, 2.75rem); }
  .intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 35%); gap: clamp(1.8rem, 7vw, 7rem); align-items: center; padding: clamp(1.4rem, 5vw, 3.65rem); background: var(--hero); color: var(--hero-ink); border: 1px solid var(--hero-line); border-radius: .65rem; }
  .intro .eyebrow { display: flex; align-items: center; gap: .65rem; color: var(--hero-muted); margin-bottom: 1.15rem; }
  .intro .eyebrow::before { content: ''; flex: 0 0 1.25rem; height: 1px; background: var(--accent); }
  .intro .eyebrow :global(span) { font: 560 1rem/1.45 'Instrument Sans Variable', sans-serif; text-transform: none; letter-spacing: 0; }
  .intro h1 { font-size: clamp(2.45rem, 1.9rem + 2.25vw, 3.55rem); line-height: 1.06; }
  .recommended { display: grid; gap: .2rem; margin-top: .85rem; }
  .recommended span { color: var(--muted); font-size: .87rem; line-height: 1.4; max-width: 56ch; }
  .start { margin-top: .85rem; background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .start:hover { background: var(--accent-hover); border-color: transparent; }
  .hero-curriculum { --grid-ink: var(--hero-grid-ink); --grid-line: var(--hero-grid-line); --grid-base: var(--hero-grid); padding: clamp(.85rem, 2vw, 1.35rem); border: 1px solid var(--hero-line); border-radius: .48rem; background: var(--hero-panel); }
  .dashboard-content { display: grid; grid-template-columns: minmax(0, 1fr) minmax(236px, .39fr); gap: clamp(1.5rem, 4vw, 3rem); margin-top: clamp(1.8rem, 4vw, 3.4rem); }
  .section-head { display: flex; justify-content: space-between; gap: 1rem; align-items: end; margin-bottom: .8rem; }
  .section-head .eyebrow { margin-bottom: .35rem; }
  .problem-list { border-top: 1px solid var(--line); }
  .overview { align-self: start; background: var(--panel); border: 1px solid var(--line); border-radius: .55rem; padding: 1.15rem; }
  .summary-heading { display: flex; align-items: center; gap: .5rem; color: var(--sage); }
  .summary-heading h2 { color: var(--ink); font: 650 1rem 'Instrument Sans Variable', sans-serif; letter-spacing: normal; }
  .score { margin: .6rem 0 .25rem; display: flex; gap: .2rem; align-items: baseline; }
  .score strong { font: 520 3rem/1 var(--display); }
  .score span { color: var(--muted); font-size: .92rem; }
  progress { display: block; width: 100%; height: .48rem; border: 0; border-radius: 2rem; background: var(--progress-track); accent-color: var(--sage); }
  progress::-webkit-progress-bar { background: var(--progress-track); border-radius: 2rem; }
  progress::-webkit-progress-value { background: var(--sage); border-radius: 2rem; }
  .quick-link { display: flex; align-items: center; gap: .35rem; color: var(--link); margin-top: .85rem; font-size: .92rem; text-underline-offset: .22em; }
  .archive-link { display: flex; align-items: center; gap: .65rem; margin-top: 1.05rem; border-top: 1px solid var(--line); padding-top: .9rem; text-decoration: none; }
  .archive-link:hover strong { text-decoration: underline; }
  .archive-link small { display: block; color: var(--muted); margin-top: .14rem; }
  .archive-link :global(.archive-chevron) { margin-left: auto; }
  .next-topic { font: 520 clamp(1.55rem, 2.8vw, 2rem)/1.12 var(--display); margin: 1.6rem 0 .6rem; }
  .daily-note { margin-top: .7rem; color: var(--muted); font-size: .94rem; line-height: 1.45; }
  .mobile-stages { display: none; }
  @media (max-width: 760px) { .intro, .dashboard-content { grid-template-columns: 1fr; } .intro { gap: 1.25rem; } .hero-curriculum { display: none; }
    .mobile-stages { display: block; color: var(--hero-ink); border-top: 1px solid var(--hero-line); }
    .mobile-stages summary { padding-top: .6rem; min-height: 44px; cursor: pointer; font-weight: 600; }
    .overview { grid-row: 1; }
    .dashboard-content { margin-top: 1.25rem; } }
</style>
