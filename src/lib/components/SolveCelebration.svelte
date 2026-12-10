<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import X from '@lucide/svelte/icons/x';
  import { resolve } from '$app/paths';
  import { tick, untrack } from 'svelte';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficulty } from '#lib/curriculum/difficulty.js';
  import { questionTrack } from '#lib/curriculum/index.js';
  import { chooseNextExercise, type PracticeChoice } from '#lib/curriculum/next-exercise.ts';
  import type { SolveCelebration as Reward } from '#lib/progress/activity.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import type { PracticeAttempt } from '#lib/progress/model.ts';
  import AwardMedal from '#lib/components/AwardMedal.svelte';
  import RelatedText, { type TextProblemLink } from './workbench/RelatedText.svelte';

  let { attempt, relatedText, autoOpen, onClose }: {
    attempt: PracticeAttempt | null;
    relatedText: TextProblemLink[];
    autoOpen: boolean;
    onClose: () => void;
  } = $props();
  const practice = getProgress();
  const titleId = $props.id();
  let dialog: HTMLDialogElement;
  let titleElement: HTMLHeadingElement;
  let lastOpened: string | undefined;
  let reward = $state.raw<Reward | null>(null);
  let nextStep = $state.raw<PracticeChoice>();
  const title = $derived(reward?.milestone === 'bonus' ? 'Daily bonus earned'
    : reward?.milestone === 'streak' ? `${reward.dailyStreak}-day streak!`
    : reward ? 'Problem solved!' : 'Up next');
  const labels = { repair: 'Try a smaller problem', transfer: 'Start mixed check', check: 'Start quick check', application: 'Open problem' };

  const confetti = Array.from({ length: 66 }, (_, index) => {
    const side = index % 2 ? -1 : 1;
    const reach = side * (17 + (index * 31) % 69);
    const top = 53 + (index * 19) % 39;
    return `--x:${side > 0 ? '-1vw' : '101vw'};--y:${top}dvh;--peak-x:${reach * .6}vw;--peak-y:-${24 + (index * 7) % 53}dvh;--end-x:${reach}vw;--end-y:${109 - top}dvh;--spin:${side * (100 + (index * 79) % 410)}deg;--delay:${(index * 29) % 285}ms;--time:${1450 + (index * 47) % 750}ms`;
  });

  function selectNextStep(submitted: PracticeAttempt) {
    nextStep = chooseNextExercise(practice.progress, practice.recommendation, submitted, practice.now);
  }

  async function show(submitted: PracticeAttempt, earned: Reward | null) {
    reward = earned;
    if (!earned) selectNextStep(submitted);
    await tick();
    if (!dialog.isConnected || attempt?.attemptId !== submitted.attemptId) return;
    if (!dialog.open) dialog.showModal();
    titleElement.focus({ preventScroll: true });
  }

  export function showNextSteps() {
    if (attempt?.passed) void show(attempt, null);
  }

  $effect(() => {
    if (!attempt?.passed) {
      if (dialog.open) dialog.close();
      return;
    }
    const submitted = attempt;
    if (lastOpened === submitted.attemptId) return;
    lastOpened = submitted.attemptId;
    untrack(() => {
      const event = practice.celebration;
      const earned = event?.id === submitted.attemptId ? event : null;
      if (earned) practice.dismissCelebration(earned.id);
      if (autoOpen) void show(submitted, earned);
    });
  });
</script>

<dialog bind:this={dialog} aria-labelledby={titleId} data-milestone={reward?.milestone} onclose={onClose}>
  {#if reward && reward.milestone !== 'solve'}
    <div class="confetti" aria-hidden="true">
      {#each confetti as style, index (index)}<i {style}></i>{/each}
    </div>
  {/if}
  <div class="card" class:award={reward !== null}>
    <button type="button" class="close" aria-label={reward ? 'Dismiss award' : 'Close next steps'}
      onclick={() => dialog.close()}><X size={19} aria-hidden="true" /></button>
    {#if reward}
      <AwardMedal milestone={reward.milestone} size={reward.milestone === 'solve' ? 146 : 178} />
    {/if}
    <h2 id={titleId} tabindex="-1" bind:this={titleElement}>{title}</h2>
    {#if reward}
      <p class="earned">{reward.milestone === 'bonus' ? '+2 XP' : '+1 XP'}</p>
      <button type="button" class="button primary continue" onclick={showNextSteps}>Continue <ArrowRight size={16} aria-hidden="true" /></button>
    {:else}
      {#if nextStep}
        <div class="recommendation">
          <h3>{nextStep.question.title}</h3>
          <div class="problem-meta">
            {#if nextStep.kind === 'application'}<span>Q{questionTrack(nextStep.question)}</span>{/if}
            <DifficultyLabel difficulty={codingDifficulty(nextStep.question.id)} />
          </div>
          <a class="button primary" href={nextStep.href} aria-label={labels[nextStep.kind] + ' · ' + nextStep.question.title}>
            {labels[nextStep.kind]} <ArrowRight size={16} aria-hidden="true" />
          </a>
          {#if nextStep.workedExampleHref}<a class="worked" href={nextStep.workedExampleHref}>Read the topic guide</a>{/if}
        </div>
      {:else}
        <a class="button primary" href={resolve('/curriculum')}>Browse curriculum <ArrowRight size={16} aria-hidden="true" /></a>
      {/if}
      {#if relatedText.length}<RelatedText items={relatedText} afterSolve />{/if}
      <button type="button" class="review" onclick={() => dialog.close()}>Review results</button>
    {/if}
  </div>
</dialog>

<style>
  dialog { --aura: var(--blue); position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 1rem; border: 0; background: transparent; color: var(--ink); }
  dialog[open] { display: grid; place-items: center; }
  dialog::backdrop { background: #11171c99; }
  dialog[data-milestone='streak'] { --aura: var(--sage); }
  dialog[data-milestone='bonus'] { --aura: var(--accent); }
  .card { position: relative; width: min(100%, 25rem); max-height: calc(100dvh - 2rem); overflow: auto; padding: 1.5rem; border: 1px solid var(--line); border-radius: .9rem; background: var(--panel); box-shadow: var(--shadow); }
  .card.award { display: grid; justify-items: center; width: min(100%, 20rem); text-align: center; border-color: color-mix(in srgb, var(--aura) 52%, var(--line)); background: radial-gradient(ellipse at 50% 29%, color-mix(in srgb, var(--aura) 22%, var(--panel)), var(--panel) 77%); box-shadow: 0 0 5rem color-mix(in srgb, var(--aura) 25%, transparent), var(--shadow); }
  h2 { max-width: calc(100% - 1.8rem); font-size: clamp(1.6rem, 6vw, 2rem); }
  h2:focus { outline: none; }
  .award h2 { margin-top: .25rem; }
  .earned { margin-top: .2rem; color: var(--sage); font-size: 1.05rem; font-weight: 650; }
  .continue { margin-top: .9rem; }
  .close { position: absolute; inset-inline-end: .35rem; inset-block-start: .35rem; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; color: var(--muted); background: transparent; }
  .close:hover, .review:hover { color: var(--ink); background: var(--hover); }
  .recommendation { margin-block: .6rem 1rem; }
  h3 { font-size: 1.12rem; font-weight: 675; overflow-wrap: anywhere; }
  .problem-meta { display: flex; align-items: baseline; gap: .55rem; margin-top: .25rem; color: var(--muted); font-size: .82rem; }
  .recommendation .button { margin-top: .8rem; }
  .worked, .review { display: inline-flex; align-items: center; min-height: 44px; padding: .25rem .55rem; font-size: .9rem; }
  .worked { color: var(--link); text-underline-offset: .2em; }
  .review { margin-block-start: .35rem; margin-inline-start: -.55rem; border: 0; border-radius: .35rem; color: var(--muted); background: transparent; }
  .confetti { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .award { animation: arrive .28s cubic-bezier(.22,.7,.3,1) both; }
    .confetti { display: block; position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
    .confetti i { position: absolute; left: var(--x); top: var(--y); width: .35rem; height: .65rem; border-radius: 1px; background: var(--accent); animation: burst var(--time) var(--delay) both; }
    .confetti i:nth-child(3n) { background: var(--sage); }
    .confetti i:nth-child(3n + 1) { background: var(--blue); }
    .confetti i:nth-child(2n) { height: .35rem; border-radius: 50%; }
    @keyframes arrive { from { opacity: 0; transform: translateY(.6rem) scale(.96); } to { opacity: 1; transform: none; } }
    @keyframes burst {
      0% { opacity: 0; transform: translate(0, 0) rotate(0deg); animation-timing-function: ease-out; }
      5% { opacity: .88; }
      48% { opacity: .94; transform: translate(var(--peak-x), var(--peak-y)) rotate(var(--spin)); animation-timing-function: ease-in; }
      100% { opacity: 0; transform: translate(var(--end-x), var(--end-y)) rotate(calc(var(--spin) * 1.8)); }
    }
  }
</style>
