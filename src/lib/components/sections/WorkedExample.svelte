<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import type { Walkthrough } from '#lib/curriculum/walkthroughs.js';
  let { example, ready = false, previewHref }: { example: Walkthrough; ready?: boolean; previewHref?: string } = $props();
  let step = $state(0);
</script>

<figure id="worked-example" class:preview={!!previewHref}>
  <figcaption>
    <span>Worked example</span>
    <strong>{#if previewHref}<a href={previewHref}>{example.title} <ChevronRight size={16} aria-hidden="true" /></a>{:else}{example.title}{/if}</strong>
    <p>{example.rule}</p>
  </figcaption>
  <ol aria-label="Worked steps">
    {#each example.frames as [label, state, explanation], index (label)}
      <li class:current={index === step}>
        <span class="label">{label}</span>
        <code>{state}</code>
        {#if !previewHref}<p>{explanation}</p>{/if}
      </li>
    {/each}
  </ol>
  {#if !previewHref}<div class="step-controls">
    <button type="button" aria-label="Previous step" disabled={!ready || step === 0} onclick={() => step--}><ChevronLeft size={17} aria-hidden="true" /></button>
    <span aria-live="polite">Step {step + 1} of {example.frames.length}<span class="sr-only"> · {example.frames[step][0]}</span></span>
    <button type="button" disabled={!ready || step === example.frames.length - 1} onclick={() => step++}>Next step <ChevronRight size={16} aria-hidden="true" /></button>
  </div>{/if}
</figure>

<style>
  figure { min-width: 0; padding: .85rem 1rem 1rem; margin: .52rem 0 0; background: var(--panel); border: 1px solid var(--line); border-radius: .48rem; }
  figure { scroll-margin-top: 5rem; }
  figure.preview { margin-top: 1.75rem; padding: 1.1rem 1.25rem; }
  figcaption a { color: inherit; text-decoration: none; }
  figcaption a:hover { text-decoration: underline; text-underline-offset: .18em; }
  figcaption a :global(svg) { vertical-align: middle; color: var(--muted); }
  figcaption > span { display: block; color: var(--link); font-size: .76rem; font-weight: 650; }
  figcaption strong { display: block; font-size: 1.12rem; margin-top: .22rem; letter-spacing: -.016em; }
  figcaption p { margin-top: .32rem; font-size: .91rem; line-height: 1.45; }
  ol { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: .75rem 1.2rem; list-style: none; padding: 0; margin: .85rem 0 0; }
  li { min-width: 0; border-inline-start: 2px solid var(--hero-line); padding-inline-start: .65rem; }
  .label { color: var(--muted); font-size: .76rem; font-weight: 600; }
  code { display: block; color: var(--blue); font: 500 .88rem/1.5 var(--mono); margin: .18rem 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  li p { font-size: .84rem; line-height: 1.45; color: var(--muted); }
  .step-controls { display: none; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (max-width: 690px) {
    li:not(.current) { display: none; }
    .step-controls { display: flex; align-items: center; gap: .45rem; color: var(--muted); margin-top: .25rem; font-size: .78rem; }
    .step-controls button { min-width: 44px; min-height: 44px; border: 0; border-radius: .3rem; background: transparent; color: var(--link); display: inline-flex; align-items: center; justify-content: center; gap: .18rem; font-size: .83rem; }
    .step-controls button:last-child { margin-left: auto; }
    .step-controls button:disabled { opacity: .4; }
    .step-controls button:hover:not(:disabled) { background: var(--hover); }
    ol { grid-template-columns: 1fr; gap: .65rem; }
    figure { padding: .75rem .8rem; }
  }
</style>
