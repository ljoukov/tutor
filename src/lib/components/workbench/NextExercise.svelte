<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import type { PracticeAttempt } from '#lib/progress/model.ts';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { attempt }: { attempt: PracticeAttempt } = $props();
  const practice = getProgress();
  const next = $derived(chooseNextExercise(practice.progress, practice.recommendation, attempt));
</script>

{#if next}
  <a class="next-exercise" href={next.href}>
    <span><small>Next problem</small><strong>{next.question.title}</strong><span>{next.reason}</span></span>
    <ArrowRight size={17} aria-hidden="true" />
  </a>
{/if}

<style>
  .next-exercise { display: flex; align-items: center; justify-content: space-between; gap: .7rem; color: var(--editor-ink); border-top: 1px solid var(--editor-line); padding: .55rem .8rem; text-decoration: none; }
  .next-exercise:hover { background: var(--editor-active); }
  .next-exercise > span { display: grid; gap: .1rem; }
  small { color: var(--editor-muted); font-size: .7rem; }
  strong { font-size: .92rem; }
  span > span { color: var(--editor-muted); font-size: .81rem; line-height: 1.4; }
  .next-exercise :global(svg) { flex-shrink: 0; color: var(--editor-function); }
</style>
