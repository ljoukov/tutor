<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { questionId, attemptId, full = false, onOpen }: {
    questionId: string; attemptId: string | undefined; full?: boolean; onOpen?: () => void;
  } = $props();
  const paper = getPaperLock();
  const progress = getProgress();
  const unlocked = $derived(progress.syncStatus !== 'locked' && paper.allowsAssistance);
  const href = $derived(attemptId && resolve('/practice/[id]/review', { id: encodeURIComponent(questionId) })
    + '?attempt=' + encodeURIComponent(attemptId));

  function open(event: MouseEvent) {
    if (!href || !unlocked || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen?.();
    // Only an explicit visit can request a new review of this submission.
    void goto(href, { state: { requestCodeReview: href } });
  }
</script>

{#if href && unlocked}
  <a {href} class:full onclick={open}>{full ? 'View full code review' : 'View code review'} <ArrowRight size={14} aria-hidden="true" /></a>
{:else}
  <span class="placeholder" class:loading={progress.syncStatus !== 'locked' && !paper.active && paper.status !== 'unavailable'} aria-hidden="true"></span>
{/if}

<style>
  a, .placeholder { display: inline-flex; align-items: center; justify-content: center; inline-size: 8.5rem; min-height: 2rem; font-size: .86rem; }
  a { gap: .3rem; color: var(--review-link, var(--link)); font-weight: 620; line-height: 1.15; text-underline-offset: .18em; }
  a :global(svg) { flex: none; }
  a.full { inline-size: auto; }
  .loading::after { content: ''; inline-size: 100%; block-size: .7em; border-radius: .2rem; background: var(--soft); }
  @container statement (max-width: 13rem) { a :global(svg) { display: none; } }
  @media (any-pointer: coarse) { a, .placeholder { min-height: 44px; } }
</style>
