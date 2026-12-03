<script lang="ts">
  import type { PythonCaseResult, PythonProgress } from './python/runner';

  interface Props {
    results: PythonCaseResult[];
    progress: PythonProgress | null;
    action: 'run' | 'submit';
    error: string;
    stale: boolean;
  }

  let { results, progress, action, error, stale }: Props = $props();
  let passed = $derived(results.filter((result) => result.status === 'passed').length);
  let firstFailure = $derived(results.findIndex((result) => result.status !== 'passed'));

  const labels = {
    passed: 'Passed',
    'wrong-answer': 'Wrong output',
    error: 'Error',
    timeout: 'Time limit'
  } as const;
</script>

<div class="results" aria-busy={progress !== null}>
  {#if progress}
    <p class="notice" role="status">
      <span class="activity" aria-hidden="true"></span>
      {progress.phase === 'loading' ? 'Starting Python…' : `Running ${progress.done}/${progress.total} cases…`}
    </p>
  {:else if error}
    <p class="notice failure" role="status">{error}</p>
  {:else if results.length}
    <div class="summary" role="status">
      <strong>{passed}/{results.length} {action === 'run' ? 'examples' : 'cases'} passed</strong>
      {#if stale}<span>Code changed since this run</span>{/if}
    </div>
    <ul>
      {#each results as result, index (index)}
        <li>
          <details open={index === firstFailure || (firstFailure === -1 && index === 0)}>
            <summary>
              <span>{action === 'run' ? 'Example' : 'Case'} {index + 1}</span>
              <span class="case-status" class:passed={result.status === 'passed'}>{labels[result.status]}</span>
            </summary>
            <dl>
              <div><dt>Input</dt><dd><pre>{result.input || '—'}</pre></dd></div>
              <div><dt>Expected</dt><dd><pre>{result.expected || '—'}</pre></dd></div>
              <div><dt>Output</dt><dd><pre>{result.stdout || '—'}</pre></dd></div>
            </dl>
            {#if result.stderr}<pre class="stderr">{result.stderr}</pre>{/if}
          </details>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="notice">Run the examples to check your output.</p>
  {/if}
</div>

<style>
  .results { block-size: 14.5rem; overflow: auto; scrollbar-color: var(--editor-line) transparent; }
  .notice, .summary { margin: 0; padding: .85rem 1rem; font-size: .86rem; color: var(--editor-muted); }
  .notice { display: flex; align-items: center; gap: .55rem; }
  .failure { background: var(--editor-error-bg); color: var(--editor-error); }
  .activity { width: .65rem; aspect-ratio: 1; border: 1px solid var(--editor-line); border-block-start-color: var(--editor-focus); border-radius: 100%; animation: rotate .8s linear infinite; }
  @keyframes rotate { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .activity { animation: none; } }
  .summary { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .4rem .8rem; }
  .summary strong { color: var(--editor-ink); font-weight: 620; }
  .summary span { font-size: .78rem; }
  ul { list-style: none; margin: 0; padding: 0 .8rem .8rem; }
  li + li { margin-block-start: .4rem; }
  details { border: 1px solid var(--editor-line); border-radius: .38rem; }
  summary { padding: .5rem .7rem; cursor: pointer; font-size: .83rem; }
  summary::marker { color: var(--editor-muted); }
  .case-status { float: inline-end; color: var(--editor-error); }
  .case-status.passed { color: var(--editor-pass); }
  dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; border-block-start: 1px solid var(--editor-line); }
  dl > div { min-inline-size: 0; padding: .5rem .65rem; }
  dl > div + div { border-inline-start: 1px solid var(--editor-line); }
  dt { font-size: .74rem; color: var(--editor-muted); }
  dd { margin: .25rem 0 0; }
  pre { font: .8rem / 1.5 var(--mono, monospace); margin: 0; overflow: auto; }
  .stderr { border-block-start: 1px solid var(--editor-line); color: var(--editor-error); background: var(--editor-error-bg); padding: .55rem .65rem; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
