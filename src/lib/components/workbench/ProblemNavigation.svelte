<script lang="ts">
  import { page } from '$app/state';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import List from '@lucide/svelte/icons/list';

  let { compact = false }: { compact?: boolean } = $props();
  const lesson = $derived(page.data.lesson as { id: string; title: string } | null | undefined);
  const assessment = $derived(Boolean(page.data.assessment));
  const bank = $derived(page.data.bankReturn as string | null | undefined);
  const query = $derived(lesson ? `?topic=${encodeURIComponent(lesson.id)}` : '');
  const back = $derived(assessment ? { href: '/', label: 'Practice' }
    : bank ? { href: bank, label: 'Problem bank' }
    : { href: `/curriculum${query}`, label: lesson?.title ?? 'Explore' });
</script>

<nav aria-label="Practice problems" class:compact>
  <a class="back" href={back.href} aria-label={back.label} title={back.label}>
    <List size={17} aria-hidden="true" /><span>{back.label}</span>
  </a>
  {#if !assessment && !bank}{#each [{ href: page.data.previous, label: 'Previous problem', Icon: ChevronLeft }, { href: page.data.next, label: 'Next problem', Icon: ChevronRight }] as { href, label, Icon } (label)}
    {#if href}
      <a class="step" {href} aria-label={label} title={label}><Icon size={18} aria-hidden="true" /></a>
    {:else}
      <span class="step unavailable" aria-hidden="true"><Icon size={18} /></span>
    {/if}
  {/each}{/if}
</nav>

<style>
  nav, a, .step { display: flex; align-items: center; }
  nav { min-inline-size: 0; gap: 2px; }
  a, .step { justify-content: center; min-height: 34px; border-radius: .3rem; text-decoration: none; color: inherit; }
  .back { min-inline-size: 0; gap: .42rem; padding-inline: .4rem; font-size: .86rem; font-weight: 620; }
  .back :global(svg), .step { flex: none; }
  .back span { max-inline-size: 21vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .step { inline-size: 32px; }
  .unavailable { opacity: .28; }
  a:hover { background: var(--editor-active); }
  .compact .back span { display: none; }
  .compact :is(.back, .step) { width: 40px; min-height: 40px; }
  @media (any-pointer: coarse) {
    a, .step, .compact :is(.back, .step) { min-height: 44px; }
    .step, .compact :is(.back, .step) { width: 44px; }
  }
</style>
