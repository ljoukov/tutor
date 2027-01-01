<script lang="ts">
  import { guardReload } from '#lib/release.js';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Check from '@lucide/svelte/icons/check';
  import CodeXml from '@lucide/svelte/icons/code-xml';
  import Maximize2 from '@lucide/svelte/icons/maximize-2';
  import Minimize2 from '@lucide/svelte/icons/minimize-2';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Terminal from '@lucide/svelte/icons/terminal';
  import { onDestroy, onMount, tick } from 'svelte';
  import { noteStudyEvent, runOutcome, setProblemEvaluating } from '#lib/activity/events.js';
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { SteppingStone } from '#lib/curriculum/stepping-stones.js';
  import type { PracticeTopicLink } from '#lib/curriculum/topic-practice.js';
  import type { AssessmentMode, AttemptResult, PracticeAttempt } from '#lib/progress/model.ts';
  import { canContinueCheck } from '#lib/progress/model.js';
  import { blindTitle } from '#lib/curriculum/check-mode.js';
  import { smallerExercise } from '#lib/curriculum/next-exercise.js';
  import { nextSolveMilestone } from '#lib/progress/activity.js';
  import { medalArtwork } from '#lib/components/AwardMedal.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { PythonDraftClient, type DraftSyncStatus, type EditorDraft } from '#lib/python/draft-client.js';
  import type { PythonDraftHistory } from '#lib/python/draft.js';
  import { getPythonSettings } from '#lib/python/settings.svelte.js';
  import { getAsk } from '#lib/tutor/context.svelte.ts';
  import SolveCelebration from '#lib/components/SolveCelebration.svelte';
  import PracticeToolbar from './PracticeToolbar.svelte';
  import { prepareAwardAudio } from '#lib/progress/award-audio.js';
  import ExerciseDescription from './ExerciseDescription.svelte';
  import PythonEditor from './PythonEditor.svelte';
  import type { TextProblemLink } from './RelatedText.svelte';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { practiceLinks, reservedYears } from '#lib/papers/reserve.js';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import { writtenLockedByPaper, writtenPaperYear } from '#lib/tutor/written-location.js';
  import RunResults from './RunResults.svelte';
  import TestCases from './TestCases.svelte';
  import PaneDivider from './PaneDivider.svelte';
  import { getWorkspaceCommands } from './commands.svelte.ts';
  import { submissionCases } from '#lib/python/submission-cases.js';
  import { PythonRunner, type PythonCaseResult, type PythonProgress } from './python/runner';
  import type { PythonRunTiming } from './python/run-timing';

  import { editSnapshotLimit, runDiagnosticLimit, workSnapshot } from '#lib/activity/work-snapshot.js';

  type Action = 'run' | 'submit';
  type MobilePane = 'problem' | 'code' | 'results';
  let { question, assessment, cued, draftKey, practiceDraftKey, accountId, relatedText, steppingStones, topics, onAttempt }: {
    question: PracticeQuestion;
    assessment: AssessmentMode | null;
    cued: boolean;
    draftKey: string;
    practiceDraftKey: string;
    accountId: string | null;
    relatedText: TextProblemLink[];
    steppingStones: SteppingStone[];
    topics: PracticeTopicLink[];
    onAttempt?: (result: AttemptResult, code: string) => void;
  } = $props();
  const id = $props.id();
  const ask = getAsk();
  const practice = getProgress();
  const paperLock = getPaperLock();
  const studyScreen = getStudyScreen();
  const reserved = $derived(reservedYears(practice.progressReady ? practice.progress : undefined, paperLock.openedYears));
  const availableSteps = $derived(practiceLinks(steppingStones, reserved));
  const availableText = $derived(practiceLinks(relatedText, reserved).filter(({ id }) => paperLock.status === 'ready'
    ? !writtenLockedByPaper(id, paperLock.active?.year)
    : writtenPaperYear(id) === undefined));
  const commands = getWorkspaceCommands();
  const runner = new PythonRunner(getPythonSettings());

  let editorCode = $state('');
  let editor: ReturnType<typeof PythonEditor>;
  let restoredDraft = $state.raw<EditorDraft>();
  let draftClient: PythonDraftClient;
  let draftStatus = $state<DraftSyncStatus>('idle');
  const draftMessages = {
    idle: ['', ''], device: ['Local', 'Draft on this device. Cloud save pending.'],
    saving: ['Saving…', 'Saving draft to your account.'], saved: ['Saved', 'Draft saved to your account.'],
    unavailable: ['Local', 'Cloud draft unavailable. You can keep editing on this device.'],
    'too-large': ['Local', 'This draft is too large to save to your account.'], conflict: ['Conflict', 'Choose which draft to keep.']
  };
  const checkSession = crypto.randomUUID();
  let assisted = $state(false);
  let localHistoryAvailable = true;
  let draftRestored = $state(false);
  const helpKey = $derived(practiceDraftKey + ':help');
  let runVersion = 0;
  let results = $state<PythonCaseResult[]>([]);
  let resultIndex = $state(0);
  let timing = $state<PythonRunTiming>();
  let submittedAttempt = $state.raw<PracticeAttempt | null>(null);
  let celebrateOnSubmit = $state(false);
  let solveDialog: ReturnType<typeof SolveCelebration>;
  let receiptButton = $state<HTMLButtonElement>();
  const accepted = $derived(submittedAttempt?.passed && paperLock.allowsAssistance ? submittedAttempt : null);
  let action = $state<Action>('run');
  let progress = $state<PythonProgress | null>(null);
  let waitingForTests = $state(false);
  let error = $state('');
  let stopped = $state(false);
  let lastRunCode = $state<string | null>(null);
  let stale = $derived(lastRunCode !== null && lastRunCode !== editorCode);
  const submitCases = $derived(submissionCases(question));

  let mobilePane = $state<MobilePane>('problem');
  let descriptionWidth = $state(44);
  let editorHeight = $state(59);
  let expanded = $state(false);
  const expandLabel = $derived(expanded ? 'Restore panels' : 'Expand editor');
  function toggleEditor() {
    mobilePane = 'code';
    expanded = !expanded;
    editor.focus();
  }
  let confirmingReset = $state(false);
  let resetButton = $state<HTMLButtonElement>();
  let cancelButton = $state<HTMLButtonElement>();
  let consoleTab = $state<'cases' | 'result'>('cases');
  let custom = $state(false);
  let customInput = $state('');
  let customExpected = $state('');
  let ranCustom = $state(false);
  // An empty custom expectation asks Python to run without grading the output.
  const unchecked = $derived(ranCustom && !results[0]?.expected.trim() &&
    (results[0]?.status === 'passed' || results[0]?.status === 'wrong-answer'));
  // Keep this signal local to the open problem. A run is never a submission.
  let repeated = $state.raw<{ example: number; passed: number; sources: string[] }>();
  const askedWithWork = $derived.by(() => {
    if (!assisted || assessment) return false;
    const lines = sourceLines(editorCode);
    return lines.length >= 2 || (lines[0]?.trim().length ?? 0) >= 24;
  });
  const suggestedStepId = $derived.by(() => {
    if (assessment || !paperLock.allowsAssistance || practice.activityStatus !== 'ready' || practice.progress[question.id]?.solved ||
      (submittedAttempt && !stale && consoleTab === 'result') || (!askedWithWork && (repeated?.sources.length ?? 0) < 3)) return;
    return smallerExercise(question.id, practice.progress)?.id;
  });

  function sourceLines(code: string) {
    return code.split('\n').map(line => line.trimEnd()).filter(line => line && !line.trimStart().startsWith('#'));
  }
  function noteExamples(code: string, example: number, finished: PythonCaseResult[]) {
    if (example < 0) { repeated = undefined; return; }
    const source = sourceLines(code).join('\n');
    if (!source) return;
    const passed = finished.filter(result => result.status === 'passed').length;
    const prior = repeated?.example === example && passed <= repeated.passed ? repeated.sources : [];
    repeated = { example, passed, sources: prior.length >= 3 || prior.includes(source) ? prior : [...prior, source] };
  }
  let canRun = $derived(!progress && !!editorCode.trim() && (custom || !!question.examples.length));
  let canSubmit = $derived(!progress && !!editorCode.trim() && !!question.tests.length);
  const panes = [
    { key: 'problem', label: 'Problem', Icon: BookOpen }, { key: 'code', label: 'Code', Icon: CodeXml },
    { key: 'results', label: 'Tests', Icon: Terminal }
  ] as const;

  onMount(() => {
    try {
      // Only a mounted workspace can expose a solution method. A prefetched route cannot.
      if (!assessment || cued) localStorage.setItem(helpKey, 'used');
      assisted = !!assessment && (cued || localStorage.getItem(helpKey) === 'used' || !!localStorage.getItem(practiceDraftKey)?.trim());
    } catch { localHistoryAvailable = false; assisted = !!assessment; }
    draftClient = new PythonDraftClient(draftKey, { questionId: question.id, assessment }, accountId, {
      restore: ({ code, history }) => {
        repeated = undefined;
        editorCode = code;
        restoredDraft = { code, history };
      },
      status: (status) => { draftStatus = status; },
      assisted: () => markAssisted(false)
    });
    draftRestored = true;
    const testKey = draftKey + ':reload-test';
    try {
      const test = JSON.parse(sessionStorage.getItem(testKey) ?? 'null');
      if (typeof test?.input === 'string' && typeof test.expected === 'string') {
        customInput = test.input;
        customExpected = test.expected;
        custom = test.selected === true;
        sessionStorage.removeItem(testKey);
      }
    } catch { /* Custom cases are optional until edited. */ }
    const unguard = guardReload({
      blocked: () => progress ? 'Wait for the tests to finish or stop the run.'
        : draftStatus === 'conflict' ? 'Choose which draft to keep first.' : undefined,
      save: () => {
        if (!draftClient.saveForReload(editorCode)) return false;
        if (!customInput && !customExpected) return true;
        const test = JSON.stringify({ input: customInput, expected: customExpected, selected: custom });
        sessionStorage.setItem(testKey, test);
        return sessionStorage.getItem(testKey) === test;
      }
    });
    const helpInAnotherTab = (event: StorageEvent) => {
      if (assessment && event.key === helpKey && event.newValue === 'used') markAssisted();
    };
    const stopOnExit = () => { if (progress) stop(); };
    window.addEventListener('pagehide', stopOnExit, true);
    window.addEventListener('storage', helpInAnotherTab);
    return () => {
      unguard();
      draftClient.dispose();
      window.removeEventListener('pagehide', stopOnExit, true);
      window.removeEventListener('storage', helpInAnotherTab);
    };
  });
  onDestroy(() => {
    if (progress) {
      noteStudyEvent(action, { outcome: 'stopped', ...(lastRunCode !== null && { snapshot: workSnapshot(lastRunCode, editSnapshotLimit) }) });
      setWaiting(false);
    }
    runVersion++;
    runner.dispose();
  });

  $effect(() => {
    const questionId = question?.id;
    if (!questionId) return;
    return commands.attach(() => {
      if (!studyScreen.allowed || question?.id !== questionId) return;
      return {
        questionId, busy: !!progress, waitingForTests, canRun, canSubmit,
        run: () => progress ? stop() : void run('run'), submit: () => void run('submit')
      };
    });
  });
  $effect(() => {
    const questionId = question?.id;
    if (!questionId) return;
    return ask.attachExercise(() => {
      if (!studyScreen.allowed || question?.id !== questionId) return;
      const result = stale || !results.length || unchecked ? undefined : submittedAttempt?.passed ? 'accepted'
        : results[resultIndex].status === 'passed' ? 'passed' : 'failed';
      const output = lastOutput();
      const runOutput = stale && output ? `The code has changed since this run.\n${output}` : output;
      const saved = accepted && lastRunCode !== null ? { attemptId: accepted.attemptId, code: lastRunCode } : undefined;
      return { questionId, title: assessment && !assisted && !practice.progress[questionId]?.solved ? blindTitle(question) : question.title,
        code: editorCode, runOutput, result, accepted: saved, onHelp: markAssisted };
    });
  });
  $effect(() => {
    const previous = practice.progress[question.id];
    if (!draftRestored || !assessment || previous?.firstSolved?.checkSession === checkSession) return;
    if (cued || !canContinueCheck(previous, checkSession)) markAssisted(false);
  });

  function markAssisted(sync = true) {
    if (assisted) return;
    assisted = true;
    try { localStorage.setItem(helpKey, 'used'); } catch { /* The open check still records help. */ }
    if (sync) draftClient?.noteAssistance();
  }
  function setWaiting(waiting: boolean) {
    if (waitingForTests === waiting) return;
    waitingForTests = waiting;
    setProblemEvaluating(question.id, waiting);
  }
  function setCode(next: string, history: () => PythonDraftHistory | null) {
    // A run can still be checking the previous version while the student works.
    if (next !== editorCode) setWaiting(false);
    editorCode = next;
    if (!next.trim()) repeated = undefined;
    draftClient?.edit(next, history);
    if (!accountId) return;
    try {
      const key = 'bio:recent-draft:' + encodeURIComponent(accountId);
      if (next.trim()) {
        localStorage.setItem(key, JSON.stringify({ questionId: question.id, assessment, updatedAt: Date.now() }));
      } else {
        const recent = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (recent?.questionId === question.id && recent.assessment === assessment) localStorage.removeItem(key);
      }
    } catch { /* Resume is optional. The editor still retains the draft. */ }
  }
  function caseLabel(index: number) {
    return ranCustom ? 'Custom case' : `${action === 'run' ? 'Example' : 'Case'} ${index + 1}`;
  }
  function excerpt(text: string, limit: number) {
    if (text.length <= limit) return text;
    const half = Math.floor(limit / 2);
    return text.slice(0, half) + '\n…\n' + text.slice(-half);
  }
  function caseText(index: number, includeCase = true) {
    const result = results[index];
    const status = `${caseLabel(index)}: ${unchecked ? 'unchecked' : result.status}`;
    const diagnostic = excerpt(result.stderr, 1700);
    if (!includeCase) return [status, diagnostic].filter(Boolean).join('\n');
    const summary = ranCustom ? '' : `${results.filter(item => item.status === 'passed').length}/${results.length} ${action === 'run' ? 'examples' : 'test cases'} passed.`;
    const expected = ranCustom && !result.expected.trim() ? 'No expected output supplied.'
      : `${ranCustom ? 'Expected (student supplied)' : 'Expected'}:\n${excerpt(result.expected, 950)}`;
    return [status, summary, `Input:\n${excerpt(result.input, 950)}`, expected,
      `Output:\n${excerpt(result.stdout, 950)}`, diagnostic].filter(Boolean).join('\n');
  }
  function lastOutput() {
    if (error) return stopped ? error : `Runner error: ${error}`;
    return results.length ? caseText(resultIndex) : '';
  }
  function askAboutResult(label: string) {
    if (!paperLock.allowsAssistance) return;
    if (!practice.progress[question.id]?.solved) markAssisted();
    ask.aboutRun({
      label: error ? 'Runner error' : `${caseLabel(resultIndex)} · ${label}`,
      runOutput: lastOutput(), code: lastRunCode ?? editorCode
    });
  }
  async function startReset() {
    confirmingReset = true;
    await tick();
    cancelButton?.focus();
  }
  async function finishReset(confirmed: boolean) {
    confirmingReset = false;
    if (confirmed) {
      editor.clear();
      repeated = undefined;
      lastRunCode = null; results = []; timing = undefined; error = ''; consoleTab = 'cases';
      await tick();
      editor.focus();
    } else {
      await tick();
      resetButton?.focus();
    }
  }
  function stop() {
    noteStudyEvent(action, { outcome: 'stopped', ...(lastRunCode !== null && { snapshot: workSnapshot(lastRunCode, editSnapshotLimit) }) });
    runVersion++;
    runner.cancel();
    setWaiting(false);
    progress = null;
    timing = undefined;
    stopped = true;
    error = 'Run stopped.';
  }
  async function run(next: Action) {
    if (!studyScreen.allowed || (next === 'submit' ? !canSubmit : !canRun)) return;
    const version = ++runVersion;
    const submittedCode = editorCode;
    // Missing history is not evidence of help or of an independent attempt.
    const known = localHistoryAvailable && practice.activityStatus === 'ready';
    const submittedAssistance = assisted || cued || !canContinueCheck(practice.progress[question.id], checkSession)
      ? 'used' as const : 'none' as const;
    if (next === 'submit' && paperLock.allowsAssistance) prepareAwardAudio();
    if (next === 'submit' && !practice.progress[question.id]?.solved) {
      new Image().src = medalArtwork[nextSolveMilestone(practice.activity)];
    }
    ranCustom = next === 'run' && custom;
    const cases = next === 'submit' ? submitCases : ranCustom ? [{ input: customInput, output: customExpected }] : question.examples;
    action = next;
    submittedAttempt = null;
    error = '';
    stopped = false;
    results = [];
    timing = undefined;
    lastRunCode = submittedCode;
    expanded = false;
    mobilePane = 'results';
    consoleTab = 'result';
    confirmingReset = false;
    setWaiting(true);
    progress = { phase: 'loading', done: 0, total: cases.length };
    try {
      const finished = await runner.run(submittedCode, cases, (update) => {
        if (version === runVersion) progress = update;
      }, (update) => {
        if (version === runVersion) timing = update;
      });
      if (version !== runVersion) return;
      results = finished;
      const failed = finished.findIndex((result) => result.status !== 'passed');
      resultIndex = Math.max(0, failed);

      if (next === 'submit') {
        repeated = undefined;
        const passedCases = finished.filter((item) => item.status === 'passed').length;
        onAttempt?.({ passed: passedCases === finished.length, passedCases, totalCases: finished.length,
          ...(assessment && known && { checkSession, assessment: { mode: assessment, assistance: submittedAssistance } }) }, submittedCode);
        celebrateOnSubmit = paperLock.allowsAssistance;
        submittedAttempt = practice.lastSubmission?.questionId === question.id ? practice.lastSubmission : null;
      } else if (!assessment && !ranCustom && paperLock.allowsAssistance) {
        noteExamples(submittedCode, failed, finished);
      }
      noteStudyEvent(next, {
        ...(!unchecked && {
          outcome: runOutcome(finished), cases: finished.length,
          failedCases: finished.filter((item) => item.status !== 'passed').length,
          ...(failed >= 0 && { runOutput: excerpt(caseText(failed, next === 'run'), runDiagnosticLimit - 4) })
        }),
        ...(next === 'submit' && submittedAttempt ? { attemptId: submittedAttempt.attemptId }
          : { snapshot: workSnapshot(submittedCode, editSnapshotLimit) })
      });
    } catch (cause) {
      if (version === runVersion) {
        error = cause instanceof Error ? cause.message : 'Python could not start. Try again.';
        noteStudyEvent(next, { outcome: 'runner-error', runOutput: excerpt(error, runDiagnosticLimit - 4), snapshot: workSnapshot(submittedCode, editSnapshotLimit) });
      }
    } finally {
      if (version === runVersion) {
        setWaiting(false);
        progress = null;
      }
    }
  }
  function editorShortcut(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    void run(event.shiftKey ? 'submit' : 'run');
  }
</script>

<div class="workbench" class:expanded data-pane={mobilePane} style:--description-width={`${descriptionWidth}%`} style:--editor-height={`${editorHeight}%`}>
  <div class="mobile-panes" role="group" aria-label="Workspace view">
    {#each panes as { key, label, Icon } (key)}
      <button type="button" aria-pressed={mobilePane === key} aria-controls={`${id}-${key}`} onclick={() => { expanded = false; mobilePane = key; }}>
        <Icon size={15} aria-hidden="true"/>{label}
      </button>
    {/each}
    <div class="mobile-tools"><PracticeToolbar questionId={question.id} compact /></div>
  </div>
  <div class="problem surface" id={`${id}-problem`}>
    <div class="pane-bar section-name"><BookOpen size={16} aria-hidden="true" />Description</div>
    <ExerciseDescription {question} {assessment} {assisted} {suggestedStepId} {reserved} steppingStones={availableSteps} {topics} relatedText={availableText} />
  </div>
  <PaneDivider orientation="vertical" label="Problem width" panel={`${id}-problem`} min={28} max={65} bind:value={descriptionWidth} />

  <section class="editor" aria-label="Python workspace">
    <div class="code-pane surface" id={`${id}-code`}>
      <header class="pane-bar">
        <span class="section-name"><CodeXml size={17} aria-hidden="true" />Code</span>
        <span class="shortcut-hint" id={`${id}-shortcuts`}><span class="sr-only">Tab indents and Shift+Tab outdents. </span><kbd>Esc</kbd> then <kbd>Tab</kbd> to leave</span>
        <div class="editor-tools">
          {#if confirmingReset}
            <span>Clear code?</span><button type="button" bind:this={cancelButton} onclick={() => finishReset(false)}>Cancel</button>
            <button type="button" onclick={() => finishReset(true)}>Clear</button>
          {:else}
            <span class="language">Python 3</span>
            {#if accountId}<span class="draft-status" title={draftMessages[draftStatus][1]} role="status">
              <span aria-hidden="true">{draftMessages[draftStatus][0]}</span><span class="sr-only">{draftMessages[draftStatus][1]}</span>
            </span>{/if}
            <button type="button" class="icon-button" aria-label="Clear code" title="Clear code" bind:this={resetButton}
              onclick={startReset} disabled={!!progress || !editorCode}><RotateCcw size={15} aria-hidden="true" /></button>
            <button type="button" class="icon-button expand" aria-label={expandLabel} title={expandLabel}
              aria-controls={`${id}-problem ${id}-results`} onclick={toggleEditor} disabled={!!progress}>
              {#if expanded}<Minimize2 size={17} aria-hidden="true" />{:else}<Maximize2 size={17} aria-hidden="true" />{/if}
            </button>
          {/if}
        </div>
      </header>
      <PythonEditor bind:this={editor} shortcutsId={`${id}-shortcuts`} code={editorCode} {restoredDraft} onChange={setCode} onShortcut={editorShortcut} captureWork />
      {#if draftStatus === 'conflict'}
        <div class="draft-conflict" role="group" aria-label="Draft conflict">
          <p>Another device saved a different draft.</p>
          <div>
            <button type="button" onclick={() => draftClient.choose(false)}>Keep this draft</button>
            <button type="button" onclick={() => draftClient.choose(true)}>Load cloud draft</button>
          </div>
        </div>
      {/if}
    </div>
    <PaneDivider orientation="horizontal" label="Code height" panel={`${id}-code`} min={30} max={76} bind:value={editorHeight} />
    <section class="console surface" id={`${id}-results`} aria-label="Test cases and results">
      <div class="console-bar" role="group" aria-label="Test view">
        <button type="button" aria-pressed={consoleTab === 'cases'} onclick={() => consoleTab = 'cases'}><Check size={15} aria-hidden="true" />Test cases</button>
        <button type="button" aria-pressed={consoleTab === 'result'} disabled={!lastRunCode && !error} onclick={() => consoleTab = 'result'}><Terminal size={15} aria-hidden="true" />Test result</button>
      </div>
      <div class="console-scroll">
        {#if consoleTab === 'result'}
          <RunResults blind={!!assessment && !assisted} {results} bind:index={resultIndex} {unchecked} {timing} {progress} {action} {error} {stale} {stopped} {ranCustom} {submittedAttempt}
            bind:receiptButton onReceipt={accepted ? () => solveDialog.showReceipt() : undefined} onAsk={askAboutResult} />
        {:else}
          <TestCases examples={question.examples} bind:custom bind:input={customInput} bind:expected={customExpected} />
        {/if}
      </div>
    </section>
  </section>
</div>

<SolveCelebration bind:this={solveDialog} attempt={accepted} relatedText={availableText} autoOpen={celebrateOnSubmit && !stale}
  onResults={() => { mobilePane = 'results'; consoleTab = 'result'; }}
  onImprove={() => {
    if (!editorCode.trim() && lastRunCode) editorCode = lastRunCode;
    mobilePane = 'code';
    ask.reviewQuality(question.id);
  }}
  onClose={() => receiptButton?.focus({ preventScroll: true })} />

<style>
  .workbench { height: 100%; display: grid; grid-template-columns: var(--description-width) var(--workspace-gap, .45rem) minmax(0, 1fr); }
  .surface { min-width: 0; min-height: 0; overflow: hidden; border: 1px solid var(--editor-line); border-radius: .47rem; background: var(--editor-panel); }
  .workbench :global(.cm-scroller), .problem :global(article) { overscroll-behavior: contain; }
  .problem, .code-pane, .console { display: flex; flex-direction: column; }
  .code-pane { position: relative; container: code / inline-size; }
  .editor { display: grid; grid-template-rows: var(--editor-height) .45rem minmax(0, 1fr); min-width: 0; min-height: 0; }
  /* Keep the editor, statement scroll position and custom cases mounted. */
  .workbench.expanded { grid-template-columns: minmax(0, 1fr); }
  .expanded .editor { grid-template-rows: minmax(0, 1fr); }
  .expanded .problem, .expanded .console, .expanded :global(.divider) { display: none; }
  .pane-bar, .console-bar { display: flex; flex: none; align-items: center; min-height: 2.45rem; background: var(--editor-toolbar); border-bottom: 1px solid var(--editor-line); }
  .pane-bar { padding-inline: .8rem .45rem; justify-content: space-between; }
  .section-name, .console-bar button { display: inline-flex; align-items: center; gap: .43rem; font-size: .88rem; font-weight: 640; }
  .pane-bar.section-name { display: flex; justify-content: flex-start; }
  .shortcut-hint { flex: 1; margin-inline: .6rem; opacity: 0; font-size: .76rem; color: var(--editor-muted); }
  .shortcut-hint kbd { font: inherit; font-weight: 600; }
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .code-pane:has(:global(.code-area:focus-within)) .shortcut-hint { opacity: 1; }
  .editor-tools { display: flex; align-items: center; gap: .4rem; color: var(--editor-muted); font-size: .78rem; }
  .editor-tools > span { white-space: nowrap; }
  .draft-status { inline-size: 3.7rem; text-align: end; }
  .draft-conflict { position: absolute; z-index: 2; inset: auto .65rem .65rem; align-self: end; width: fit-content; max-width: calc(100% - 1.3rem); background: var(--editor-toolbar); color: var(--editor-ink); border: 1px solid var(--editor-line); border-radius: .47rem; padding: .55rem .7rem; font-size: .82rem; }
  .draft-conflict p { margin: 0 0 .35rem; }
  .draft-conflict div { display: flex; flex-wrap: wrap; gap: .35rem; }
  .draft-conflict button { border: 1px solid var(--editor-line); border-radius: .32rem; padding: .35rem .5rem; color: var(--editor-ink); }
  button { border: 0; background: transparent; color: var(--editor-muted); }
  button:hover:not(:disabled) { color: var(--editor-ink); background: var(--editor-active); }
  button:disabled { opacity: .45; cursor: default; }
  .editor-tools button { border-radius: .3rem; padding: .35rem .4rem; }
  .editor-tools .icon-button { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; }
  @container code (max-width: 480px) {
    .shortcut-hint { display: none; }
  }
  @container code (max-width: 332px) {
    .editor-tools .language { display: none; }
  }
  .console-bar { gap: .2rem; padding-inline: .3rem; }
  .console-bar button, .mobile-panes button { min-height: 2.4rem; border-block: 2px solid transparent; padding: 0 .55rem; }
  .console-bar button[aria-pressed=true], .mobile-panes button[aria-pressed=true] { color: var(--editor-ink); border-bottom-color: var(--editor-focus); }
  .console-scroll { overflow: auto; overscroll-behavior: contain; scrollbar-color: var(--editor-line) transparent; }
  .mobile-panes { display: none; }
  .mobile-tools { display: none; margin-inline-start: auto; }
  @media (max-width: 540px) { .mobile-tools { display: block; } }
  @media (any-pointer: coarse) {
    .console-bar button, .editor-tools button, .editor-tools .icon-button, .draft-conflict button { min-height: 44px; min-width: 44px; }
  }
  @container workspace (max-width: 740px) {
    .workbench:not(.expanded) .editor-tools .expand { display: none; }
    .workbench { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
    .mobile-panes { min-width: 0; display: flex; align-items: center; padding-inline: .2rem; border-bottom: 1px solid var(--editor-line); background: var(--editor-toolbar); }
    .mobile-panes button { min-height: 44px; min-width: 44px; display: flex; align-items: center; gap: .32rem; font-weight: 650; font-size: .82rem; }
    .surface { border: 0; border-radius: 0; }
    .problem .pane-bar, .workbench[data-pane=problem] .editor, .workbench:not([data-pane=problem]) .problem { display: none; }
    .editor { display: flex; flex-direction: column; }
    .code-pane, .console { flex: 1; }
    .workbench[data-pane=code] .console, .workbench[data-pane=results] .code-pane { display: none; }
    .editor .pane-bar .section-name { display: none; }
    .editor .pane-bar { justify-content: flex-end; }
  }
  @container workspace (max-width: 355px) {
    .mobile-panes button { padding-inline: .42rem; }
    .mobile-panes button :global(svg) { display: none; }
  }
</style>
