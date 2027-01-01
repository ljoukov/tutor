<script lang="ts">
  import { page } from '$app/state';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { practiceSteps } from '#lib/curriculum/next-exercise.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { rememberStep } from '#lib/progress/step-return.js';
  import { getAsk, type Turn } from '#lib/tutor/context.svelte.ts';

  let { turn, reply }: { turn: Turn; reply: string } = $props();
  const id = $props.id();
  const practice = getProgress();
  const paper = getPaperLock();
  const ask = getAsk();
  const pending = $derived(turn.status === 'pending');
  const receiving = $derived(pending && !turn.interrupted);
  const blocks = $derived(turn.reasoning?.filter((block) => block.trim()) ?? []);
  const suggestion = $derived.by(() => {
    const parent = turn.request.questionId;
    const account = page.data.user?.id;
    if (turn.status !== 'answered' || turn.interrupted || turn.reply === reply || !account || !parent ||
      page.route.id !== '/practice/[id]' || page.params.id !== parent || page.data.assessment !== null ||
      turn.qualityReview || turn.request.reviewContext || turn.request.action === 'quality' ||
      !paper.allowsAssistance || practice.activityStatus !== 'ready') return;
    // A saved answer may outlive the exercise, the available steps or the
    // student's first solve. Build the destination only from the current bank.
    const trailer = turn.reply.slice(reply.length);
    const step = practiceSteps(parent, practice.progress).find(({ title, id }) =>
      trailer === '\n\n[Try ' + title + '](/practice/' + id + ')');
    if (step) return { account, parent, step };
  });

  function reasoningMarkdown(block: string) {
    // Some providers concatenate the next summary heading onto the previous line.
    return block
      .replace(/([^\s*])(?=\*\*[\p{Lu}][^*\r\n]{1,78}\*\*[ \t]*(?:\r?\n|$))/gu, '$1\n\n')
      .replace(/^(\*\*[^*\r\n]+\*\*)[ \t]*\r?\n(?![ \t]*\r?\n)/gmu, '$1\n\n');
  }
</script>

{#snippet summaryBlocks()}
  <div class="reasoning-blocks" aria-busy={receiving}>
    {#each blocks as block}
      <ProblemProse text={reasoningMarkdown(block)} mode="reasoning" />
    {/each}
  </div>
{/snippet}

{#if blocks.length}
  {#if pending}
    <div class="reasoning">
      {@render summaryBlocks()}
    </div>
  {:else}
    <details class="reasoning">
      <summary><ChevronRight size={14} aria-hidden="true" />Reasoning</summary>
      {@render summaryBlocks()}
    </details>
  {/if}
{/if}

{#if reply}
  <div class="reply" aria-busy={receiving}>
    <span class="sr-only">Reply: </span><ProblemProse text={reply} mode="reply" streaming={receiving} />
    {#if suggestion}
      {@const { account, parent, step } = suggestion}
      <a class="step" href={'/practice/' + encodeURIComponent(step.id)} data-sveltekit-preload-data="false"
        aria-label={'Try ' + step.title} aria-describedby={id + '-step'}
        onclick={() => { rememberStep(account, parent, step.id); ask.hide(); }}>
        <strong>Try {step.title}</strong>
        <span id={id + '-step'}><DifficultyLabel rating={codingDifficultyRating(step.id)} compact /></span>
        <ArrowRight size={16} aria-hidden="true" />
      </a>
    {/if}
  </div>
{/if}

<style>
  .reasoning { margin-block-end: .7rem; color: var(--muted); }
  summary { display: inline-flex; align-items: center; gap: .35rem; min-height: 1.9rem; padding: .08rem .36rem .08rem .15rem; border-radius: .33rem; cursor: pointer; list-style: none; font-size: .79rem; font-weight: 620; }
  summary::-webkit-details-marker { display: none; }
  summary:hover { background: var(--hover); color: var(--ink); }
  details[open] summary :global(svg) { transform: rotate(90deg); }
  .reasoning-blocks { display: grid; gap: .55rem; margin: .14rem 0 .22rem .52rem; padding-inline-start: .7rem; border-inline-start: 1px solid var(--line); --problem-prose-size: .82rem; --problem-prose-block-gap: .28em; }
  .reply { min-inline-size: 0; margin-block-end: .75rem; --problem-prose-size: .91rem; }
  .step { display: flex; align-items: center; gap: .45rem; min-height: 44px; margin-top: .55rem; padding: .35rem .65rem; border-radius: .5rem; border: 1px solid var(--line); background: var(--hero); text-decoration: none; }
  .step:hover { background: var(--hover); }
  .step strong { overflow-wrap: anywhere; font-size: .91rem; text-decoration: underline; text-underline-offset: .16em; }
  .step :global(svg) { flex: none; margin-inline-start: auto; }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (any-pointer: coarse) { summary { min-height: 44px; } }
</style>
