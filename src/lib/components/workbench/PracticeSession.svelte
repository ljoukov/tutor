<script lang="ts">
  import { page } from '$app/state';
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { AttemptResult } from '#lib/progress/model.ts';
  import ExerciseDescription from './ExerciseDescription.svelte';
  import PythonEditor from './PythonEditor.svelte';
  import RunResults from './RunResults.svelte';
  import TutorPanel from './TutorPanel.svelte';
  import { PythonRunner, type PythonCaseResult, type PythonProgress } from './python/runner';

  type Action = 'run' | 'submit';
  let { question, draftKey, onAttempt }: {
    question: PracticeQuestion;
    draftKey: string;
    onAttempt?: (result: AttemptResult) => void;
  } = $props();
  const id = $props.id();

  let code = $state<string | undefined>();
  let editorCode = $derived(code ?? question.starterCode);

  const runner = new PythonRunner();
  let runVersion = 0;
  let results = $state<PythonCaseResult[]>([]);
  let action = $state<Action>('run');
  let panel = $state<'tests' | 'ask'>(untrack(() => {
    const requested = page.url.searchParams.get('panel');
    return requested === 'ask' || requested === 'tutor' ? 'ask' : 'tests';
  }));
  let progress = $state<PythonProgress | null>(null);
  let error = $state('');
  let lastRunCode = $state<string | null>(null);
  let stale = $derived(lastRunCode !== null && lastRunCode !== editorCode);
  let output = $derived(tutorOutput(results, stale));
  let submitCases = $derived([
    ...question.examples,
    ...question.tests.filter((test) => !question.examples.some((example) => example.input === test.input && example.output === test.output))
  ]);

  onMount(() => {
    try {
      code = localStorage.getItem(draftKey) ?? undefined;
    } catch {
      // Local storage is optional for the editor.
    }
  });

  onDestroy(() => {
    runVersion += 1;
    runner.dispose();
  });

  function setCode(next: string) {
    code = next;
    try {
      localStorage.setItem(draftKey, next);
    } catch {
      // Keep editing even if local storage is unavailable.
    }
  }

  function tutorOutput(runs: PythonCaseResult[], earlierRevision: boolean): string {
    if (!runs.length) return '';
    const index = runs.findIndex((item) => item.status !== 'passed');
    if (index === -1) return `${runs.length} test cases passed.${earlierRevision ? ' The editor has since changed.' : ''}`;
    const item = runs[index];
    return [
      earlierRevision ? 'These results are from an earlier editor revision.' : '',
      `Test case ${index + 1}: ${item.status}`,
      `Input:\n${item.input.slice(0, 450)}`,
      `Expected:\n${item.expected.slice(0, 450)}`,
      `Output:\n${item.stdout.slice(0, 450)}`,
      item.stderr.slice(0, 500)
    ].filter(Boolean).join('\n');
  }

  function reset() {
    setCode(question.starterCode);
    lastRunCode = null;
    results = [];
    error = '';
  }

  function stop() {
    runVersion += 1;
    runner.cancel();
    progress = null;
    error = 'Run stopped.';
  }

  async function run(nextAction: Action) {
    const cases = nextAction === 'run' ? question.examples : submitCases;
    if (progress || !editorCode.trim() || !cases.length) return;

    const version = ++runVersion;
    const submittedCode = editorCode;
    action = nextAction;
    panel = 'tests';
    error = '';
    results = [];
    progress = { phase: 'loading', done: 0, total: cases.length };

    try {
      const finished = await runner.run(submittedCode, cases, (update) => { progress = update; });
      if (version !== runVersion) return;

      results = finished;
      lastRunCode = submittedCode;
      if (nextAction === 'submit') {
        const passedCases = finished.filter((item) => item.status === 'passed').length;
        onAttempt?.({ passed: passedCases === finished.length, passedCases, totalCases: finished.length });
      }
    } catch (cause) {
      if (version !== runVersion) return;
      error = cause instanceof Error ? cause.message : 'Python could not start. Try again.';
    } finally {
      if (version === runVersion) progress = null;
    }
  }

  let tabs = $state<HTMLButtonElement[]>([]);
  function moveTab(event: KeyboardEvent) {
    const index = panel === 'tests' ? 0 : 1;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': next = 1 - index; break;
      case 'Home': next = 0; break;
      case 'End': next = 1; break;
      default: return;
    }
    event.preventDefault();
    panel = next ? 'ask' : 'tests';
    tabs[next]?.focus();
  }
</script>

<div class="workbench">
  <ExerciseDescription {question} />

  <section class="editor" aria-label="Python workspace">
    <header class="editor-header">
      <span class="file">main.py</span>
      <div class="actions">
        <button type="button" class="reset" title="Reset code" onclick={reset} disabled={progress !== null || editorCode === question.starterCode}>Reset</button>
        <button type="button" class="run" onclick={() => progress ? stop() : run('run')} disabled={!progress && (!editorCode.trim() || !question.examples.length)}>{progress ? 'Stop' : 'Run'}</button>
        <button type="button" class="submit" onclick={() => run('submit')} disabled={progress !== null || !editorCode.trim() || !question.tests.length}>Submit</button>
      </div>
    </header>

    <PythonEditor code={editorCode} onChange={setCode} />

    <div class="tabs" role="tablist" aria-label="Workspace panels">
      <button type="button" role="tab" id={`${id}-tests`} aria-controls={`${id}-tests-panel`} aria-selected={panel === 'tests'} tabindex={panel === 'tests' ? 0 : -1} onclick={() => panel = 'tests'} onkeydown={moveTab} bind:this={tabs[0]}>Test cases</button>
      <button type="button" role="tab" id={`${id}-ask`} aria-controls={`${id}-ask-panel`} aria-selected={panel === 'ask'} tabindex={panel === 'ask' ? 0 : -1} onclick={() => panel = 'ask'} onkeydown={moveTab} bind:this={tabs[1]}>Ask</button>
    </div>
    <div role="tabpanel" id={`${id}-tests-panel`} aria-labelledby={`${id}-tests`} tabindex="0" hidden={panel !== 'tests'}>
      <RunResults {results} {progress} {action} {error} {stale} />
    </div>
    <div role="tabpanel" id={`${id}-ask-panel`} aria-labelledby={`${id}-ask`} hidden={panel !== 'ask'}>
      <TutorPanel questionId={question.id} code={editorCode} runOutput={output} active={panel === 'ask'} />
    </div>
  </section>
</div>

<style>
  .workbench { display: grid; grid-template-columns: minmax(0, .96fr) minmax(0, 1.04fr); gap: 1.15rem; align-items: start; }
  .editor { min-inline-size: 0; color: var(--editor-ink); background: var(--editor-panel); border: 1px solid var(--editor-line); border-radius: .72rem; overflow: hidden; }
  .editor-header { display: flex; align-items: center; justify-content: space-between; min-block-size: 3.5rem; gap: .55rem; padding: .5rem .72rem .5rem 1rem; border-block-end: 1px solid var(--editor-line); background: var(--editor-toolbar); }
  .file { color: var(--editor-muted); font: 500 .81rem / 1.2 var(--mono, monospace); }
  .actions, .tabs { display: flex; align-items: center; gap: .42rem; }
  button { font: inherit; white-space: nowrap; }
  .actions button { border: 1px solid var(--editor-line); border-radius: .35rem; color: var(--editor-ink); background: transparent; padding: .38rem .64rem; font-size: .81rem; cursor: pointer; }
  .actions button:hover:not(:disabled) { background: var(--editor-active); }
  .actions button:disabled { cursor: default; opacity: .5; }
  .actions .run { min-inline-size: 3.4rem; }
  .actions .submit { color: var(--editor-on-success); background: var(--editor-success); border-color: var(--editor-success); font-weight: 700; }
  .actions .submit:hover:not(:disabled) { background: var(--editor-success-hover); }
  .actions .reset { padding-inline: .4rem; border-color: transparent; color: var(--editor-muted); }
  .tabs { gap: .25rem; padding-inline: .6rem; border-block: 1px solid var(--editor-line); background: var(--editor-toolbar); }
  .tabs button { border: 0; border-block-end: 2px solid transparent; border-radius: 0; color: var(--editor-muted); background: transparent; cursor: pointer; padding: .6rem .55rem .45rem; font-size: .86rem; }
  .tabs button[aria-selected='true'] { color: var(--editor-ink); border-block-end-color: var(--editor-focus); }
  button:focus-visible { outline: 2px solid var(--editor-focus); outline-offset: 2px; }
  @media (max-width: 840px) { .workbench { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 360px) { .editor-header { padding-inline: .45rem; } .actions { gap: .24rem; } }
</style>
