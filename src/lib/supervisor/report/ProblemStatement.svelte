<script lang="ts">
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import type { ReviewProblem } from '#lib/supervisor/replay.js';

  let { problem }: { problem: ReviewProblem } = $props();
</script>

<article aria-labelledby="statement-title">
  <h2 id="statement-title">Problem statement</h2>
  {#if problem.rules}<ProblemProse text={problem.rules} />{/if}
  {#if problem.example}<ProblemProse text={problem.example} />{/if}
  {#if problem.diagram}<pre>{problem.diagram}</pre>{/if}
  {#if problem.partContext}<ProblemProse text={problem.partContext} />{/if}
  <ProblemProse text={problem.prompt} />
  {#if problem.figure?.kind === 'table'}
    <div class="table">
      <table>
        <caption>{problem.figure.caption}</caption>
        <thead><tr>{#each problem.figure.columns as column}<th scope="col">{column}</th>{/each}</tr></thead>
        <tbody>{#each problem.figure.rows as row}<tr>{#each row as cell}<td>{cell}</td>{/each}</tr>{/each}</tbody>
      </table>
    </div>
  {/if}
  {#each [['Input', problem.input], ['Output', problem.output], ['Constraints', problem.constraints]] as [label, text] (label)}
    {#if text}<section><h3>{label}</h3><ProblemProse {text} /></section>{/if}
  {/each}
  {#each problem.examples ?? [] as sample, i}
    <section><h3>Example {i + 1}</h3>
      <div class="sample"><div><h4>Input</h4><pre>{sample.input}</pre></div><div><h4>Output</h4><pre>{sample.output}</pre></div></div>
    </section>
  {/each}
</article>

<style>
  article { border-top: 2px solid var(--line); padding: 1rem 0; min-width: 0; }
  h2 { font-size: 1.85rem; margin-bottom: .8rem; }
  h3, h4 { font: inherit; font-size: 1rem; font-weight: 650; margin: 0 0 .35rem; }
  h4 { font-size: .82rem; color: var(--muted); }
  section, .table { margin-top: 1rem; }
  .table, pre { overflow: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid var(--line); padding: .35rem; text-align: left; }
  .sample { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  .sample > div { background: var(--panel); border: 1px solid var(--line); border-radius: .3rem; padding: .6rem; }
  pre { margin: 0; font: .86rem/1.55 var(--mono); }
</style>
