<script lang="ts">
  import type { Token } from 'marked';
  import { problemMarkup, problemMath } from '#lib/curriculum/problem-markup.js';

  let { text, id }: { text: string; id?: string } = $props();
  const tokens = $derived(problemMarkup(text));
</script>

{#snippet inline(items: Token[] | undefined)}
  {#each items ?? [] as item}
    {#if item.type === 'codespan'}<code>{item.text}</code>
    {:else if item.type === 'strong'}<strong>{@render inline(item.tokens)}</strong>
    {:else if item.type === 'em'}<em>{@render inline(item.tokens)}</em>
    {:else if item.type === 'br'}<br />
    {:else if item.type === 'inlineMath'}<span class="inline-math">{@html problemMath(item.text)}</span>
    {:else if item.type === 'escape' || item.type === 'image'}{item.text}
    {:else if item.type === 'link'}{@render inline(item.tokens)}
    {:else if item.type === 'text'}{item.text}
    {:else}{item.raw}{/if}
  {/each}
{/snippet}

{#snippet block(items: Token[] | undefined)}
  {#each items ?? [] as item}
    {#if item.type === 'paragraph' || item.type === 'text'}
      <p>{@render inline(item.tokens ?? [item])}</p>
    {:else if item.type === 'list'}
      <svelte:element this={item.ordered ? 'ol' : 'ul'} start={item.ordered ? item.start : undefined}>
        {#each item.items as entry}<li>{@render block(entry.tokens)}</li>{/each}
      </svelte:element>
    {:else if item.type === 'code'}
      <pre><code>{item.text}</code></pre>
    {:else if item.type === 'displayMath'}
      <div class="display-math">{@html problemMath(item.text, true)}</div>
    {:else if item.type === 'heading'}
      <p><strong>{@render inline(item.tokens)}</strong></p>
    {:else if item.type === 'blockquote'}
      <blockquote>{@render block(item.tokens)}</blockquote>
    {:else if item.type !== 'space' && item.type !== 'def'}
      <p>{item.raw}</p>
    {/if}
  {/each}
{/snippet}

<div class="prose" {id}>
  {@render block(tokens)}
</div>

<style>
  .prose { min-width: 0; font-size: var(--problem-prose-size, 1rem); line-height: 1.6; overflow-wrap: anywhere; }
  .prose :is(p, ul, ol, pre, blockquote, .display-math) { margin: 0; }
  .prose :is(p, ul, ol, pre, blockquote, .display-math) + :is(p, ul, ol, pre, blockquote, .display-math) { margin-block-start: .65em; }
  p { white-space: pre-line; }
  ul, ol { padding-inline-start: 1.5em; }
  li + li { margin-block-start: .25em; }
  li::marker { color: var(--editor-muted, var(--muted)); }
  code { font: .9em/1.45 var(--mono, monospace); }
  :not(pre) > code { padding: .09em .26em; border-radius: .24em; background: var(--editor-toolbar, var(--soft)); }
  pre { overflow: auto; padding: .65rem .8rem; border-radius: .36rem; background: var(--editor-toolbar, var(--soft)); }
  pre code { overflow-wrap: normal; }
  blockquote { border-inline-start: 2px solid var(--editor-line, var(--line)); padding-inline-start: .7rem; }
  .inline-math { display: inline-block; max-inline-size: 100%; overflow-x: auto; vertical-align: middle; }
  .display-math { overflow-x: auto; padding-block: .12em; }
</style>
