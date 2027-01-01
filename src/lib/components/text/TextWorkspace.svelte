<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { guardReload } from '#lib/release.js';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import CodeXml from '@lucide/svelte/icons/code-xml';
  import PenLine from '@lucide/svelte/icons/pen-line';
  import { getAsk } from '#lib/tutor/context.svelte.ts';
  import { noteAnswerEdit } from '#lib/activity/events.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import ProblemTime from '#lib/components/ProblemTime.svelte';
  import type { PageData } from '../../../routes/text/[id]/$types';
  import TextPrompt from './TextPrompt.svelte';
  import TextCompletionControls from './TextCompletionControls.svelte';
  import PythonScratchpad from './PythonScratchpad.svelte';

  let { data, storageKey }: { data: PageData; storageKey: string } = $props();
  const ask = getAsk();
  const lock = getPaperLock();
  const studyScreen = getStudyScreen();
  const tabs = [
    { id:'question', label:'Question', Icon:BookOpen },
    { id:'answer', label:'Answer', Icon:PenLine },
    { id:'python', label:'Python', Icon:CodeXml }
  ] as const;
  type Pane = (typeof tabs)[number]['id'];
  type Field = 'answer' | 'code' | 'input';
  let pane = $state<Pane>('question');
  let scratchOpened = $state(false);
  let values = $state({ answer:'', code:'', input:'' });
  let ready = $state(false);
  let canSave = $state(true);
  let hasAnswerDraft = false;
  let completedAnswer = $state('');
  let answer = $state<HTMLTextAreaElement>();
  const subject = $derived(data.writtenSubject);
  const keys = $derived({ answer:storageKey, code:storageKey + ':scratch', input:storageKey + ':stdin' });

  onMount(() => guardReload({
    save: () => (!hasAnswerDraft || localStorage.getItem(keys.answer) === values.answer)
      && (localStorage.getItem(keys.code) ?? '') === values.code
      && (localStorage.getItem(keys.input) ?? '') === values.input
  }));

  onMount(() => {
    try {
      for (const field of ['answer','code','input'] as const) values[field] = localStorage.getItem(keys[field]) ?? '';
      hasAnswerDraft = localStorage.getItem(keys.answer) !== null;
    } catch { canSave = false; }
    ready = true;
    const sync = (event: StorageEvent) => {
      for (const field of ['answer','code','input'] as const) {
        if (event.key !== keys[field]) continue;
        if (field === 'answer') {
          hasAnswerDraft = event.newValue !== null;
          if (!hasAnswerDraft) continue;
        }
        values[field] = event.newValue ?? '';
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  });
  $effect(() => {
    if (studyScreen.allowed && lock.allowsAssistance) return ask.attachWritten(() => ({ writtenId:subject.id, answer:values.answer }));
  });

  function update(field: Field, value: string) {
    if (!ready) return;
    if (field === 'answer') {
      noteAnswerEdit(values.answer, value);
      hasAnswerDraft = true;
    }
    values[field] = value;
    try {
      if (value || field === 'answer') localStorage.setItem(keys[field], value);
      else localStorage.removeItem(keys[field]);
      canSave = true;
    } catch { canSave = false; }
  }
  function restoreCompleted(text: string) {
    completedAnswer = text;
    if (hasAnswerDraft && values.answer.trim() !== text) return;
    values.answer = text;
    hasAnswerDraft = false;
    try {
      const draft = localStorage.getItem(keys.answer);
      if (draft?.trim() === text) localStorage.removeItem(keys.answer);
    } catch { /* The remote answer remains available. */ }
  }
  function select(id: Pane) {
    pane = id;
    if (id === 'python') scratchOpened = true;
  }
  async function writeAnswer() { select('answer'); await tick(); answer?.focus(); }
</script>

<div class="text-frame" data-pane={pane}>
  <nav class="mobile-tabs" aria-label="Question workspace">
    {#each tabs as tab}<button type="button" aria-pressed={pane === tab.id} onclick={() => select(tab.id)}><tab.Icon size={15} aria-hidden="true" />{tab.label}</button>{/each}
  </nav>
  <div class="panes">
    <section class="question panel" aria-label="Question">
      <div class="pane-head"><BookOpen size={16} aria-hidden="true" />Question</div>
      <div class="scroll"><TextPrompt {data} onAnswer={writeAnswer} /></div>
    </section>
    <section class="work panel" aria-label="Response">
      <nav class="desktop-tabs" aria-label="Answer workspace">
        <button type="button" aria-pressed={pane !== 'python'} onclick={() => select('answer')}><PenLine size={15} aria-hidden="true" />Answer</button>
        <button type="button" aria-pressed={pane === 'python'} onclick={() => select('python')}><CodeXml size={15} aria-hidden="true" />Python scratchpad</button>
      </nav>
      <div class="scroll">
        <div class="answer-pane" hidden={pane === 'python'}>
          <label for="text-answer">Your answer</label>
          <textarea id="text-answer" data-answer-editor bind:this={answer} readonly={!ready} maxlength="32000" aria-describedby="text-prompt" value={values.answer} oninput={(event) => update('answer',event.currentTarget.value)}></textarea>
          <div class="answer-actions">
            {#if ready && data.user && lock.allowsAssistance}
              <TextCompletionControls account={data.user.id} questionId={subject.id} answer={values.answer} {storageKey} problemSnapshot={data.problemSnapshot} onrestore={restoreCompleted} onrevise={writeAnswer}
                draftStatus={values.answer && values.answer.trim() !== completedAnswer ? (canSave ? 'Draft saved on this device' : 'Couldn’t save on this device') : ''} />
            {:else if !lock.active && (!ready || lock.status === 'loading')}
              <LoadingStatus label={!ready ? 'Loading your draft…' : 'Checking paper status…'} compact />
            {:else if !lock.active && lock.status === 'unavailable'}
              <p class="save">Could not check paper status. Refresh to check your answer.</p>
            {/if}
          </div>
          {#await data.textNavigation}
            <div class="siblings"><LoadingStatus label="Loading related problems…" compact /></div>
          {:then siblings}
            {#if siblings.previous || siblings.next}
              <nav class="siblings" aria-label="More text problems">
                {#if siblings.previous}<a href={siblings.previous.href} aria-label={'Previous problem · ' + siblings.previous.label}><ArrowLeft size={15} aria-hidden="true" />Previous</a>{/if}
                {#if siblings.next}<a class="next" href={siblings.next.href}>Next · {siblings.next.label}<ArrowRight size={15} aria-hidden="true" /></a>{/if}
              </nav>
            {/if}
          {/await}
        </div>
        {#if scratchOpened}
          <div class="scratch" hidden={pane !== 'python'}>
            <PythonScratchpad code={values.code} input={values.input} captureWork onchange={(value) => update('code',value)} oninput={(value) => update('input',value)}
              onask={lock.allowsAssistance ? (snapshot) => ask.aboutRun(snapshot) : undefined} />
            {#if !canSave}<p class="save">Couldn’t save on this device</p>{/if}
          </div>
        {/if}
      </div>
    </section>
  </div>
  {#if data.user && !lock.active}
    <div class="written-clock"><ProblemTime account={data.user.id} resource={'written:' + subject.id} /></div>
  {/if}
</div>

<style>
  .text-frame { position:relative; container:text-workspace / inline-size; display:flex; flex-direction:column; height:calc(100dvh - var(--app-header-height,48px)); min-width:0;
    color:var(--editor-ink); background:var(--workspace); }
  .panes { flex:1; min-height:0; display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr); gap:var(--workspace-gap, .45rem);
    padding:var(--workspace-inset, .38rem); padding-inline-end:var(--workspace-end-inset, var(--workspace-inset, .38rem));
    padding-bottom:max(var(--workspace-inset, .38rem), env(safe-area-inset-bottom)); }
  .panel { min-width:0; min-height:0; display:flex; flex-direction:column; overflow:hidden; background:var(--editor-panel); border:1px solid var(--editor-line); border-radius:.46rem; }
  .pane-head,.desktop-tabs,.mobile-tabs { flex:none; display:flex; align-items:center; min-height:39px; padding:0 .6rem; background:var(--editor-toolbar); border-bottom:1px solid var(--editor-line); }
  .pane-head { gap:.44rem; font-size:.92rem; font-weight:650; }
  .mobile-tabs { display:none; }
  .written-clock { position:absolute; z-index:3; inset-block-start:var(--workspace-inset, .38rem); inset-inline-end:var(--workspace-inset, .38rem); }
  .desktop-tabs { padding-inline-end:5rem; }
  .scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
  nav button { display:inline-flex; align-items:center; gap:.35rem; align-self:stretch; min-height:38px; border:0; border-bottom:2px solid transparent; padding:0 .65rem; background:none; color:var(--editor-muted); font:inherit; font-size:.88rem; font-weight:610; }
  nav button[aria-pressed="true"] { color:var(--editor-ink); border-bottom-color:var(--editor-pass); }
  nav button:hover { background:var(--editor-active); }
  .answer-pane:not([hidden]) { --action-height:36px; display:flex; flex-direction:column; align-items:stretch; padding:clamp(1rem,2.5vw,2.1rem); }
  label { font-size:1rem; font-weight:650; }
  textarea { margin-top:.55rem; width:100%; min-height:clamp(11rem,32dvh,23rem); resize:vertical; border:1px solid var(--editor-line); border-radius:.35rem;
    padding:.75rem; color:var(--editor-ink); background:var(--editor-bg); font:inherit; font-size:1rem; line-height:1.55; }
  textarea:focus-visible { outline:2px solid var(--editor-focus); outline-offset:1px; }
  .save { font-size:.79rem; color:var(--editor-muted); }
  .answer-actions { display:grid; align-items:center; min-block-size:var(--action-height); margin-block-start:.65rem; }
  .siblings a { color:var(--editor-function); display:inline-flex; gap:.28rem; align-items:center; min-height:36px; font-size:.85rem; font-weight:610; text-decoration:none; }
  .siblings a:hover { text-decoration:underline; }
  .siblings { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.35rem 1rem; border-top:1px solid var(--editor-line); margin-top:1.2rem; padding-top:.25rem; min-block-size:calc(var(--action-height) + .25rem + 1px); }
  .siblings .next { margin-inline-start:auto; }
  .scratch { padding:.65rem; }
  .scratch .save { margin-top:.55rem; }
  @container text-workspace (max-width:720px) {
    .mobile-tabs { display:flex; gap:.2rem; padding-inline:.25rem 3.15rem; }
    .mobile-tabs button { padding-inline:.43rem; }
    .written-clock { inset-block-start:0; inset-inline-end:.2rem; }
    .panes { display:flex; padding:0; }
    .panel { flex:1; border:0; border-radius:0; }
    .desktop-tabs,.pane-head { display:none; }
    [data-pane='question'] .work, [data-pane='answer'] .question, [data-pane='python'] .question { display:none; }
    .scratch { padding:.38rem; }
    textarea { min-height:clamp(9rem,22dvh,12rem); }
  }
  @media (any-pointer:coarse) { .answer-pane:not([hidden]) { --action-height:44px; } nav button,.siblings a { min-height:44px; } }
</style>
