<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import type { PracticeExample } from '#lib/curriculum/types.ts';

  let { examples, custom = $bindable(false), input = $bindable(''), expected = $bindable('') }: {
    examples: PracticeExample[]; custom: boolean; input: string; expected: string;
  } = $props();
  let selected = $state(0);
  const example = $derived(examples[selected]);
</script>

<div class="cases">
  <div class="case-picker" role="group" aria-label="Select input">
    {#each examples as _, index (index)}
      <button type="button" aria-pressed={!custom && selected === index} onclick={() => { selected = index; custom = false; }}>Case {index + 1}</button>
    {/each}
    <button type="button" aria-pressed={custom} onclick={() => custom = true}><Plus size={14} aria-hidden="true" />Custom</button>
  </div>
  {#if custom}
    <div class="case-fields">
      <label>Input<textarea rows="2" spellcheck="false" bind:value={input}></textarea></label>
      <label>Expected output<textarea rows="2" spellcheck="false" bind:value={expected}></textarea></label>
    </div>
  {:else if example}
    <dl class="case-fields">
      <div><dt>Input</dt><dd><pre>{example.input || '(empty)'}</pre></dd></div>
      <div><dt>Expected output</dt><dd><pre>{example.output || '(empty)'}</pre></dd></div>
    </dl>
  {/if}
</div>

<style>
  .cases { padding: .65rem .85rem .9rem; }
  .case-picker { display: flex; flex-wrap: wrap; gap: .25rem; margin-bottom: .7rem; }
  button { display: inline-flex; align-items: center; gap: .22rem; min-height: 30px; padding: .28rem .6rem; border: 1px solid transparent; border-radius: .32rem; color: var(--editor-muted); background: transparent; font-size: .84rem; font-weight: 620; }
  button:hover, button[aria-pressed=true] { background: var(--editor-active); color: var(--editor-ink); }
  button[aria-pressed=true] { border-color: var(--editor-line); }
  .case-fields { display: grid; gap: .7rem; margin: 0; }
  dt, label { color: var(--editor-muted); font-size: .84rem; }
  dd { margin: .25rem 0 0; }
  pre, textarea { padding: .45rem .65rem; margin: 0; font: .84rem/1.45 var(--mono); color: var(--editor-ink); background: var(--editor-toolbar); border-radius: .33rem; }
  pre { overflow-x: auto; }
  textarea { display: block; width: 100%; margin-top: .25rem; resize: vertical; border: 1px solid var(--editor-line); }
  @media (any-pointer: coarse) { button { min-height: 44px; } textarea { font-size: 1rem; } }
</style>
