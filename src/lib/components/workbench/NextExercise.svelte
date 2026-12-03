<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import type { PracticeAttempt } from '#lib/progress/model.ts';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { attempt }: { attempt: PracticeAttempt } = $props();
  const practice = getProgress();
  const next = $derived(chooseNextExercise(practice.progress, practice.recommendation, attempt, practice.now));
</script>

{#if next}
  <div class="next">
    <a class="next-exercise" href={next.href} aria-label={'Next problem · ' + next.question.title}>
      <span>
        <small>{next.kind === 'repair' ? 'Try a smaller problem' : next.kind === 'transfer' ? 'Mixed check' : next.kind === 'check' ? 'Quick check' : 'Next problem'}</small>
        <strong>{next.question.title}</strong>
        {#if next.reason && (next.kind === 'repair' || next.kind === 'application')}<span>{next.reason}</span>{/if}
      </span>
      <ArrowRight size={17} aria-hidden="true" />
    </a>
    {#if next.workedExampleHref}<a class="worked" href={next.workedExampleHref}>Worked example</a>{/if}
  </div>
{/if}

<style>
  .next { border-top: 1px solid var(--editor-line); }
  .next-exercise { display: flex; align-items: center; justify-content: space-between; gap: .7rem; color: var(--editor-ink); padding: .55rem .8rem; text-decoration: none; }
  .next-exercise:hover { background: var(--editor-active); }
  .next-exercise > span { display: grid; gap: .1rem; }
  small { color: var(--editor-muted); font-size: .7rem; }
  strong { font-size: .92rem; }
  span > span { color: var(--editor-muted); font-size: .81rem; line-height: 1.4; }
  .next-exercise :global(svg) { flex-shrink: 0; color: var(--editor-function); }
  .worked { display: inline-flex; align-items: center; min-height: 44px; margin-inline: .8rem; color: var(--editor-function); font-size: .82rem; text-underline-offset: .18em; }
</style>
