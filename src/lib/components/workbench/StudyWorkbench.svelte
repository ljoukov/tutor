<script lang="ts">
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { SteppingStone } from '#lib/curriculum/stepping-stones.js';
  import type { AssessmentMode, AttemptResult } from '#lib/progress/model.ts';
  import PracticeSession from './PracticeSession.svelte';
  import type { TextProblemLink } from './RelatedText.svelte';

  let { question, assessment = null, relatedText, steppingStones, accountId = null, onAttempt }: {
    question: PracticeQuestion;
    assessment?: AssessmentMode | null;
    relatedText: TextProblemLink[];
    steppingStones: SteppingStone[];
    accountId?: string | null;
    onAttempt?: (result: AttemptResult, code: string) => void;
  } = $props();
  const practiceDraftKey = $derived(accountId === null
    ? `bio-tutor:python-draft:${question.id}`
    : `bio-tutor:account:v2:${encodeURIComponent(accountId)}:draft:${question.id}`);
  const draftKey = $derived(assessment ? practiceDraftKey + ':' + assessment : practiceDraftKey);
</script>

{#key draftKey}
  <PracticeSession {question} {assessment} {draftKey} {practiceDraftKey} {accountId} {relatedText} {steppingStones} {onAttempt} />
{/key}
