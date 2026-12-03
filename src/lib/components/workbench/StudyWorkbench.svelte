<script lang="ts">
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { AttemptResult } from '#lib/progress/model.ts';
  import PracticeSession from './PracticeSession.svelte';

  let { question, onAttempt }: { question: PracticeQuestion; onAttempt?: (result: AttemptResult) => void } = $props();
</script>

{#key question.id}
  <PracticeSession {question} {onAttempt} />
{/key}
