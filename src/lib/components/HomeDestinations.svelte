<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ChartNoAxesColumnIncreasing from '@lucide/svelte/icons/chart-no-axes-column-increasing';
  import Files from '@lucide/svelte/icons/files';
  import { courseLessons } from '#lib/curriculum/topics.js';
  import { papers } from '#lib/curriculum/papers.js';

  const years = papers.map((paper) => paper.year);
  const destinations = [
    { title: 'Curriculum', href: '/curriculum', detail: courseLessons.length + ' topics', Icon: BookOpen },
    { title: 'Paper practice', href: '/curriculum/papers', detail: Math.min(...years) + '–' + Math.max(...years), Icon: Files },
    { title: 'Progress', href: '/progress', detail: '', Icon: ChartNoAxesColumnIncreasing }
  ];
</script>

<nav aria-label="Practice destinations">
  {#each destinations as { title, href, detail, Icon } (href)}
    <a {href}>
      <Icon size={19} strokeWidth={1.65} aria-hidden="true" />
      <strong>{title}</strong>
      {#if detail}<span>{detail}</span>{/if}
      <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
    </a>
  {/each}
</nav>

<style>
  nav { margin-block: 1.5rem; border-block-end: 1px solid var(--line); }
  a { display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: 1rem; min-height: 4.1rem; padding: .7rem .3rem; border-block-start: 1px solid var(--line); color: var(--muted); text-decoration: none; }
  a:hover { color: var(--link); background: var(--hover); }
  strong { font-size: 1.08rem; font-weight: 600; color: var(--ink); }
  span { grid-column: 3; font-size: .88rem; font-variant-numeric: tabular-nums; }
  a > :global(svg:last-child) { grid-column: 4; }
  @media (max-width: 400px) { a { gap: .65rem; } }
</style>
