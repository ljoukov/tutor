<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { guardReload } from '#lib/release.js';
  import { noteStudyEvent, runOutcome } from '#lib/activity/events.js';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Play from '@lucide/svelte/icons/play';
  import Square from '@lucide/svelte/icons/square';
  import type { RunContext } from '#lib/tutor/context.svelte.ts';
  import { editSnapshotLimit, runDiagnosticLimit, workSnapshot } from '#lib/activity/work-snapshot.js';
  import PythonEditor from '#lib/components/workbench/PythonEditor.svelte';
  import RunTiming from '#lib/components/workbench/RunTiming.svelte';
  import type { PythonRunTiming } from '#lib/components/workbench/python/run-timing.js';
  import { PythonRunner, type PythonCaseResult, type PythonProgress } from '#lib/components/workbench/python/runner.js';
  import { getPythonSettings } from '#lib/python/settings.svelte.js';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';

  let { code, onchange, readonly = false, captureWork = false, label = 'Python scratchpad', title = 'Python 3', input, oninput, onask }: {
    code: string; onchange: (value: string) => void; readonly?: boolean; label?: string; title?: string;
    input: string; oninput: (value: string) => void; captureWork?: boolean;
    onask?: (snapshot: RunContext) => void;
  } = $props();
  const uid = $props.id();
  const runner = new PythonRunner(getPythonSettings());
  const studyScreen = getStudyScreen();
  let phase = $state<PythonProgress['phase'] | null>(null);
  let result = $state<PythonCaseResult | null>(null);
  let timing = $state<PythonRunTiming>();
  let note = $state('');
  let snapshot = $state.raw<RunContext | null>(null);
  let version = 0;
  onMount(() => guardReload({ blocked: () => phase ? 'Wait for Python to finish or stop the run.' : undefined }));

  function stop() {
    noteStudyEvent('run', { outcome: 'stopped' });
    version++;
    runner.cancel();
    phase = null;
    timing = undefined;
    note = 'Run stopped.';
  }
  onDestroy(() => { if (phase) noteStudyEvent('run', { outcome:'stopped' }); version++; runner.dispose(); });
  onMount(() => {
    const stopOnExit = () => { if (phase) stop(); };
    window.addEventListener('pagehide', stopOnExit, true);
    return () => window.removeEventListener('pagehide', stopOnExit, true);
  });

  async function run() {
    if (!studyScreen.allowed || phase || !code.trim()) return;
    const current = ++version;
    const program = code;
    result = null;
    timing = undefined;
    snapshot = null;
    note = '';
    phase = 'loading';
    try {
      const [finished] = await runner.run(program, [{input, output: ''}], (progress) => {
        if (version === current) phase = progress.phase;
      }, (update) => {
        if (version === current) timing = update;
      });
      if (version === current) {
        result = finished;
        const output = [`Input\n${finished.input || '(empty)'}`, `Output\n${finished.stdout || '(empty)'}`];
        if (finished.stderr) output.push(`Error\n${finished.stderr}`);
        snapshot = { label: 'Scratch run', code: program, runOutput: output.join('\n\n') };
        const outcome = runOutcome([finished], false);
        noteStudyEvent('run', { outcome, ...(captureWork && { snapshot: workSnapshot(program, editSnapshotLimit),
          ...(outcome !== 'passed' && { runOutput: (finished.stderr || snapshot.runOutput).slice(-runDiagnosticLimit) }) }) });
      }
    } catch (error) {
      if (version === current) {
        note = error instanceof Error ? error.message : 'Python could not start.';
        noteStudyEvent('run', { outcome: 'runner-error',
          ...(captureWork && { runOutput: note.slice(0, runDiagnosticLimit), snapshot: workSnapshot(program, editSnapshotLimit) }) });
      }
    } finally { if (version === current) phase = null; }
  }
  function shortcut(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && !event.isComposing) {
      event.preventDefault(); event.stopPropagation(); void run();
    }
  }
</script>

<section aria-label={label}>
  <header><strong>{title}</strong>
    <button type="button" disabled={!phase && !code.trim()} onclick={() => phase ? stop() : run()}>
      {#if phase}<Square size={14} aria-hidden="true" />Stop{:else}<Play size={14} aria-hidden="true" />Run{/if}
    </button>
  </header>
  {#if readonly}
    <pre class="saved">{code || 'No code submitted.'}</pre>
  {:else}
    <div class="editor"><PythonEditor {code} shortcutsId={uid} onChange={onchange} onShortcut={shortcut} /></div>
    <span class="sr-only" id={uid}>Tab indents. Escape then Tab leaves the editor. Control or Command and Enter runs the program.</span>
  {/if}
  <label class="input"><span>Standard input</span><textarea rows="2" value={input} oninput={(event) => oninput(event.currentTarget.value)} spellcheck="false" autocapitalize="off"></textarea></label>
    {#if phase || note}<p class="status" role="status">{phase === 'loading' ? 'Starting Python…' : phase === 'remote' ? 'Running in the cloud…' : phase ? 'Running…' : note}</p>{/if}
    {#if result}
      <div class="output" aria-live="polite">
        <strong>Output</strong><pre>{result.stdout || (result.stderr ? '—' : '(empty)')}</pre>
        {#if result.stderr}<strong class="error">Error</strong><pre class="error">{result.stderr}</pre>{/if}
        {#if onask && snapshot}
          <button class="ask-result" type="button" onclick={() => snapshot && onask?.(snapshot)}><MessageCircle size={14} aria-hidden="true" />Ask about this run</button>
        {/if}
      </div>
    {/if}
  {#if !phase}<RunTiming {timing} />{/if}
</section>

<style>
  section { --run-timing-margin: 0 .7rem .6rem; min-width: 0; border: 1px solid var(--editor-line); border-radius: .45rem; background: var(--editor-panel); color: var(--editor-ink); overflow: hidden; }
  header { display: flex; align-items: center; justify-content: space-between; min-height: 42px; padding: .25rem .6rem; background: var(--editor-toolbar); border-bottom: 1px solid var(--editor-line); }
  header strong, label, .output strong { font-size: .86rem; }
  button { display: inline-flex; gap: .35rem; align-items: center; min-height: 32px; padding: 0 .6rem; border: 1px solid var(--editor-line); background: var(--editor-panel); border-radius: .3rem; color: var(--editor-ink); }
  button:disabled { opacity: .5; }
  .editor { height: clamp(13rem,35vh,22rem); display: flex; flex-direction: column; }
  .input, .output { display: grid; gap: .32rem; padding: .6rem .7rem; border-top: 1px solid var(--editor-line); }
  textarea { width: 100%; resize: vertical; min-height: 2.5rem; font: .9rem/1.45 var(--mono); color: var(--editor-ink); background: var(--editor-bg); border: 1px solid var(--editor-line); border-radius: .3rem; padding: .35rem .45rem; }
  pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: .9rem/1.55 var(--mono); }
  .saved { padding: .75rem; }
  .ask-result { justify-self: start; color: var(--editor-function); }
  .error { color: var(--editor-error); }
  .status { margin: 0; padding: .4rem .7rem; font-size: .86rem; color: var(--editor-muted); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (any-pointer: coarse) { button { min-height: 44px; } textarea { font-size: 1rem; } }
</style>
