<script lang="ts">
  import { untrack } from 'svelte';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import type { Turn } from '#lib/tutor/context.svelte.ts';

  let { turn }: { turn: Turn } = $props();
  const startsOpen = untrack(() => turn.status === 'pending');
  const blocks = $derived(turn.reasoning?.filter((block) => block.trim()) ?? []);

  function reasoningMarkdown(block: string) {
    // Some providers concatenate the next summary heading onto the previous line.
    return block
      .replace(/([^\s*])(?=\*\*[\p{Lu}][^*\r\n]{1,78}\*\*[ \t]*(?:\r?\n|$))/gu, '$1\n\n')
      .replace(/^(\*\*[^*\r\n]+\*\*)[ \t]*\r?\n(?![ \t]*\r?\n)/gmu, '$1\n\n');
  }
</script>

{#if blocks.length}
  <details class="reasoning" open={startsOpen}>
    <summary><ChevronRight size={14} aria-hidden="true" />Reasoning</summary>
    <div class="reasoning-blocks" aria-busy={turn.status === 'pending' && !turn.reply}>
      {#each blocks as block}
        <ProblemProse text={reasoningMarkdown(block)} mode="reasoning" />
      {/each}
    </div>
  </details>
{/if}

{#if turn.reply}
  <div class="reply" aria-busy={turn.status === 'pending'}>
    <span class="sr-only">Reply: </span><ProblemProse text={turn.reply} mode="reply" />
  </div>
{:else if turn.status === 'pending' && !blocks.length}
  <p class="notice" role="status">Thinking…</p>
{/if}

<style>
  .reasoning { margin-block-end: .7rem; color: var(--muted); }
  summary { display: inline-flex; align-items: center; gap: .35rem; min-height: 1.9rem; padding: .08rem .36rem .08rem .15rem; border-radius: .33rem; cursor: pointer; list-style: none; font-size: .79rem; font-weight: 620; }
  summary::-webkit-details-marker { display: none; }
  summary:hover { background: var(--hover); color: var(--ink); }
  details[open] summary :global(svg) { transform: rotate(90deg); }
  .reasoning-blocks { display: grid; gap: .55rem; margin: .14rem 0 .22rem .52rem; padding-inline-start: .7rem; border-inline-start: 1px solid var(--line); --problem-prose-size: .82rem; --problem-prose-block-gap: .28em; }
  .reply { min-inline-size: 0; margin-block-end: .75rem; --problem-prose-size: .91rem; }
  .notice { margin-block-end: .75rem; color: var(--muted); font-size: .88rem; }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (any-pointer: coarse) { summary { min-height: 44px; } }
</style>
