<script lang="ts">
  import { onMount } from 'svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import { resolve } from '$app/paths';
  import { guardReload, noteSavedWork } from '#lib/release.js';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import { progressAccountHeader } from '#lib/progress/model.js';
  import type { TextCompletion } from '#lib/progress/text-completion.js';

  let { account, questionId, answer, storageKey, draftStatus, problemSnapshot, onrestore, onrevise }: {
    account: string; questionId: string; answer: string; storageKey: string; draftStatus: string;
    problemSnapshot?: string;
    onrestore: (answer: string) => void; onrevise: () => void;
  } = $props();

  type Submission = Pick<TextCompletion, 'questionId' | 'answer' | 'attemptId' | 'utcOffsetMinutes' | 'problemSnapshot'> & { recordedAt?: string };
  const verdictLabels = { correct: 'Correct', partial: 'Partly correct', incorrect: 'Try again' } as const;
  const practice = getProgress();
  const studyScreen = getStudyScreen();
  const controller = new AbortController();
  let completion = $state.raw<TextCompletion | null>(null);
  let pending = $state.raw<Submission | null>(null);
  let loading = $state(true);
  let checking = $state(false);
  type WaitState = 'grading' | 'rate' | 'service';
  let wait = $state<WaitState | null>(null);
  let timer: ReturnType<typeof setTimeout>;
  let message = $state('');
  const isCurrent = $derived(completion !== null && completion.answer === answer.trim());
  const grade = $derived(completion?.grade);
  const next = $derived(completion && practice.recommendation?.basedOnAttemptId === completion.attemptId
    ? chooseNextExercise(practice.progress, practice.recommendation, undefined, practice.now) : undefined);
  const endpoint = '/api/text-completions';
  const pendingKey = $derived(storageKey + ':pending-completion');
  onMount(() => guardReload({
    blocked: () => checking || wait === 'grading' ? 'Waiting for your answer to be checked.' : undefined,
    save: () => !pending || localStorage.getItem(pendingKey) === JSON.stringify(pending)
  }));

  function retain(request: Submission | null) {
    const previousId = pending?.attemptId;
    pending = request;
    try {
      if (request) localStorage.setItem(pendingKey, JSON.stringify(request));
      else if (JSON.parse(localStorage.getItem(pendingKey) ?? 'null')?.attemptId === previousId) localStorage.removeItem(pendingKey);
    } catch { /* A retry in this tab still uses the original submission. */ }
  }

  async function load() {
    try {
      const response = await fetch(endpoint + '?' + new URLSearchParams({ questionId }), {
        headers: { [progressAccountHeader]: account }, cache: 'no-store', signal: controller.signal
      });
      if (response.ok) {
        const data = await response.json();
        if (data.completion && !controller.signal.aborted) {
          completion = data.completion;
          onrestore(data.completion.answer);
        }
      }
    } catch { /* The draft stays available while offline. */ }
    finally {
      loading = false;
      if (pending && !controller.signal.aborted) void send(pending);
    }
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(pendingKey) ?? 'null') as Submission | null;
      if (saved?.questionId === questionId && typeof saved.answer === 'string' && typeof saved.attemptId === 'string') pending = saved;
    } catch { /* No recoverable submission. */ }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  });

  function check() {
    const text = answer.trim();
    if (!studyScreen.allowed || !text || loading || checking || wait || (isCurrent && grade)) return;
    const request = pending?.answer === text ? pending : {
      questionId, answer: text, attemptId: crypto.randomUUID(), recordedAt: new Date().toISOString(),
      utcOffsetMinutes: -new Date().getTimezoneOffset(), ...(problemSnapshot && { problemSnapshot })
    };
    retain(request);
    void send(request);
  }

  function waitToRetry(response: Response, request: Submission, state: WaitState) {
    const seconds = Number(response.headers.get('retry-after')) || (state === 'grading' ? 3 : 60);
    wait = state;
    if (state === 'rate') message = 'Too many checks. Try again shortly.';
    if (state === 'service') message = 'Couldn’t check this answer. Try again.';
    timer = setTimeout(() => {
      wait = null;
      message = '';
      if (state === 'grading') void send(request);
    }, Math.max(1, seconds) * 1000);
  }

  async function send(request: Submission) {
    if (checking || controller.signal.aborted) return;
    checking = true;
    message = '';
    try {
      const response = await fetch(endpoint, { method: 'POST', signal: controller.signal,
        headers: { 'content-type': 'application/json', [progressAccountHeader]: account }, body: JSON.stringify(request) });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (response.status === 409 && data.error === 'grading_pending') return waitToRetry(response, request, 'grading');
      if (response.status === 429) return waitToRetry(response, request, 'rate');
      if (response.status === 503 && !data.completion && response.headers.has('retry-after')) return waitToRetry(response, request, 'service');
      const saved: TextCompletion | undefined = data.completion;
      if (!saved?.grade || !(response.ok || data.error === 'analysis_pending') || saved.questionId !== questionId ||
          saved.answer !== request.answer || !saved.attemptId) {
        if (response.status >= 400 && response.status < 500) {
          retain(null);
          message = response.status === 423 ? 'Finish your timed paper first.'
            : response.status === 401 || response.status === 409 ? 'Refresh to check your account.' : 'Check your answer and try again.';
          return;
        }
        throw new Error();
      }
      const newest = !completion || saved.recordedAt > completion.recordedAt ||
        (saved.recordedAt === completion.recordedAt && saved.attemptId >= completion.attemptId);
      if (newest) {
        completion = saved;
        onrestore(saved.answer);
        practice.refreshRecommendation(saved.attemptId);
      }
      retain(null);
      noteSavedWork('submission');
    } catch {
      if (!controller.signal.aborted) message = 'Couldn’t check this answer. Try again.';
    } finally { checking = false; }
  }
</script>

{#if !(isCurrent && grade)}
  <div class="actions">
    <button type="button" disabled={checking || loading || !!wait || !answer.trim()} onclick={check}>
      {checking || wait === 'grading' ? 'Checking…' : pending?.answer === answer.trim() ? 'Retry check' : 'Check answer'}
    </button>
    {#if loading}<LoadingStatus label="Loading saved answer…" compact />
    {:else if draftStatus || (isCurrent && !grade)}<small>{draftStatus || 'Saved answer'}</small>{/if}
  </div>
{/if}
{#if message}<p role="alert" class="error">{message}</p>{/if}
<div class="result" role="status">
  {#if grade && (isCurrent || grade.verdict !== 'correct')}
    <div class="feedback" class:success={grade.verdict === 'correct'}>
      {#if grade.verdict === 'correct'}<Check size={17} aria-hidden="true" />{:else}<Lightbulb size={17} aria-hidden="true" />{/if}
      <div>
        <strong>{isCurrent ? verdictLabels[grade.verdict] : 'Previous check'}</strong>
        {#if grade.verdict !== 'correct' && grade.feedback}<p>{grade.feedback}</p>{/if}
      </div>
    </div>
    {#if isCurrent && grade.verdict === 'correct'}
      <a href={next?.href ?? resolve('/')}>{next ? 'Next problem' : 'Continue practice'} <ArrowRight size={15} aria-hidden="true" /></a>
    {:else if isCurrent}
      <button class="revise" type="button" onclick={onrevise}>Revise answer</button>
    {/if}
  {/if}
</div>

<style>
  .actions { display:flex; flex-wrap:wrap; align-items:center; gap:.45rem .75rem; }
  button { min-height:36px; font:inherit; font-size:.88rem; font-weight:650; padding:.32rem .7rem; border:1px solid var(--editor-success); border-radius:.35rem; color:var(--editor-on-success); background:var(--editor-success); }
  .actions button { min-inline-size:7rem; }
  button:disabled { opacity:.55; }
  small,.error { font-size:.81rem; color:var(--editor-muted); }
  .error { margin-top:.5rem; }
  .feedback { display:flex; align-items:flex-start; gap:.5rem; margin-top:.7rem; padding:.72rem .85rem; border-left:2px solid var(--editor-function); background:var(--editor-student); }
  .feedback :global(svg) { flex:none; margin-top:.15rem; color:var(--editor-function); }
  .feedback.success { border-color:var(--editor-pass); }
  .success :global(svg),.success strong { color:var(--editor-pass); }
  strong { font-size:.94rem; }
  .feedback p { margin:.25rem 0 0; font-size:.94rem; line-height:1.5; }
  a { display:inline-flex; align-items:center; gap:.35rem; min-height:36px; font-size:.9rem; color:var(--editor-function); text-underline-offset:.2em; }
  .revise { color:var(--editor-function); border:0; background:transparent; padding-inline:0; }
  @media (any-pointer:coarse) { button,a { min-height:44px; } }
</style>
