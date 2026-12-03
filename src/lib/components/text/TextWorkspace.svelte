<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Check from '@lucide/svelte/icons/check';
  import CodeXml from '@lucide/svelte/icons/code-xml';
  import PenLine from '@lucide/svelte/icons/pen-line';
  import { getAsk } from '#lib/tutor/context.svelte.ts';
  import { noteAnswerEdit } from '#lib/activity/events.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import type { PageData } from '../../../routes/text/[id]/$types';
  import TextPrompt from './TextPrompt.svelte';
  import PythonScratchpad from './PythonScratchpad.svelte';

  let { data, storageKey }: { data: PageData; storageKey: string } = $props();
  const ask = getAsk();
  const lock = getPaperLock();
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
  let checked = $state(false);
  let answer = $state<HTMLTextAreaElement>();
  let marking = $state<HTMLElement>();
  const subject = $derived(data.writtenSubject);
  const keys = $derived({ answer:storageKey, code:storageKey + ':scratch', input:storageKey + ':stdin' });

  onMount(() => {
    try {
      for (const field of ['answer','code','input'] as const) values[field] = localStorage.getItem(keys[field]) ?? '';
    } catch { canSave = false; }
    ready = true;
    const sync = (event: StorageEvent) => {
      for (const field of ['answer','code','input'] as const) {
        if (event.key === keys[field]) values[field] = event.newValue ?? '';
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  });
  $effect(() => ask.attachWritten(() => ({ writtenId:subject.id, answer:values.answer })));

  function update(field: Field, value: string) {
    if (!ready) return;
    if (field === 'answer') noteAnswerEdit(values.answer, value);
    values[field] = value;
    try {
      if (value) localStorage.setItem(keys[field], value);
      else localStorage.removeItem(keys[field]);
      canSave = true;
    } catch { canSave = false; }
  }
  function select(id: Pane) {
    pane = id;
    if (id === 'python') scratchOpened = true;
  }
  async function writeAnswer() { select('answer'); await tick(); answer?.focus(); }
  async function check() { checked = !checked; if (checked) { await tick(); marking?.focus(); } }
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
          <textarea id="text-answer" data-answer-editor bind:this={answer} readonly={!ready} aria-describedby="text-prompt" value={values.answer} oninput={(event) => update('answer',event.currentTarget.value)}></textarea>
          <div class="answer-actions">
            <button class="check" type="button" disabled={!checked && !values.answer.trim()} aria-expanded={checked} aria-controls={checked ? 'text-check' : undefined} onclick={check}><Check size={16} aria-hidden="true" />{checked ? 'Hide marking notes' : 'Check answer'}</button>
            {#if values.answer}<span class="save">{canSave ? 'Saved on this device' : 'Couldn’t save on this device'}</span>{/if}
          </div>
          {#if checked}
            <section class="marking" id="text-check" bind:this={marking} tabindex="-1" aria-label="Marking notes">
              <h2>Marking notes</h2><p>{subject.answer}</p>
              {#if subject.markScheme}<a target="_blank" rel="noreferrer" href={subject.markScheme}>Official mark scheme <ArrowUpRight size={14} aria-hidden="true" /></a>{/if}
            </section>
          {/if}
          {#if data.textPrevious || data.textNext}
            <nav class="siblings" aria-label="More text problems">
              {#if data.textPrevious}<a href={data.textPrevious.href} aria-label={'Previous problem · ' + data.textPrevious.label}><ArrowLeft size={15} aria-hidden="true" />Previous</a>{/if}
              {#if data.textNext}<a class="next" href={data.textNext.href}>Next · {data.textNext.label}<ArrowRight size={15} aria-hidden="true" /></a>{/if}
            </nav>
          {/if}
        </div>
        {#if scratchOpened}
          <div class="scratch" hidden={pane !== 'python'}>
            <PythonScratchpad code={values.code} input={values.input} onchange={(value) => update('code',value)} oninput={(value) => update('input',value)}
              onask={lock.active ? undefined : (snapshot) => ask.aboutRun(snapshot)} />
            {#if !canSave}<p class="save">Couldn’t save on this device</p>{/if}
          </div>
        {/if}
      </div>
    </section>
  </div>
</div>

<style>
  .text-frame { container:text-workspace / inline-size; display:flex; flex-direction:column; height:calc(100dvh - var(--app-header-height,48px)); min-width:0;
    color:var(--editor-ink); background:var(--workspace); }
  .panes { flex:1; min-height:0; display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr); gap:.4rem; padding:.38rem; padding-bottom:max(.38rem,env(safe-area-inset-bottom)); }
  .panel { min-width:0; min-height:0; display:flex; flex-direction:column; overflow:hidden; background:var(--editor-panel); border:1px solid var(--editor-line); border-radius:.46rem; }
  .pane-head,.desktop-tabs,.mobile-tabs { flex:none; display:flex; align-items:center; min-height:39px; padding:0 .6rem; background:var(--editor-toolbar); border-bottom:1px solid var(--editor-line); }
  .pane-head { gap:.44rem; font-size:.92rem; font-weight:650; }
  .mobile-tabs { display:none; }
  .scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
  nav button { display:inline-flex; align-items:center; gap:.35rem; align-self:stretch; min-height:38px; border:0; border-bottom:2px solid transparent; padding:0 .65rem; background:none; color:var(--editor-muted); font:inherit; font-size:.88rem; font-weight:610; }
  nav button[aria-pressed="true"] { color:var(--editor-ink); border-bottom-color:var(--editor-pass); }
  nav button:hover { background:var(--editor-active); }
  .answer-pane:not([hidden]) { display:flex; flex-direction:column; align-items:stretch; padding:clamp(1rem,2.5vw,2.1rem); }
  label { font-size:1rem; font-weight:650; }
  textarea { margin-top:.55rem; width:100%; min-height:clamp(11rem,32dvh,23rem); resize:vertical; border:1px solid var(--editor-line); border-radius:.35rem;
    padding:.75rem; color:var(--editor-ink); background:var(--editor-bg); font:inherit; font-size:1rem; line-height:1.55; }
  textarea:focus-visible { outline:2px solid var(--editor-focus); outline-offset:1px; }
  .answer-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.45rem .8rem; margin-top:.65rem; }
  .check { display:inline-flex; align-items:center; gap:.35rem; border:1px solid var(--editor-success); border-radius:.35rem; color:var(--editor-on-success); background:var(--editor-success);
    min-height:36px; padding:.35rem .65rem; font:inherit; font-weight:650; font-size:.87rem; }
  .check:disabled { opacity:.6; cursor:default; }
  .save { font-size:.79rem; color:var(--editor-muted); }
  .marking { margin-top:1rem; padding:.8rem .95rem; border-left:2px solid var(--editor-pass); background:var(--editor-student); }
  .marking h2 { font-family:inherit; font-size:1rem; font-weight:650; line-height:1.4; letter-spacing:normal; }
  .marking p { margin:.4rem 0; line-height:1.55; white-space:pre-wrap; overflow-wrap:anywhere; }
  .marking a,.siblings a { color:var(--editor-function); display:inline-flex; gap:.28rem; align-items:center; min-height:36px; font-size:.85rem; font-weight:610; text-decoration:none; }
  .marking a:hover,.siblings a:hover { text-decoration:underline; }
  .siblings { display:flex; flex-wrap:wrap; justify-content:space-between; gap:.35rem 1rem; border-top:1px solid var(--editor-line); margin-top:1.2rem; padding-top:.25rem; }
  .siblings .next { margin-inline-start:auto; }
  .scratch { padding:.65rem; }
  .scratch .save { margin-top:.55rem; }
  @container text-workspace (max-width:720px) {
    .mobile-tabs { display:flex; gap:.2rem; padding-inline:.35rem; }
    .panes { display:flex; padding:0; }
    .panel { flex:1; border:0; border-radius:0; }
    .desktop-tabs,.pane-head { display:none; }
    [data-pane='question'] .work, [data-pane='answer'] .question, [data-pane='python'] .question { display:none; }
    .scratch { padding:.38rem; }
  }
  @media (any-pointer:coarse) { .check,nav button,.siblings a,.marking a { min-height:44px; } }
</style>
