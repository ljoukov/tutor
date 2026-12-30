<script lang="ts">
  import { page } from '$app/state';
  import { blindTitle } from '#lib/curriculum/check-mode.js';
  import StudyWorkbench from '#lib/components/workbench/StudyWorkbench.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const practice = getProgress();
</script>

<svelte:head><title>{data.assessment ? blindTitle(data.question) : data.question.title} · BIO</title></svelte:head>

<div class="practice-frame">
  <StudyWorkbench question={data.question} assessment={data.assessment} cued={data.cued} relatedText={data.relatedText} accountId={page.data.user?.id ?? null}
    steppingStones={data.steppingStones} topics={data.topics}
    onAttempt={(result, code) => practice.recordAttempt(data.question.id, result, code, data.problemSnapshot)} />
</div>

<style>
  .practice-frame {
    container: workspace / inline-size;
    height: 100%;
    padding: var(--workspace-inset, .38rem);
    padding-inline-end: var(--workspace-end-inset, var(--workspace-inset, .38rem));
    padding-bottom: max(var(--workspace-inset, .38rem), env(safe-area-inset-bottom));
    color: var(--editor-ink);
    background: var(--workspace);
  }
  @media (max-width: 740px) { .practice-frame { padding: 0; } }
</style>
