<script lang="ts">
  import type { Difficulty } from '#lib/curriculum/difficulty.js';

  let { difficulty, compact = false }: { difficulty?: Difficulty; compact?: boolean } = $props();
</script>

{#if difficulty}
  <span class="difficulty" class:compact data-difficulty={difficulty} aria-hidden={compact || undefined}>{compact ? difficulty[0] : difficulty}</span>
{/if}

<style>
  .difficulty { color: var(--difficulty-ink); font-size: .81rem; font-weight: 650; line-height: 1.35; white-space: nowrap; }
  .difficulty[data-difficulty='Easy'] { --difficulty-ink: var(--sage); --difficulty-background: var(--sage-soft); }
  .difficulty[data-difficulty='Medium'] { --difficulty-ink: var(--amber); --difficulty-background: var(--amber-soft); }
  .difficulty[data-difficulty='Hard'] { --difficulty-ink: var(--editor-error); --difficulty-background: var(--editor-error-bg); }
  .compact { display: inline-block; min-width: 1.2rem; padding: .1rem .22rem; border-radius: .25rem; background: var(--difficulty-background); text-align: center; font-size: .72rem; }
</style>
