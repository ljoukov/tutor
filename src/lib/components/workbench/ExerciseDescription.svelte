<script lang="ts">
  import CornerUpLeft from '@lucide/svelte/icons/corner-up-left';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { smallerExercise } from '#lib/curriculum/sequence.js';
  import { adaptiveExercise, exercisesForSkill } from '#lib/curriculum/skills.js';
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { AssessmentMode } from '#lib/progress/model.ts';
  import RelatedText, { type TextProblemLink } from './RelatedText.svelte';

  let { question, relatedText, assessment = null, assisted = false }: {
    question: PracticeQuestion; relatedText: TextProblemLink[]; assessment?: AssessmentMode | null; assisted?: boolean;
  } = $props();
  const titleId = $props.id();
  const practice = getProgress();
  const placement = $derived(adaptiveExercise(question.id));
  const solved = $derived(new Set(Object.keys(practice.progress).filter((id) => practice.progress[id].solved)));
  const needsSupport = $derived(!solved.has(question.id) && (!assessment || assisted));
  const smaller = $derived(needsSupport && (placement
    ? exercisesForSkill(placement.skillId, 'prerequisite').find(({ id }) => id !== question.id && !solved.has(id))
    : smallerExercise(question.id, solved)));
</script>

<article aria-labelledby={titleId}>
  <header>
    <div class="metadata">
      {#if assessment}<span>{assisted ? 'Practice attempt' : assessment === 'transfer' ? 'Mixed check' : 'Quick check'}</span>
      {:else}<span>{question.skill}</span><span>{question.difficulty}</span>{/if}
    </div>
    <h1 id={titleId}>{question.title}</h1>
  </header>

  <div class="prompt">{question.prompt}</div>
  {#if smaller}
    <a class="smaller" href={`/practice/${smaller.id}`}><CornerUpLeft size={15} aria-hidden="true" /><span>Try a smaller problem <strong>{smaller.title}</strong></span></a>
  {/if}
  {#if needsSupport && assessment && placement}
    <a class="smaller" href={`/curriculum?topic=${placement.skillId}#worked-example`}>See a worked example</a>
  {/if}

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

  {#if question.examples.length}
    <section class="examples" aria-label="Example cases">
      {#each question.examples as example, index (index)}
        <div class="example">
          <h2>{question.examples.length === 1 ? 'Example' : `Example ${index + 1}`}</h2>
          <div class="sample">
            <div>
              <h3>Input</h3>
              <pre>{example.input || '—'}</pre>
            </div>
            <div>
              <h3>Output</h3>
              <pre>{example.output || '—'}</pre>
            </div>
          </div>
          {#if example.explanation}<p>{example.explanation}</p>{/if}
        </div>
      {/each}
    </section>
  {/if}

  <RelatedText items={relatedText} />

  {#if question.sourceRefs.length}
    <footer>
      <h2>Sources</h2>
      <ul>
        {#each question.sourceRefs as source, index (index)}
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
  article { min-inline-size: 0; min-block-size: 0; overflow: auto; scrollbar-color: var(--editor-line) transparent; padding: clamp(.9rem, 1.5vw, 1.55rem); background: var(--editor-panel); color: var(--editor-ink); }
  header { margin-block-end: 1rem; }
  h1 { font-family: var(--display); font-size: clamp(1.375rem, calc(1.2rem + .5vw), 1.75rem); font-weight: 550; line-height: 1.2; letter-spacing: -.018em; margin: .45rem 0 0; }
  .metadata { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .75rem; color: var(--editor-muted); font-size: .82rem; }
  .metadata span + span { display: inline-flex; gap: .75rem; align-items: center; }
  .metadata span + span::before { content: ''; inline-size: .22rem; block-size: .22rem; border-radius: 100%; background: currentColor; }
  .prompt { font-size: 1rem; line-height: 1.58; white-space: pre-wrap; overflow-wrap: anywhere; max-inline-size: 67ch; }
  .smaller { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; margin-top: .45rem; text-decoration: none; color: var(--editor-muted); }
  .smaller strong { margin-inline-start: .3rem; color: var(--editor-function); font-weight: 600; text-decoration: underline; text-underline-offset: .2em; }
  .table-scroll { overflow: auto; margin-block-start: 1.1rem; }
  table { border-collapse: collapse; font-size: .88rem; }
  caption { text-align: start; margin-block-end: .45rem; color: var(--editor-muted); }
  th, td { border: 1px solid var(--editor-line); padding: .45rem .65rem; text-align: start; }
  th { background: var(--editor-toolbar); }
  .examples { border-block-start: 1px solid var(--editor-line); margin-block-start: 1.12rem; padding-block-start: .95rem; }
  .example + .example { margin-block-start: .9rem; }
  h2 { font-family: inherit; font-size: .88rem; letter-spacing: -.01em; font-weight: 650; margin: 0 0 .52rem; }
  .sample { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-radius: .45rem; background: var(--editor-toolbar); border: 1px solid var(--editor-line); }
  .sample > div { min-width: 0; padding: .56rem .65rem; }
  .sample > div + div { border-inline-start: 1px solid var(--editor-line); }
  .sample h3 { font: 500 .78rem / 1.3 var(--mono, monospace); margin: 0 0 .4rem; color: var(--editor-muted); }
  pre { font: 500 .86rem / 1.5 var(--mono, monospace); margin: 0; overflow: auto; }
  p { line-height: 1.55; color: var(--editor-muted); margin: .6rem 0 0; font-size: .9rem; }
  footer { border-block-start: 1px solid var(--editor-line); padding-block-start: .8rem; margin-block-start: 1.05rem; }
  footer ul { margin: 0; padding: 0; list-style: none; }
  footer li + li { margin-block-start: .35rem; }
  a { color: var(--editor-function); font-size: .9rem; text-decoration-thickness: 1px; text-underline-offset: .18em; }
</style>
