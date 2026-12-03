<script lang="ts">
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';

  let { question }: { question: PracticeQuestion } = $props();
  const titleId = $props.id();
</script>

<article aria-labelledby={titleId}>
  <header>
    <div class="metadata">
      <span>{question.skill}</span>
      <span>{question.difficulty}</span>
      {#if question.marks > 0}
        <span>{question.marks} {question.marks === 1 ? 'mark' : 'marks'}</span>
      {/if}
    </div>
    <h1 id={titleId}>{question.title}</h1>
  </header>

  <div class="prompt">{question.prompt}</div>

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
  article { min-inline-size: 0; padding: clamp(1.25rem, 3vw, 2.3rem); background: var(--panel, #fff); color: var(--ink, #17251f); border: 1px solid var(--line, #d8e0d5); border-radius: .72rem; }
  header { margin-block-end: 1.6rem; }
  h1 { font: 600 clamp(2rem, 4vw, 3.2rem) / 1.07 var(--display, Georgia, serif); letter-spacing: -.035em; margin: .8rem 0 0; }
  .metadata { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .75rem; color: var(--muted, #485d4e); font-size: .82rem; }
  .metadata span + span { display: inline-flex; gap: .75rem; align-items: center; }
  .metadata span + span::before { content: ''; inline-size: .22rem; block-size: .22rem; border-radius: 100%; background: currentColor; }
  .prompt { font-size: 1rem; line-height: 1.68; white-space: pre-wrap; overflow-wrap: anywhere; max-inline-size: 67ch; }
  .table-scroll { overflow: auto; margin-block-start: 1.1rem; }
  table { border-collapse: collapse; font-size: .88rem; }
  caption { text-align: start; margin-block-end: .45rem; color: var(--muted, #485d4e); }
  th, td { border: 1px solid var(--line, #d8e0d5); padding: .45rem .65rem; text-align: start; }
  th { background: var(--paper, #f7f7f1); }
  .examples { border-block-start: 1px solid var(--line, #d8e0d5); margin-block-start: 1.6rem; padding-block-start: 1.35rem; }
  .example + .example { margin-block-start: 1.2rem; }
  h2 { font-size: .98rem; font-weight: 640; margin: 0 0 .65rem; }
  .sample { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-radius: .45rem; background: var(--paper, #f7f7f1); border: 1px solid var(--line, #d8e0d5); }
  .sample > div { min-width: 0; padding: .8rem .9rem; }
  .sample > div + div { border-inline-start: 1px solid var(--line, #d8e0d5); }
  .sample h3 { font: 500 .78rem / 1.3 var(--mono, monospace); margin: 0 0 .4rem; color: var(--muted, #485d4e); }
  pre { font: 500 .86rem / 1.5 var(--mono, monospace); margin: 0; overflow: auto; }
  p { line-height: 1.55; color: var(--muted, #485d4e); margin: .6rem 0 0; font-size: .9rem; }
  footer { border-block-start: 1px solid var(--line, #d8e0d5); padding-block-start: 1rem; margin-block-start: 1.6rem; }
  footer ul { margin: 0; padding: 0; list-style: none; }
  footer li + li { margin-block-start: .35rem; }
  a { color: var(--leaf, #466846); font-size: .9rem; text-decoration-thickness: 1px; text-underline-offset: .18em; }
</style>
