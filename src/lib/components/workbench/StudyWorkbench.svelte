<script lang="ts">
  import type { PracticeQuestion } from '#lib/curriculum/types.ts';
  import type { SteppingStone } from '#lib/curriculum/stepping-stones.js';
  import type { PracticeTopicLink } from '#lib/curriculum/topic-practice.js';
  import type { AssessmentMode, AttemptResult } from '#lib/progress/model.ts';
  import PracticeSession from './PracticeSession.svelte';
  import type { TextProblemLink } from './RelatedText.svelte';

  let { question, assessment = null, cued = false, relatedText, steppingStones, topics, accountId = null, onAttempt }: {
    question: PracticeQuestion;
    assessment?: AssessmentMode | null;
    cued?: boolean;
    relatedText: TextProblemLink[];
    steppingStones: SteppingStone[];
    topics: PracticeTopicLink[];
    accountId?: string | null;
    onAttempt?: (result: AttemptResult, code: string) => void;
  } = $props();
  const practiceDraftKey = $derived(accountId === null
    ? `bio-tutor:python-draft:${question.id}`
    : `bio-tutor:account:v2:${encodeURIComponent(accountId)}:draft:${question.id}`);
  const draftKey = $derived(assessment ? practiceDraftKey + ':' + assessment : practiceDraftKey);
</script>

{#key draftKey}
  <PracticeSession {question} {assessment} {cued} {draftKey} {practiceDraftKey} {accountId} {relatedText} {steppingStones} {topics} {onAttempt} />
{/key}
