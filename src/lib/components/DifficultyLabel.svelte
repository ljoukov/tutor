<script lang="ts">
  import type { Difficulty, ProblemRatingLabel } from '#lib/curriculum/difficulty.js';

  let { difficulty, rating, compact = false }: {
    difficulty?: Difficulty; rating?: ProblemRatingLabel; compact?: boolean;
  } = $props();
  const tier = $derived(difficulty ?? rating?.difficulty);
  const ratingTitles = {
    codeforces: 'Published Codeforces problem rating',
    bio: 'Estimated Codeforces-scale coding difficulty',
    written: 'Estimated BIO written reasoning difficulty'
  };
</script>

{#if tier || rating}
  <span class="rated-label">
    {#if tier}
      <span class="difficulty" class:compact data-difficulty={tier} aria-hidden={compact || undefined} title={compact ? tier : undefined}>{compact ? tier[0] : tier}</span>
      {#if compact}<span class="sr-only">{tier} difficulty</span>{/if}
    {/if}
    {#if rating}
      <span class="rating" data-rating={rating.score} title={ratingTitles[rating.source]}>
        {rating.score}
      </span>
    {/if}
  </span>
{/if}

<style>
  .rated-label { position: relative; display: inline-flex; align-items: baseline; gap: .3rem; white-space: nowrap; }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .difficulty { color: var(--difficulty-ink); font-size: .81rem; font-weight: 650; line-height: 1.35; white-space: nowrap; }
  .difficulty[data-difficulty='Easy'] { --difficulty-ink: var(--sage); --difficulty-background: var(--sage-soft); }
  .difficulty[data-difficulty='Medium'] { --difficulty-ink: var(--amber); --difficulty-background: var(--amber-soft); }
  .difficulty[data-difficulty='Hard'] { --difficulty-ink: var(--editor-error); --difficulty-background: var(--editor-error-bg); }
  .compact { display: inline-block; min-width: 1.2rem; padding: .1rem .22rem; border-radius: .25rem; background: var(--difficulty-background); text-align: center; font-size: .72rem; }
  .rating { color: var(--muted); font-size: .78rem; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
