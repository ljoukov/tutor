<script lang="ts">
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { AttemptResult } from '#lib/progress/model.ts';
  import PracticeSession from './PracticeSession.svelte';

  let { question, accountId = null, onAttempt }: {
    question: PracticeQuestion;
    accountId?: string | null;
    onAttempt?: (result: AttemptResult) => void;
  } = $props();
  const draftKey = $derived(accountId === null
    ? `bio-tutor:python-draft:${question.id}`
    : `bio-tutor:account:v2:${encodeURIComponent(accountId)}:draft:${question.id}`);
</script>

{#key draftKey}
  <PracticeSession {question} {draftKey} {onAttempt} />
{/key}
