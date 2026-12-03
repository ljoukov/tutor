<script lang="ts">
  import type { Difficulty } from '#lib/curriculum/difficulty.js';

  let { difficulty }: { difficulty?: Difficulty } = $props();
</script>

{#if difficulty}
  <span class="difficulty" data-difficulty={difficulty}>{difficulty}</span>
{/if}

<style>
  .difficulty { font-size: .81rem; font-weight: 650; line-height: 1.35; white-space: nowrap; }
  .difficulty[data-difficulty='Easy'] { color: var(--sage); }
  .difficulty[data-difficulty='Medium'] { color: var(--amber); }
  .difficulty[data-difficulty='Hard'] { color: var(--editor-error); }
</style>
