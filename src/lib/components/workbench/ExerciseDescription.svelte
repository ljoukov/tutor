<script lang="ts">
  import { page } from '$app/state';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import CornerUpLeft from '@lucide/svelte/icons/corner-up-left';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import DifficultyNote from '#lib/components/DifficultyNote.svelte';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import LearnerReviewLink from '#lib/components/quality/LearnerReviewLink.svelte';
  import { protectStatementClipboard } from '#lib/components/protect-statement-clipboard.js';
  import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import type { PracticeTopicLink } from '#lib/curriculum/topic-practice.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { paperSourceLabels } from '#lib/papers/navigation.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { rememberStep } from '#lib/progress/step-return.js';
  import { repairLabel, smallerExercise } from '#lib/curriculum/next-exercise.js';
  import { blindTitle, checkLabel } from '#lib/curriculum/check-mode.js';
  import { exampleTopics } from '#lib/curriculum/round-one/examples.js';
  import { adaptiveExercise } from '#lib/curriculum/skills.js';
  import type { SteppingStone } from '#lib/curriculum/stepping-stones.js';
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { AssessmentMode } from '#lib/progress/model.ts';
  import { cloudPythonAddressSpaceMiB, pythonCaseTimeoutMs } from '#lib/python/limits.js';
  import RelatedText, { type TextProblemLink } from './RelatedText.svelte';

  let { question, relatedText, steppingStones, topics, reserved, assessment = null, assisted = false, suggestedStepId }: {
    question: PracticeQuestion; relatedText: TextProblemLink[]; steppingStones: SteppingStone[];
    topics: PracticeTopicLink[]; reserved: ReadonlySet<number>;
    assessment?: AssessmentMode | null; assisted?: boolean; suggestedStepId?: string;
  } = $props();
  const runtimeLimits = `${pythonCaseTimeoutMs / 1000} seconds per test case · ${cloudPythonAddressSpaceMiB} MB memory · Python standard library only`;
  const titleId = $props.id();
  const practice = getProgress();
  const paper = getPaperLock();
  const rating = $derived(codingDifficultyRating(question.id));
  const paperLabels = $derived(question.sourceRefs.filter(ref => !ref.year || !reserved.has(ref.year)).flatMap(paperSourceLabels));
  const externalSources = $derived(question.sourceRefs.filter((source) => !source.year));
  const placement = $derived(adaptiveExercise(question.id));
  const record = $derived(practice.progress[question.id]);
  const reviewAttempt = $derived.by(() => {
    if (!record?.solved) return;
    if (record.latest.passed) return record.latest.attemptId;
    return record.bestQuality?.attemptId ?? record.firstSolved?.attemptId ?? (record.best.passed ? record.best.attemptId : undefined);
  });
  const needsSupport = $derived(paper.allowsAssistance && assessment && assisted && !record?.solved);
  const smaller = $derived(needsSupport && practice.activityStatus === 'ready'
    ? smallerExercise(question.id, practice.progress) : undefined);
  const suggested = $derived.by(() => {
    if (!suggestedStepId || assessment || record?.solved || !paper.allowsAssistance || practice.activityStatus !== 'ready' ||
      practice.progress[suggestedStepId]?.solved) return;
    const role = adaptiveExercise(suggestedStepId)?.role;
    if (role === 'check' || role === 'transfer') return;
    const linked = steppingStones.find(stone => stone.id === suggestedStepId);
    if (linked) return linked;
    const step = smallerExercise(question.id, practice.progress);
    if (step?.id === suggestedStepId) return { id: step.id, title: step.title, href: '/practice/' + encodeURIComponent(step.id) };
  });
  let stepsOpen = $state(false);
  function followStep(id: string) {
    if (!assessment && !record?.solved && !practice.progress[id]?.solved && paper.allowsAssistance) {
      rememberStep(page.data.user?.id, question.id, id);
    }
  }
</script>

{#snippet contract(title: string, text: string)}
  <section class="contract-section">
    <h2>{title}</h2>
    <ProblemProse {text} />
  </section>
{/snippet}

<article aria-labelledby={titleId} data-protected-statement {@attach protectStatementClipboard}>
  <header>
    <div class="metadata">
      <DifficultyLabel difficulty={rating?.difficulty} {rating} />
      {#if reviewAttempt || !practice.progressReady}
        <LearnerReviewLink questionId={question.id} attemptId={reviewAttempt} />
      {:else if assessment}
        <span>{assisted ? 'Practice attempt' : checkLabel(question.id, assessment)}</span>
      {:else if suggested && !stepsOpen}
        {@const step = suggested}
        <a class="suggested" href={step.href} aria-label={repairLabel(question.id, step.id) + ' · ' + step.title}
          aria-describedby={titleId + '-suggestion'} title={step.title} onclick={() => followStep(step.id)}>
          <span>Try <strong>{step.title}</strong></span>
          <span id={titleId + '-suggestion'}><DifficultyLabel rating={codingDifficultyRating(step.id)} compact /></span>
        </a>
      {/if}
    </div>
    <h1 id={titleId}>{assessment && !assisted && !record?.solved ? blindTitle(question) : question.title}</h1>
    {#if paperLabels.length}
      <p class="paper-references">Practice for {paperLabels.join(' · ')}</p>
    {/if}
    {#if !assessment}<DifficultyNote reason={rating?.reason} />{/if}
    {#if topics.length && !paper.active && (paper.allowsAssistance || paper.status === 'loading')}
      <nav class="topic-links" class:loading={paper.status === 'loading'} inert={!paper.allowsAssistance} aria-label="Problem topics">
        {#each topics as topic (topic.id)}
          <a href={topic.href}><BookOpen size={14} aria-hidden="true" /><span>{topic.title}</span></a>
        {/each}
      </nav>
    {/if}
    {#if steppingStones.length}
      <details class="stepping-stones" bind:open={stepsOpen}>
        <summary>Stepping stones</summary>
        <ul>
          {#each steppingStones as stone (stone.id)}
            <li>
              <a href={stone.href} aria-label={stone.title} aria-describedby={titleId + '-' + stone.id} onclick={() => followStep(stone.id)}>
                <span>{stone.title}</span>
                <span id={titleId + '-' + stone.id}><DifficultyLabel rating={codingDifficultyRating(stone.id)} compact /></span>
              </a>
              <p>{stone.reason}</p>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  </header>

  <div class="prompt"><ProblemProse text={question.prompt} /></div>

  {#if question.figure?.kind === 'table'}
    <div class="table-scroll">
      <table>
        <caption>{question.figure.caption}</caption>
        <thead><tr>{#each question.figure.columns as column, index (index)}<th scope="col">{column}</th>{/each}</tr></thead>
        <tbody>
          {#each question.figure.rows as row, index (index)}
            <tr>{#each row as cell, column (column)}<td>{cell}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}

  {@render contract('Input', question.input)}
  {@render contract('Output', question.output)}
  {#if question.constraints}{@render contract('Constraints', question.constraints)}{/if}
  {@render contract('Runtime limits', runtimeLimits)}

  {#if question.examples.length}
    <section class="examples" aria-label="Example cases">
      {#each question.examples as example, index (index)}
        <div class="example">
          <h2>{question.examples.length === 1 ? 'Example' : `Example ${index + 1}`}</h2>
          <div class="sample">
            <div>
              <h3>Input</h3>
              <pre>{example.input}</pre>
            </div>
            <div>
              <h3>Output</h3>
              <pre>{example.output}</pre>
            </div>
          </div>
          {#if !assessment && example.explanation}<div class="trace"><ProblemProse text={example.explanation} /></div>{/if}
        </div>
      {/each}
    </section>
  {/if}

  {#if assessment && (assisted || record?.solved)}
    <DifficultyNote reason={rating?.reason} />
  {/if}

  {#if needsSupport && placement}
    <div class="support">
      {#if smaller}
        <a class="smaller" href={`/practice/${smaller.id}`}>
          <CornerUpLeft size={15} aria-hidden="true" />
          <span>
            {repairLabel(question.id, smaller.id)}
            <span class="support-title"><strong>{smaller.title}</strong> <DifficultyLabel rating={codingDifficultyRating(smaller.id)} compact /></span>
          </span>
        </a>
      {/if}
      <a class="smaller" href={curriculumTopicHref(exampleTopics[placement.skillId]) + '#worked-example'}>Read the topic guide</a>
    </div>
  {/if}

  <RelatedText items={relatedText} />

  {#if externalSources.length}
    <footer>
      <h2>Sources</h2>
      <ul>
        {#each externalSources as source, index (index)}
          <li>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.label}
            </a>
          </li>
        {/each}
      </ul>
    </footer>
  {/if}
</article>

<style>
  article { container: statement / inline-size; min-inline-size: 0; min-block-size: 0; overflow: auto; scrollbar-color: var(--editor-line) transparent; padding: clamp(.9rem, 1.5vw, 1.55rem); background: var(--editor-panel); color: var(--editor-ink); --difficulty-note-ink: var(--editor-muted); }
  header { margin-block-end: 1rem; }
  h1 { font-family: var(--display); font-size: clamp(1.375rem, calc(1.2rem + .5vw), 1.75rem); font-weight: 550; line-height: 1.2; letter-spacing: -.018em; margin: .45rem 0 0; }
  .metadata { --review-link: var(--editor-function); display: flex; justify-content: space-between; align-items: center; gap: .75rem; min-height: 2rem; color: var(--editor-muted); font-size: .82rem; }
  .metadata .suggested { display: flex; align-items: center; min-inline-size: 0; gap: .4rem; min-height: 2rem; color: var(--editor-muted); font-size: inherit; text-decoration: none; }
  .suggested span:first-child { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .suggested strong { color: var(--editor-function); text-decoration: underline; text-underline-offset: .18em; }
  .topic-links { display: flex; flex-wrap: wrap; gap: 0 .75rem; min-inline-size: 0; margin-block-start: .45rem; }
  .paper-references { margin:.35rem 0 0; font-size:.85rem; color:var(--editor-muted); }
  .topic-links.loading { visibility: hidden; }
  .topic-links a { display: inline-flex; align-items: center; gap: .35rem; font-size: .82rem; font-weight: 600; }
  .topic-links a :global(svg) { flex: none; }
  .stepping-stones { margin-block-start: .45rem; }
  .stepping-stones summary {
    width: fit-content; padding: .35rem 0; cursor: pointer; color: var(--editor-function); font-size: .9rem; font-weight: 600;
  }
  .stepping-stones summary:hover { text-decoration: underline; text-underline-offset: .18em; }
  .stepping-stones ul { list-style: none; padding: .2rem 0 .25rem .75rem; margin: 0; border-inline-start: 2px solid var(--editor-line); }
  .stepping-stones li + li { margin-block-start: .6rem; }
  .stepping-stones a { display: inline-flex; align-items: baseline; flex-wrap: wrap; gap: .1rem .4rem; font-weight: 600; overflow-wrap: anywhere; text-decoration: none; }
  .stepping-stones a > span:first-child { text-decoration: underline; text-underline-offset: .18em; }
  .stepping-stones p { max-inline-size: 58ch; margin: .14rem 0 0; color: var(--editor-muted); font-size: .85rem; line-height: 1.38; }
  @media (any-pointer: coarse) {
    .metadata, .metadata .suggested { min-height: 44px; }
    .stepping-stones summary, .stepping-stones a, .topic-links a { align-content: center; min-height: 44px; }
  }
  .prompt, .contract-section, .trace { max-inline-size: 67ch; }
  .contract-section { margin-block-start: 1rem; }
  .support { display: flex; flex-wrap: wrap; column-gap: 1rem; margin-block-start: .6rem; }
  .smaller { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; text-decoration: none; color: var(--editor-muted); }
  .support-title { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: .12rem .4rem; }
  .smaller strong { color: var(--editor-function); font-weight: 600; text-decoration: underline; text-underline-offset: .2em; }
  .table-scroll { overflow: auto; margin-block-start: 1.1rem; }
  table { border-collapse: collapse; font-size: .88rem; }
  caption { text-align: start; margin-block-end: .45rem; color: var(--editor-muted); }
  th, td { border: 1px solid var(--editor-line); padding: .45rem .65rem; text-align: start; }
  th { background: var(--editor-toolbar); }
  .examples { border-block-start: 1px solid var(--editor-line); margin-block-start: 1.12rem; padding-block-start: .95rem; }
  .example + .example { margin-block-start: .9rem; }
  h2 { font-family: inherit; font-size: .95rem; font-weight: 650; line-height: 1.35; margin: 0 0 .38rem; }
  .sample { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-radius: .45rem; background: var(--editor-toolbar); border: 1px solid var(--editor-line); }
  .sample > div { min-width: 0; padding: .56rem .65rem; }
  .sample > div + div { border-inline-start: 1px solid var(--editor-line); }
  .sample h3 { font: 500 .78rem / 1.3 var(--mono, monospace); margin: 0 0 .4rem; color: var(--editor-muted); }
  pre { font: 500 .86rem / 1.5 var(--mono, monospace); margin: 0; overflow: auto; }
  .trace { color: var(--editor-muted); margin-block-start: .55rem; --problem-prose-size: .94rem; }
  footer { border-block-start: 1px solid var(--editor-line); padding-block-start: .8rem; margin-block-start: 1.05rem; }
  footer ul { margin: 0; padding: 0; list-style: none; }
  footer li + li { margin-block-start: .35rem; }
  a { color: var(--editor-function); font-size: .9rem; text-decoration-thickness: 1px; text-underline-offset: .18em; }
  @container statement (max-width: 23rem) {
    .sample { grid-template-columns: minmax(0, 1fr); }
    .sample > div + div { border-inline-start: none; border-block-start: 1px solid var(--editor-line); }
  }
</style>
