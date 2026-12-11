<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Check from '@lucide/svelte/icons/check';
  import Play from '@lucide/svelte/icons/play';
  import DifficultyLabel from './DifficultyLabel.svelte';
  import type { Difficulty, ProblemRating } from '#lib/curriculum/difficulty.js';

  let { title, description, difficulty, rating, track, href, external = false, solved = false }: {
    title: string; description?: string; difficulty?: Difficulty; rating?: ProblemRating; track?: number | string; href: string; external?: boolean; solved?: boolean;
  } = $props();
</script>

<a {href} class="problem" target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
  {#if track}<span class="track" data-track={track}>Q{track}</span>{/if}
  <div class="details">
    <strong>{title}</strong>
    {#if difficulty || rating || description}
      <span class="metadata">
        <span><DifficultyLabel {difficulty} {rating} /></span>
        {#if description}<span class="description" class:separated={difficulty || rating}>{description}</span>{/if}
      </span>
    {/if}
  </div>
  <span class="action">
    {#if solved}<Check size={16} aria-hidden="true" /> <span>Solved</span>
    {:else if external}<span>Open paper</span> <ArrowUpRight size={16} aria-hidden="true" />
    {:else}<span>Practise</span> <Play size={14} aria-hidden="true" />{/if}
  </span>
</a>

<style>
  .problem { display: flex; min-height: 72px; gap: 1rem; align-items: center; border-bottom: 1px solid var(--line); padding: .9rem .8rem; text-decoration: none; }
  .problem:hover { background: var(--hover); }
  .track { min-width: 40px; padding: .4rem; display: grid; place-items: center; border-radius: .28rem; background: var(--soft); color: var(--ink); font: 500 .8rem var(--mono); }
  .track[data-track='1'] { background: var(--blue-soft); color: var(--blue); }
  .track[data-track='2'] { background: var(--sage-soft); color: var(--sage); }
  .track[data-track='3'] { background: var(--amber-soft); color: var(--amber); }
  .details { display: grid; gap: .19rem; min-width: 0; overflow-wrap: anywhere; }
  .metadata { display: flex; flex-wrap: wrap; align-items: baseline; gap: .1rem .45rem; }
  .description { font-size: .85rem; color: var(--muted); line-height: 1.35; }
  .description.separated::before { content: '· '; margin-inline-end: .22rem; }
  .action { display: flex; align-items: center; gap: .38rem; margin-left: auto; color: var(--link); font-size: .86rem; white-space: nowrap; font-weight: 650; }
  @media (max-width: 470px) {
    .problem { gap: .65rem; padding-inline: .3rem; }
    .description.separated::before { content: none; }
    .action { position: relative; }
    .action span { position: absolute; inset: 0 auto auto 0; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  }
</style>
