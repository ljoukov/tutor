<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ChartNoAxesColumnIncreasing from '@lucide/svelte/icons/chart-no-axes-column-increasing';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Files from '@lucide/svelte/icons/files';
  import ListFilter from '@lucide/svelte/icons/list-filter';
  import { curriculumBankHref } from '#lib/curriculum/navigation.js';
  import { papers } from '#lib/curriculum/papers.js';

  const years = papers.map((paper) => paper.year);
  const destinations = [
    { title: 'Progress', href: '/progress', detail: '', Icon: ChartNoAxesColumnIncreasing },
    { title: 'Browse topics', href: '/curriculum', detail: '', Icon: BookOpen },
    { title: 'Problem bank', href: curriculumBankHref(), detail: '', Icon: ListFilter },
    { title: 'Paper practice', href: '/curriculum/papers', detail: Math.min(...years) + '–' + Math.max(...years), Icon: Files }
  ];
</script>

<nav aria-label="Practice destinations">
  {#each destinations as { title, href, detail, Icon } (href)}
    <a {href} class:mobile={href === '/progress'}>
      <Icon size={19} strokeWidth={1.65} aria-hidden="true" />
      <strong>{title}</strong>
      {#if detail}<span>{detail}</span>{/if}
      <ChevronRight size={16} strokeWidth={1.6} aria-hidden="true" />
    </a>
  {/each}
</nav>

<style>
  nav { margin-block: 1.5rem; border-block-end: 1px solid var(--line); }
  a { display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: .85rem; min-height: 3.35rem; padding: .55rem .4rem; border-block-start: 1px solid var(--line); color: var(--muted); text-decoration: none; }
  a:hover { color: var(--link); background: var(--hover); }
  strong { font-size: 1.08rem; font-weight: 600; color: var(--ink); }
  span { grid-column: 3; font-size: .88rem; font-variant-numeric: tabular-nums; }
  a > :global(svg:last-child) { grid-column: 4; }
  @media (min-width: 1001px) { .mobile { display: none; } }
  @media (max-width: 400px) { a { gap: .65rem; } }
</style>
