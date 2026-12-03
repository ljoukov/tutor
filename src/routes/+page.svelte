<script lang="ts">
  import { BookOpen, ChevronRight, CircleCheck, Layers3 } from '@lucide/svelte';
  import { findQuestion, questions, studyDays, papers } from '#lib/curriculum/index.ts';
  import CurriculumGrid from '#lib/components/CurriculumGrid.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  const practice = getProgress();
  const firstDay = studyDays.find((day) => day.questionIds.length) ?? studyDays[0];
  const firstExercise = firstDay?.questionIds[0] ?? questions[0]?.id;
  const solved = $derived(questions.filter((question) => practice.progress[question.id]?.solved).length);
  const nextDay = $derived(studyDays.find((day) => day.questionIds.some((id) => !practice.progress[id]?.solved)) ?? firstDay);
  const nextExercise = $derived(nextDay?.questionIds.find((id) => !practice.progress[id]?.solved) ?? firstExercise);
</script>

<svelte:head><title>Practice · BIO Tutor</title></svelte:head>

<div class="page dashboard">
  <section class="intro" aria-labelledby="page-title">
    <div class="hero-copy">
      <p class="eyebrow">British Informatics Olympiad · Round 1</p>
      <h1 id="page-title">BIO practice</h1>
      <p class="subtitle">Work through past papers, practise in Python and get a hint when you’re stuck.</p>
      <div class="hero-actions">
        {#if nextExercise}
          <a class="button start" href={`/practice/${nextExercise}`}>{solved ? 'Continue practice' : 'Start practice'}</a>
        {/if}
        <a class="plan-link" href="/curriculum">View curriculum <ChevronRight size={16} aria-hidden="true" /></a>
      </div>
    </div>
    <div class="hero-curriculum">
      <div class="grid-header"><span>20-day study plan</span><Layers3 size={18} aria-hidden="true" /></div>
      <CurriculumGrid days={studyDays} selectedDay={nextDay?.day ?? 1} />
    </div>
  </section>

  <div class="dashboard-content">
    {#if nextDay}
      <section class="practice" aria-labelledby="day-heading">
        <div class="section-head">
          <div>
            <p class="eyebrow">Day {nextDay.day} of {studyDays.length}</p>
            <h2 id="day-heading">{nextDay.title}</h2>
          </div>
        </div>
        <div class="problem-list">
          {#each nextDay.assignments as assignment (assignment.track)}
            {@const question = assignment.questionId ? findQuestion(assignment.questionId) : undefined}
            <ProblemRow title={question?.title ?? assignment.title} description={assignment.description}
              track={assignment.track} href={question ? `/practice/${question.id}` : assignment.url}
              external={!question} solved={question ? practice.progress[question.id]?.solved : false} />
          {/each}
        </div>
      </section>
    {/if}

    <aside class="overview" aria-labelledby="practice-summary">
      <div class="summary-heading">
        <CircleCheck size={17} aria-hidden="true" />
        <h2 id="practice-summary">Practice progress</h2>
      </div>
      <div class="score"><strong>{solved}</strong><span> / {questions.length} solved</span></div>
      <progress value={solved} max={Math.max(1, questions.length)} aria-label="Practice problems solved"></progress>
      <a class="quick-link" href="/progress">View progress <ChevronRight size={16} aria-hidden="true" /></a>
      <a class="archive-link" href="/papers">
        <BookOpen size={20} aria-hidden="true" />
        <span><strong>Past papers</strong><small>{papers[0] && papers.at(-1) ? `${Math.min(...papers.map((paper) => paper.year))}–${Math.max(...papers.map((paper) => paper.year))}` : ''}</small></span>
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
  .intro h1 { font-size: clamp(3rem, 7.7vw, 6.2rem); }
  .subtitle { max-width: 37ch; color: var(--hero-muted); line-height: 1.55; margin-top: .9rem; font-size: 1.08rem; }
  .hero-actions { display: flex; gap: 1.2rem; align-items: center; flex-wrap: wrap; margin-top: 1.5rem; }
  .start { background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .start:hover { background: var(--accent-hover); border-color: transparent; }
  .plan-link { display: inline-flex; align-items: center; gap: .25rem; font-size: .91rem; color: var(--hero-ink); text-decoration-thickness: 1px; text-underline-offset: .25em; }
  .hero-curriculum { --grid-ink: var(--hero-grid-ink); --grid-line: var(--hero-grid-line); --grid-base: var(--hero-grid); padding: clamp(.85rem, 2vw, 1.35rem); border: 1px solid var(--hero-line); border-radius: .48rem; background: var(--hero-panel); }
  .grid-header { display: flex; align-items: center; justify-content: space-between; gap: .8rem; margin-bottom: .8rem; color: var(--hero-ink); font-weight: 620; }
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
  @media (max-width: 760px) { .intro, .dashboard-content { grid-template-columns: 1fr; } .intro { gap: 1.25rem; } .hero-curriculum { max-width: 440px; } }
</style>
