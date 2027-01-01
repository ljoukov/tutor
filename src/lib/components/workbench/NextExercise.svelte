<script lang="ts">
  import { page } from '$app/state';
  import { rememberStep } from '#lib/progress/step-return.js';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import type { PracticeAttempt } from '#lib/progress/model.ts';
  import { chooseNextExercise, repairLabel } from '#lib/curriculum/next-exercise.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { attempt }: { attempt: PracticeAttempt } = $props();
  const practice = getProgress();
  const next = $derived(chooseNextExercise(practice.progress, practice.recommendation, attempt, practice.now));
</script>

{#if next?.kind === 'repair'}
  <div class="next">
    <a class="next-exercise" href={next.href} aria-label={'Next problem · ' + next.question.title}
      onclick={() => { if (!attempt.assessment && next) rememberStep(page.data.user?.id, attempt.questionId, next.question.id); }}>
      <span>
        <small>{repairLabel(attempt.questionId, next.question.id)}</small>
        <span class="rated-title"><strong>{next.question.title}</strong><DifficultyLabel rating={codingDifficultyRating(next.question.id)} /></span>
      </span>
      <ArrowRight size={17} aria-hidden="true" />
    </a>
    {#if next.workedExampleHref}<a class="worked" href={next.workedExampleHref}>Read the topic guide</a>{/if}
  </div>
{/if}

<style>
  .next { border-top: 1px solid var(--editor-line); }
  .next-exercise { display: flex; align-items: center; justify-content: space-between; gap: .7rem; color: var(--editor-ink); padding: .55rem .8rem; text-decoration: none; }
  .next-exercise:hover { background: var(--editor-active); }
  .next-exercise > span { display: grid; gap: .1rem; }
  small { color: var(--editor-muted); font-size: .7rem; }
  .rated-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem .55rem; }
  strong { font-size: .92rem; }
  .next-exercise :global(svg) { flex-shrink: 0; color: var(--editor-function); }
  .worked { display: inline-flex; align-items: center; min-height: 44px; margin-inline: .8rem; color: var(--editor-function); font-size: .82rem; text-underline-offset: .18em; }
</style>
