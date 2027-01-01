<script lang="ts">
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import MessageCircleQuestion from '@lucide/svelte/icons/message-circle-question';
  import type { PracticeAttempt } from '#lib/progress/model.ts';
  import type { PythonCaseResult, PythonProgress } from './python/runner';
  import type { PythonRunTiming } from './python/run-timing';
  import RunTiming from './RunTiming.svelte';
  import NextExercise from './NextExercise.svelte';
  interface Props {
    blind: boolean;
    results: PythonCaseResult[];
    index: number;
    unchecked: boolean;
    timing?: PythonRunTiming;
    progress: PythonProgress | null;
    action: 'run' | 'submit';
    error: string;
    stale: boolean;
    stopped: boolean;
    ranCustom: boolean;
    submittedAttempt: PracticeAttempt | null;
    receiptButton?: HTMLButtonElement;
    onReceipt?: () => void;
    onAsk: (label: string) => void;
  }
  let { blind, results, index = $bindable(), unchecked, timing, progress, action, error, stale, stopped, ranCustom, submittedAttempt, receiptButton = $bindable(), onReceipt, onAsk }: Props = $props();
  const paperLock = getPaperLock();
  const checkingPaper = $derived(paperLock.status === 'loading' && !paperLock.active);
  const showAsk = $derived(paperLock.allowsAssistance || checkingPaper);
  let passed = $derived(results.filter((result) => result.status === 'passed').length);
  const labels = { passed: 'Passed', 'wrong-answer': 'Wrong output', error: 'Runtime error', timeout: 'Time limit' } as const;
  const selected = $derived(results[index]);
  const noExpectation = $derived(ranCustom && !selected?.expected.trim());
  type ResultField = 'Input' | 'Expected' | 'Output';
  let expandedField = $state.raw<{ label: ResultField; result: PythonCaseResult }>();
  const previewLength = 1600;

  function select(next: number) {
    index = next;
    expandedField = undefined;
  }

  function preview(value: string) {
    const first = value.slice(0, 1100).split('\n').slice(0, 18).join('\n');
    const last = value.slice(-500).split('\n').slice(-6).join('\n');
    return first + '\n…\n' + last;
  }

  function showField(label: ResultField) {
    expandedField = selected && (expandedField?.label !== label || expandedField.result !== selected)
      ? { label, result: selected }
      : undefined;
  }

  function caseName(index: number) { return ranCustom ? 'Custom case' : `${action === 'run' ? 'Example' : 'Case'} ${index + 1}`; }
</script>

{#snippet resultField(label: ResultField, value: string)}
  {@const long = value.length > previewLength}
  {@const expanded = expandedField?.label === label && expandedField.result === selected}
  {@const fieldName = label === 'Expected' ? 'expected output' : label.toLowerCase()}
  <div>
    <dt>{label}</dt>
    <dd>
      <pre class:expanded>{long && !expanded ? preview(value) : value || '(empty)'}</pre>
      {#if long}
        <button class="expand-result" type="button" aria-expanded={expanded} onclick={() => showField(label)}>
          {expanded ? 'Show less' : 'Show full ' + fieldName}
        </button>
      {/if}
    </dd>
  </div>
{/snippet}

{#snippet askButton(label: string, text: string)}
  <button class="ask" type="button" disabled={!paperLock.allowsAssistance} title={checkingPaper ? 'Checking paper status' : undefined}
    onclick={() => onAsk(label)}><MessageCircleQuestion size={15} aria-hidden="true" />{text}</button>
{/snippet}

<div class="results" aria-busy={!!progress}>
  {#if progress}
    <p class="notice" role="status"><span class="activity" aria-hidden="true"></span>{progress.phase === 'loading' ? 'Starting Python…' : progress.phase === 'remote' ? 'Running in the cloud…' : `Running ${progress.done}/${progress.total} cases…`}</p>
  {:else if error}
    <div class="summary"><strong role="status" class:failure={!stopped}>{error}</strong>
      {#if !stopped && showAsk}{@render askButton('Error', 'Ask about this error')}{/if}
    </div>
  {:else if selected}
    <div class="summary">
      <div role="status">
        <strong class:unchecked class:failure={!unchecked && passed !== results.length}>
          {#if unchecked}Run complete
          {:else if passed === results.length}<CircleCheck size={18} aria-hidden="true" />{action === 'submit' ? 'Accepted' : 'Passed'}
          {:else}<CircleAlert size={18} aria-hidden="true" />{selected.status === 'passed' ? 'Tests failed' : labels[selected.status]}{/if}
        </strong>
        {#if !ranCustom}
          <p>{passed}/{results.length} {action === 'run' ? 'examples' : 'cases'} passed{stale ? ' · Code changed since this run' : ''}</p>
        {:else if stale}
          <p>Code changed since this run</p>
        {/if}
      </div>
      {#if !unchecked && selected.status !== 'passed'}
        {#if showAsk}{@render askButton(labels[selected.status], 'Ask about this result')}{/if}
      {:else if onReceipt || (checkingPaper && submittedAttempt?.passed)}
        <button class="submission-details" type="button" aria-haspopup="dialog" bind:this={receiptButton}
          disabled={!onReceipt} title={checkingPaper ? 'Checking paper status' : undefined} onclick={onReceipt}>Submission details</button>
      {/if}
    </div>
    {#if !blind && submittedAttempt && !submittedAttempt.passed && !stale && paperLock.allowsAssistance}
      <div class="continue"><NextExercise attempt={submittedAttempt} /></div>
    {/if}
    {#if results.length > 6}
      <select aria-label="Test result case" value={index} onchange={(event) => select(Number(event.currentTarget.value))}>
        {#each results as item, i (i)}<option value={i}>{caseName(i)} · {labels[item.status]}</option>{/each}
      </select>
    {:else if !ranCustom}
      <div class="case-picker" role="group" aria-label="Test result case">
        {#each results as item, i (i)}
          <button type="button" aria-pressed={index === i} aria-label={`${caseName(i)} · ${labels[item.status]}`} onclick={() => select(i)}>
            {#if item.status === 'passed'}<CircleCheck class="passed" size={13} aria-hidden="true" />{:else}<CircleAlert class="failure" size={13} aria-hidden="true" />{/if}
            {caseName(i)}
          </button>
        {/each}
      </div>
    {/if}
    {#if selected.stderr}<pre class="stderr">{selected.stderr}</pre>{/if}
    <dl class:noExpectation>
      {@render resultField('Input', selected.input)}
      {#if !noExpectation}{@render resultField('Expected', selected.expected)}{/if}
      {@render resultField('Output', selected.stdout)}
    </dl>
  {/if}
  {#if !progress}<RunTiming {timing} />{/if}
</div>

<style>
  .results { padding: .75rem .85rem 1rem; }
  .summary { display: flex; justify-content: space-between; align-items: flex-start; gap: .45rem .75rem; flex-wrap: wrap; }
  strong, .notice, button { display: inline-flex; align-items: center; gap: .38rem; }
  strong { color: var(--editor-pass); font-size: 1rem; font-weight: 660; }
  .unchecked { color: var(--editor-ink); }
  .summary p, .notice { margin: .2rem 0 0; color: var(--editor-muted); font-size: .8rem; }
  .failure, :global(.case-picker svg.failure) { color: var(--editor-error); }
  :global(.case-picker svg.passed) { color: var(--editor-pass); }
  .ask { border: 1px solid var(--editor-line); border-radius: .34rem; color: var(--editor-function); background: var(--editor-toolbar); padding: .35rem .5rem; font-size: .8rem; font-weight: 600; }
  .submission-details { min-height: 32px; padding: .15rem .4rem; border: 0; border-radius: .3rem; color: var(--editor-function); background: transparent; font-size: .82rem; text-decoration: underline; text-underline-offset: .2em; }
  .ask:disabled, .submission-details:disabled { opacity: .55; cursor: wait; }
  .continue { margin-top: .5rem; }
  .continue :global(.next-exercise) { padding-inline: 0; }
  .activity { width: .7rem; aspect-ratio: 1; border: 1px solid var(--editor-line); border-block-start-color: var(--editor-focus); border-radius: 100%; animation: rotate .8s linear infinite; }
  @keyframes rotate { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .activity { animation: none; } }
  .case-picker { display: flex; flex-wrap: wrap; gap: .25rem; margin: .65rem 0; }
  .case-picker button, select { min-height: 29px; border: 1px solid transparent; border-radius: .3rem; color: var(--editor-muted); background: transparent; padding: .25rem .45rem; font-size: .84rem; }
  button:hover:not(:disabled), .case-picker button[aria-pressed=true], select { color: var(--editor-ink); background: var(--editor-active); }
  .case-picker button[aria-pressed=true], select { border-color: var(--editor-line); }
  select { margin: .65rem 0; max-width: 100%; }
  dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; margin: 0; }
  .summary + dl { margin-top: .65rem; }
  @container workspace (width > 470px) { dl.noExpectation { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  dt { color: var(--editor-muted); font-size: .81rem; }
  dd { margin: .23rem 0 0; }
  pre { font: .82rem/1.5 var(--mono); margin: 0; padding: .45rem .55rem; border-radius: .3rem; background: var(--editor-toolbar); overflow: auto; }
  pre.expanded { max-height: 24rem; }
  .expand-result { min-height: 36px; margin-top: .25rem; padding: .25rem .4rem; border: 1px solid var(--editor-line); border-radius: .3rem; color: var(--editor-function); font-size: .81rem; }
  .stderr { color: var(--editor-error); background: var(--editor-error-bg); margin-bottom: .6rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  @media (any-pointer: coarse) { button, select, .case-picker button, .expand-result { min-height: 44px; } }
  @container workspace (max-width: 470px) { dl { grid-template-columns: minmax(0, 1fr); } }
</style>
