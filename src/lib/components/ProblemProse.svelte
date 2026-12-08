<script lang="ts">
  import type { Token } from 'marked';
  import { pythonLanguage } from '@codemirror/lang-python';
  import { highlightTree, tagHighlighter, tags } from '@lezer/highlight';
  import { problemMarkup, problemMath, type ProseMode } from '#lib/curriculum/problem-markup.js';

  let { text, id, mode = 'problem', streaming = false }: {
    text: string; id?: string; mode?: ProseMode; streaming?: boolean;
  } = $props();
  const tokens = $derived(problemMarkup(text, mode));

  const pythonStyle = tagHighlighter([
    { tag: [tags.keyword, tags.operatorKeyword], class: 'py-keyword' },
    { tag: [tags.string, tags.escape], class: 'py-string' },
    { tag: [tags.number, tags.bool, tags.atom], class: 'py-number' },
    { tag: [tags.function(tags.variableName), tags.standard(tags.name), tags.typeName], class: 'py-function' },
    { tag: [tags.comment, tags.meta], class: 'py-comment' }
  ]);

  function pythonTokens(source: string) {
    const parts: { text: string; style?: string }[] = [];
    let start = 0;
    highlightTree(pythonLanguage.parser.parse(source), pythonStyle, (from, to, style) => {
      if (from > start) parts.push({ text: source.slice(start, from) });
      parts.push({ text: source.slice(from, to), style });
      start = to;
    });
    if (start < source.length) parts.push({ text: source.slice(start) });
    return parts;
  }

  function replyLink(href: string) {
    if (!href || /[\u0000-\u0020\u007f\\]/u.test(href) || href.startsWith('//')) return;
    if (!/^[a-z][a-z\d+.-]*:/iu.test(href)) return { href, external: false };
    if (!/^https:\/\//iu.test(href)) return;
    try {
      const url = new URL(href);
      if (!url.username && !url.password) return { href: url.href, external: true };
    } catch { /* Keep the link label readable when the URL is malformed. */ }
  }
</script>

{#snippet inline(items: Token[] | undefined)}
  {#each items ?? [] as item}
    {#if item.type === 'codespan'}<code>{item.text}</code>
    {:else if item.type === 'strong'}<strong>{@render inline(item.tokens)}</strong>
    {:else if item.type === 'em'}<em>{@render inline(item.tokens)}</em>
    {:else if item.type === 'del'}<del>{@render inline(item.tokens)}</del>
    {:else if item.type === 'br'}<br />
    {:else if item.type === 'inlineMath'}<span class="inline-math">{@html problemMath(item.text)}</span>
    {:else if item.type === 'escape' || item.type === 'image'}{item.text}
    {:else if item.type === 'link'}
      {@const link = mode === 'reply' ? replyLink(item.href) : undefined}
      {#if link}
        <a href={link.href} target={link.external ? '_blank' : undefined} rel={link.external ? 'noopener noreferrer' : undefined}
          data-sveltekit-preload-data="false">{@render inline(item.tokens)}</a>
      {:else}{@render inline(item.tokens)}{/if}
    {:else if item.type === 'text'}
      {#if streaming && mode === 'reply'}
        {#each item.text.split(/(\s+)/u) as fragment}
          {#if fragment.trim()}<span class="stream-word">{fragment}</span>{:else}{fragment}{/if}
        {/each}
      {:else}{item.text}{/if}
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
      {#if mode === 'reply'}
        {@const python = /^(?:python|py)(?:\s|$)/iu.test(item.lang ?? '')}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll long lines.) -->
        <pre class="reply-code" role="region" aria-label={python ? 'Python code' : 'Text example'} tabindex="0" dir="ltr"><code>{#if python}{#each pythonTokens(item.text) as part}<span class={part.style}>{part.text}</span>{/each}{:else}{item.text}{/if}</code></pre>
      {:else}
        <pre><code>{item.text}</code></pre>
      {/if}
    {:else if item.type === 'displayMath'}
      <div class="display-math">{@html problemMath(item.text, true)}</div>
    {:else if item.type === 'heading'}
      <p><strong>{@render inline(item.tokens)}</strong></p>
    {:else if item.type === 'blockquote'}
      <blockquote>{@render block(item.tokens)}</blockquote>
    {:else if item.type === 'table'}
      <div class="prose-table"><table>
        <thead><tr>{#each item.header as cell}<th scope="col" style:text-align={cell.align ?? undefined}>{@render inline(cell.tokens)}</th>{/each}</tr></thead>
        <tbody>{#each item.rows as row}<tr>{#each row as cell}<td style:text-align={cell.align ?? undefined}>{@render inline(cell.tokens)}</td>{/each}</tr>{/each}</tbody>
      </table></div>
    {:else if item.type === 'hr' && mode !== 'problem'}
      <hr />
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
  .prose :is(p, ul, ol, pre, blockquote, hr, .display-math, .prose-table) { margin: 0; }
  .prose :is(p, ul, ol, pre, blockquote, hr, .display-math, .prose-table) + :is(p, ul, ol, pre, blockquote, hr, .display-math, .prose-table) { margin-block-start: var(--problem-prose-block-gap, .65em); }
  p { white-space: pre-line; }
  ul, ol { padding-inline-start: 1.5em; }
  li + li { margin-block-start: .25em; }
  li::marker { color: var(--editor-muted, var(--muted)); }
  code { font: .9em/1.45 var(--mono, monospace); }
  .prose a { color: var(--link); text-underline-offset: .15em; }
  :not(pre) > code { padding: .09em .26em; border-radius: .24em; background: var(--editor-toolbar, var(--soft)); }
  pre { overflow: auto; padding: .65rem .8rem; border-radius: .36rem; background: var(--editor-toolbar, var(--soft)); }
  pre code { overflow-wrap: normal; }
  .reply-code { border: 1px solid var(--editor-line); background: var(--editor-bg); color: var(--editor-ink); }
  .reply-code:focus-visible { outline: 2px solid var(--editor-focus); outline-offset: 1px; }
  .reply-code :global(.py-keyword) { color: var(--editor-keyword); }
  .reply-code :global(.py-string) { color: var(--editor-string); }
  .reply-code :global(.py-number) { color: var(--editor-number); }
  .reply-code :global(.py-function) { color: var(--editor-function); }
  .reply-code :global(.py-comment) { color: var(--editor-comment); }
  @media (prefers-reduced-motion: no-preference) {
    .stream-word { animation: reveal-word .18s ease-out both; }
    @keyframes reveal-word { from { opacity: .45; } to { opacity: 1; } }
  }
  blockquote { border-inline-start: 2px solid var(--editor-line, var(--line)); padding-inline-start: .7rem; }
  .inline-math { display: inline-block; max-inline-size: 100%; overflow-x: auto; vertical-align: middle; }
  .display-math { overflow-x: auto; padding-block: .12em; }
  .prose-table { overflow-x: auto; }
  table { border-collapse: collapse; text-align: start; }
  th, td { border: 1px solid var(--editor-line, var(--line)); padding: .2em .42em; }
  th { background: var(--editor-toolbar, var(--soft)); }
  hr { border: 0; border-top: 1px solid var(--editor-line, var(--line)); }
</style>
