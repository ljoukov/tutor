<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import type { Walkthrough } from '#lib/curriculum/walkthroughs.js';

  let { example, previewHref }: { example: Walkthrough; previewHref?: string } = $props();
  const code = $derived(example.code ? ['```python', example.code, '```'].join('\n') : undefined);
</script>

{#if previewHref}
  <a class="guide-preview" href={previewHref}>
    <span class="guide-summary">
      <span class="label">Topic guide</span>
      <strong>{example.title}</strong>
    </span>
    <ArrowRight size={17} aria-hidden="true" />
  </a>
{:else}
  <article id="worked-example" aria-labelledby="guide-title">
    <header>
      <h3 id="guide-title">{example.title}</h3>
      <ProblemProse text={example.idea} />
    </header>
    <figure>
      <figcaption>
        <h4>Worked example</h4>
        <ProblemProse text={example.rule} />
      </figcaption>
      <ol>
        {#each example.frames as [label, state, explanation] (label)}
          <li>
            <strong>{label}</strong>
            <code>{state}</code>
            <ProblemProse text={explanation} />
          </li>
        {/each}
      </ol>
      {#if code}<ProblemProse text={code} mode="reply" />{/if}
    </figure>
    <section class="try" aria-labelledby="guide-check">
      <h4 id="guide-check">Try it</h4>
      <ProblemProse text={example.check[0]} />
      <details>
        <summary>See the answer</summary>
        <ProblemProse text={example.check[1]} />
      </details>
    </section>
  </article>
{/if}

<style>
  article, .guide-preview {
    min-inline-size: 0;
    border: 1px solid var(--line);
    border-radius: .55rem;
    background: var(--panel);
    padding: clamp(.85rem, 2.4vw, 1.3rem);
  }

  article {
    --problem-prose-size: .95rem;
    --guide-gap: 1rem;
    max-inline-size: 47rem;
    scroll-margin-top: 5rem;
    display: grid;
    gap: var(--guide-gap);
  }
  h3, h4 { margin-block: 0 .45rem; }
  h3 { font: 520 var(--section-title)/1.13 var(--display); }
  h4 { font: inherit; font-weight: 650; line-height: 1.35; }
  figure { margin: 0; display: grid; gap: .75rem; }
  ol { margin: 0; padding-inline-start: 1.5rem; display: grid; gap: .65rem; }
  li { min-inline-size: 0; padding-inline-start: .25rem; }
  li::marker, summary, .label { color: var(--link); font-weight: 650; }
  li > strong { font-size: .9rem; }
  code {
    display: block;
    max-inline-size: 100%;
    margin-block: .1rem;
    font: 500 .88rem/1.55 var(--mono);
    color: var(--blue);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .try { border-block-start: 1px solid var(--line); padding-block-start: var(--guide-gap); }
  details { margin-block-start: .45rem; }
  summary { cursor: pointer; width: fit-content; padding-block: .5rem; }
  summary:hover { text-decoration: underline; text-underline-offset: .18em; }
  details[open] summary { margin-block-end: .35rem; }
  .guide-preview {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    margin-block-start: 1.75rem;
    color: var(--ink);
    text-decoration: none;
  }
  .guide-preview:hover { background: var(--hero-panel); border-color: var(--link); }
  .guide-summary { display: grid; gap: .25rem; }
  .label { font-size: .78rem; }
  .guide-preview strong { font-size: 1.1rem; line-height: 1.25; }
  .guide-preview :global(svg) { color: var(--muted); flex: none; }
</style>
