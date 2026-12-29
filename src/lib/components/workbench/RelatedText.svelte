<script module lang="ts">
  export interface TextProblemLink {
    id: string;
    title: string;
    skill: string;
    href: string;
  }
</script>

<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import PencilLine from '@lucide/svelte/icons/pencil-line';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
  let { items, afterSolve = false }: { items: TextProblemLink[]; afterSolve?: boolean } = $props();
</script>

{#snippet link(item: TextProblemLink)}
  <a href={item.href}>
    <span>{#if item.id.startsWith('paper-')}{item.skill}<small>{item.title}</small>{:else}{item.title}{/if}</span>
    <DifficultyLabel rating={writtenDifficultyRating(item.id)} compact />
    <ChevronRight size={15} aria-hidden="true" />
  </a>
{/snippet}

{#if items.length}
  {#if afterSolve}
    <div class="follow-up">
      <span><PencilLine size={14} aria-hidden="true" />Text problem</span>
      {@render link(items[0])}
    </div>
  {:else}
    <section aria-label="Related text problems">
      <h2><PencilLine size={15} aria-hidden="true" />{items.length === 1 ? 'Text problem' : 'Text problems'}</h2>
      {@render link(items[0])}
      {#if items.length > 1}
        <details>
          <summary>{items.length - 1} more {items.length === 2 ? 'text problem' : 'text problems'}</summary>
          {#each items.slice(1) as item (item.id)}{@render link(item)}{/each}
        </details>
      {/if}
    </section>
  {/if}
{/if}

<style>
  section { border-top: 1px solid var(--editor-line); padding-top: .85rem; margin-top: 1.05rem; }
  h2, .follow-up > span { display: flex; align-items: center; gap: .4rem; }
  h2 { margin: 0; color: var(--editor-ink); font-family: inherit; font-size: .92rem; font-weight: 650; line-height: 1.4; }
  a { display: flex; align-items: baseline; gap: .45rem; width: fit-content; max-width: 100%; padding: .33rem 0; line-height: 1.4; text-decoration: none; color: var(--editor-function); font-size: .89rem; overflow-wrap: anywhere; }
  a :global(svg) { align-self: center; flex: none; }
  a:hover > span { text-decoration: underline; text-underline-offset: .2em; }
  small { display: inline-block; color: var(--editor-muted); margin-left: .45rem; font-size: .79rem; }
  summary { width: fit-content; cursor: pointer; padding: .25rem 0; font-size: .81rem; color: var(--editor-muted); }
  .follow-up { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 .65rem; margin: .08rem 0 .35rem; }
  .follow-up > span { font-size: .79rem; color: var(--editor-muted); }
  @media (any-pointer: coarse) {
    a, summary { align-content: center; min-height: 44px; }
    a { align-items: center; }
  }
</style>
