<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import X from '@lucide/svelte/icons/x';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { getFocus } from '#lib/focus/context.svelte.ts';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { questionTrack } from '#lib/curriculum/index.js';
  import { chooseNextExercise, stepReturn, type PracticeChoice } from '#lib/curriculum/next-exercise.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { progressOverview } from '#lib/progress/overview.js';
  import { writtenPractice } from '#lib/progress/written.svelte.js';
  import { trophyCase } from '#lib/progress/trophies.js';
  import { celebrateTouch, hapticTap } from '#lib/progress/award-haptics.js';
  import Trophy from './Trophy.svelte';
  import MilestoneBurst from './MilestoneBurst.svelte';
  import type { MilestoneKind } from './milestone-effects.js';
  import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import { blindTitle, checkLabel } from '#lib/curriculum/check-mode.js';
  import { progressAccountHeader, type PracticeAttempt } from '#lib/progress/model.ts';
  import type { QualityStatus } from '#lib/progress/quality.ts';
  import AwardMedal from '#lib/components/AwardMedal.svelte';
  import SolveBadge from '#lib/components/SolveBadge.svelte';
  import { solveMilestones } from '#lib/progress/solve-milestones.js';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import QualityGem from '#lib/components/QualityGem.svelte';
  import GemBurst from '#lib/components/GemBurst.svelte';
  import LearnerReviewLink from '#lib/components/quality/LearnerReviewLink.svelte';
  import { playAwardSound } from '#lib/progress/award-audio.js';
  import RelatedText, { type TextProblemLink } from './workbench/RelatedText.svelte';

  let { attempt, relatedText, autoOpen, onClose, onResults, onImprove }: {
    attempt: PracticeAttempt | null;
    relatedText: TextProblemLink[];
    autoOpen: boolean;
    onClose: () => void;
    onResults: () => void;
    onImprove: () => void;
  } = $props();
  const practice = getProgress();
  const studyScreen = getStudyScreen();
  const focus = getFocus();
  const titleId = $props.id();
  let dialog: HTMLDialogElement;
  let titleElement: HTMLHeadingElement;
  let qualitySlot = $state<HTMLDivElement>();
  let lastOpened: string | undefined;
  let lastXpAward: string | undefined;
  let burst = $state<{ id: string; kind: MilestoneKind }>();
  let lastGemAward: string | undefined;
  let screen = $state<'receipt' | 'next'>('receipt');
  let nextStep = $state.raw<PracticeChoice>();
  let requested = $state(false);
  const visibleScreen = $derived(requested && attempt?.passed && studyScreen.allowed && !focus.paused ? screen : null);
  let receipt = $state.raw<{ key: string; result: QualityStatus }>();
  let gemBurst = $state<{ x: number; y: number; gems: 1 | 2 | 3 }>();
  const account = $derived(page.data.user?.id);
  const receiptKey = $derived(account && attempt?.passed ? account + '/' + attempt.attemptId : undefined);
  const quality = $derived<QualityStatus>(receipt && receipt.key === receiptKey ? receipt.result : { status: 'pending' });
  const xp = $derived(practice.lastSubmission?.attemptId === attempt?.attemptId ? practice.lastSubmissionXp : null);
  const reward = $derived(screen === 'receipt' && xp?.status === 'earned' ? xp.reward : null);
  const unlocked = $derived(reward && attempt && practice.progressReady
    ? solveMilestones(practice.progress).flatMap(group => group.badges
      .filter(badge => badge.attemptId === attempt?.attemptId)
      .map(badge => ({ ...badge, kind: group.kind }))) : []);
  const writing = writtenPractice(() => page.data.writtenResults, () => account);
  const overview = $derived(reward && practice.progressReady
    ? progressOverview(practice.progress, practice.now, [], writing.rows) : undefined);
  const trophies = $derived(overview && attempt ? trophyCase(practice.progress, overview, writing.rows)
    .filter(trophy => trophy.receipt?.attemptId === attempt?.attemptId).reverse() : []);
  // Show the strongest evidence earned by this submission, not the topic's historical high.
  const credit = $derived.by(() => {
    if (!reward || !attempt || !overview) return;
    const id = attempt.attemptId;
    const topics = overview.tracks.flatMap(track => track.skills);
    const matches = topics.flatMap(topic => topic.techniques.flatMap(technique => {
      const item = technique.evidence.find(entry => entry.attemptId === id);
      if (!item || item.kind === 'attempt') return [];
      const label = { transfer: 'Used again', check: 'On my own', practice: 'Practised', step: 'Stepping stone solved' }[item.kind];
      return [{ label, kind: item.kind, title: item.kind === 'step' ? topic.title : technique.title,
        href: curriculumTopicHref(topic.id) + '#technique-' + technique.id }];
    }));
    const order = ['transfer', 'check', 'practice', 'step'];
    return matches.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
  });
  const title = $derived(screen === 'next' ? 'Up next' : reward?.milestone === 'bonus' ? 'Daily bonus earned'
    : reward?.milestone === 'streak' ? `${reward.dailyStreak}-day streak!`
    : reward ? 'Problem solved!' : 'Submission accepted');
  function nextLabel(choice: PracticeChoice) {
    if (choice.returnLabel) return choice.returnLabel;
    if (choice.kind === 'repair') return 'Revisit an earlier topic';
    if (choice.kind === 'application') return 'Open problem';
    return 'Start ' + checkLabel(choice.question.id, choice.kind).toLowerCase();
  }

  function selectNextStep(submitted: PracticeAttempt) {
    nextStep = stepReturn(account, practice.progress, new Date(), submitted, practice.recommendation?.basedOnTextAt)
      ?? chooseNextExercise(practice.progress, practice.recommendation, submitted, practice.now);
  }

  function show(submitted: PracticeAttempt, view: typeof screen) {
    screen = view;
    if (view === 'next') selectNextStep(submitted);
    requested = true;
  }

  export function showReceipt() {
    if (attempt?.passed) show(attempt, 'receipt');
  }

  // A native modal escapes its inert ancestor. Keep the current receipt or next
  // step requested during an interruption, including a submit that just finished.
  $effect(() => {
    if (!visibleScreen) {
      if (dialog.open) dialog.close();
      gemBurst = undefined;
      return;
    }
    if (!dialog.open) dialog.showModal();
    titleElement.focus({ preventScroll: true });
  });

  function closed() {
    // A close event can arrive after the dialog has already reopened.
    if (!visibleScreen || dialog.open) return;
    requested = false;
    onClose();
  }

  $effect(() => {
    if (!requested || !account || !attempt || !receiptKey || untrack(() => quality.status === 'rated')) return;
    const key = receiptKey;
    const controller = new AbortController();
    const endpoint = resolve('/api/quality') + '?' + new URLSearchParams({ attempt: attempt.attemptId });
    const headers = { [progressAccountHeader]: account };
    const started = Date.now();
    let timer: number;
    receipt = undefined;
    async function check() {
      try {
        const response = await fetch(endpoint, { headers, signal: controller.signal });
        if ([400, 401, 404, 409].includes(response.status)) {
          if (!controller.signal.aborted) receipt = { key, result: { status: 'unavailable' } };
          return;
        }
        if (response.ok) {
          const result: QualityStatus = await response.json();
          if (controller.signal.aborted) return;
          if (result.status !== 'pending') {
            receipt = { key, result };
            if (result.status === 'rated') void practice.refreshProgress();
            return;
          }
        }
      } catch { /* Retry while the submission syncs or the review is running. */ }
      if (controller.signal.aborted) return;
      // The short grade often lands during the celebration. Back off for longer reviews and offline sync.
      const elapsed = Date.now() - started;
      if (elapsed >= 115_000) receipt = { key, result: { status: 'unavailable' } };
      else timer = window.setTimeout(check, elapsed < 8_000 ? 1_000 : elapsed < 20_000 ? 2_500 : 6_000);
    }
    void check();
    return () => { controller.abort(); window.clearTimeout(timer); };
  });

  $effect(() => {
    if (visibleScreen !== 'receipt' || !reward) {
      burst = undefined;
      return;
    }
    if (lastXpAward === reward.id || !practice.progressReady) return;
    lastXpAward = reward.id;
    const kind = trophies.length ? 'trophy' : unlocked.at(0)?.kind ?? reward.milestone;
    burst = { id: reward.id, kind };
    celebrateTouch(trophies.length ? 'trophy' : kind === 'solve' ? 'solve' : 'badge');
    playAwardSound('xp');
  });

  $effect(() => {
    if (visibleScreen !== 'receipt' || !receiptKey || quality.status !== 'rated' || !quality.earned
      || lastGemAward === receiptKey || !qualitySlot) return;
    lastGemAward = receiptKey;
    const slot = qualitySlot.getBoundingClientRect();
    gemBurst = { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2, gems: quality.gems };
    celebrateTouch('gem');
    playAwardSound('gem');
  });

  $effect(() => {
    if (!attempt?.passed) {
      requested = false;
      return;
    }
    const submitted = attempt;
    if (lastOpened === submitted.attemptId) return;
    lastOpened = submitted.attemptId;
    untrack(() => { if (autoOpen) show(submitted, 'receipt'); });
  });
</script>

<dialog bind:this={dialog} aria-labelledby={titleId} data-milestone={reward?.milestone} onclose={closed}>
  {#if burst && visibleScreen === 'receipt'}
    {#key burst.id}<MilestoneBurst kind={burst.kind} seed={burst.id} />{/key}
  {/if}
  <div class="card" class:award={screen === 'receipt'} class:trophy={!!trophies.length}>
    <button type="button" class="close" aria-label={reward ? 'Dismiss award' : screen === 'receipt' ? 'Close submission details' : 'Close next steps'}
      onclick={() => dialog.close()}><X size={19} aria-hidden="true" /></button>
    {#if screen === 'receipt'}
      <div class="receipt-medal" class:collection={(trophies.length || unlocked.length) > 1}>
        {#if trophies.length}
          <div class="pins" style:--columns={trophies.length === 4 ? 2 : Math.min(3, trophies.length)}>
            {#each trophies as trophy, i (trophy.id)}
              <a href={resolve('/progress') + '?trophy=' + trophy.id + '#trophies'}>
                <Trophy id={trophy.art} size={trophies.length > 3 ? 58 : trophies.length === 3 ? 74 : 112}
                  animate={visibleScreen === 'receipt' && i < 2} reveal />
                <span>{trophy.title}</span>
              </a>
            {/each}
          </div>
        {/if}
        {#if unlocked.length}
          <div class="pins" class:compact={!!trophies.length} class:inline={trophies.length > 0 && unlocked.length <= 2}
            style:--columns={unlocked.length === 4 ? 2 : Math.min(3, unlocked.length)}>
            {#each unlocked as badge (badge.kind)}
              <a href={resolve('/progress') + '?badge=' + badge.kind + '&tier=' + badge.tier + '#solve-badges'}>
                <SolveBadge kind={badge.kind} tier={badge.tier} earned size={trophies.length ? 30 : unlocked.length === 1 ? 99 : 76} />
                <span>{badge.title}</span>
              </a>
            {/each}
          </div>
        {:else if !trophies.length && reward}<AwardMedal milestone={reward.milestone} size={138} />
        {:else if !trophies.length}<CircleCheck size={54} strokeWidth={1.6} aria-hidden="true" />{/if}
      </div>
    {/if}
    <h2 id={titleId} tabindex="-1" bind:this={titleElement}>{title}</h2>
    {#if screen === 'receipt'}
      <div class="xp-receipt" role="status">
        {#if reward}
          <p class="earned">{reward.milestone === 'bonus' ? '+2 XP' : '+1 XP'}</p>
          {#if credit}
            <p class="credit"><strong>{credit.label}</strong> · <a href={credit.href}>{credit.title}</a></p>
          {:else}
            <p>{reward.milestone === 'bonus' ? 'Daily bonus included.' : 'First solve'}</p>
          {/if}
        {:else if xp?.status === 'repeat'}
          <p class="earned repeat">0 new XP</p>
          <p>You already earned XP for this problem.</p>
        {:else if practice.syncStatus === 'offline' || practice.activityStatus === 'unavailable'}
          <p>XP will update when progress syncs.</p>
        {:else}
          <LoadingStatus label="Checking XP…" compact />
        {/if}
      </div>
    {/if}
    {#if screen === 'receipt' && account && attempt?.passed}
      <div class="quality-slot" bind:this={qualitySlot}>
        {#if quality.status === 'pending'}
          <LoadingStatus label="Checking solution quality…" compact />
        {:else if quality.status === 'rated'}
          {#if quality.gems < 3}
            <button type="button" class="quality" onclick={() => { dialog.close(); onImprove(); }}>
              <QualityGem artwork={quality.gems} size={56} /><span><strong>{quality.gems} / 3 Quality Gems</strong><small>Ask about current draft</small></span>
            </button>
          {:else}
            <a class="quality" href={resolve('/progress') + '#quality-gems'}>
              <QualityGem artwork={3} size={56} /><span><strong>3 / 3 Quality Gems</strong><small>View Progress</small></span>
            </a>
          {/if}
        {:else}
          <p class="quality-unavailable" role="status">Gem score unavailable.</p>
        {/if}
      </div>
      <LearnerReviewLink questionId={attempt.questionId} attemptId={attempt.attemptId} />
    {/if}
    {#if screen === 'receipt'}
      <button type="button" class="button primary continue" use:hapticTap onclick={() => { if (attempt) show(attempt, 'next'); }}>Continue <ArrowRight size={16} aria-hidden="true" /></button>
    {:else}
      {#if nextStep}
        {@const blind = nextStep.kind === 'check' || nextStep.kind === 'transfer'}
        {@const heading = blind ? blindTitle(nextStep.question) : nextStep.question.title}
        <div class="recommendation">
          <h3>{heading}</h3>
          <div class="problem-meta">
            {#if nextStep.kind === 'application'}<span>Q{questionTrack(nextStep.question)}</span>{/if}
            <span><DifficultyLabel rating={codingDifficultyRating(nextStep.question.id)} /></span>
          </div>
          <a class="button primary" href={nextStep.href} aria-label={nextLabel(nextStep) + ' · ' + heading}>
            {nextLabel(nextStep)} <ArrowRight size={16} aria-hidden="true" />
          </a>
          {#if !blind && nextStep.workedExampleHref}<a class="worked" href={nextStep.workedExampleHref}>Read the topic guide</a>{/if}
        </div>
      {:else}
        <a class="button primary" href={resolve('/curriculum')}>Browse curriculum <ArrowRight size={16} aria-hidden="true" /></a>
      {/if}
      {#if relatedText.length}<RelatedText items={relatedText} afterSolve />{/if}
      <button type="button" class="review" onclick={() => { onResults(); dialog.close(); }}>Back to test results</button>
    {/if}
  </div>
  {#if gemBurst}<GemBurst {...gemBurst} />{/if}
</dialog>

<style>
  dialog { --aura: var(--blue); position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 1rem; border: 0; background: transparent; color: var(--ink); }
  dialog[open] { display: grid; place-items: center; }
  dialog::backdrop { background: #11171c99; }
  dialog[data-milestone='streak'] { --aura: var(--sage); }
  dialog[data-milestone='bonus'] { --aura: var(--accent); }
  .card { position: relative; width: min(100%, 25rem); max-height: calc(100dvh - 2rem); overflow: auto; padding: 1.5rem; border: 1px solid var(--line); border-radius: .9rem; background: var(--panel); box-shadow: var(--shadow); }
  .card.award { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; width: min(100%, 20rem); text-align: center; border-color: color-mix(in srgb, var(--aura) 52%, var(--line)); background: radial-gradient(ellipse at 50% 29%, color-mix(in srgb, var(--aura) 22%, var(--panel)), var(--panel) 77%); box-shadow: 0 0 5rem color-mix(in srgb, var(--aura) 25%, transparent), var(--shadow); }
  .card.trophy { --aura: var(--amber); }
  h2 { max-width: calc(100% - 1.8rem); font-size: clamp(1.6rem, 6vw, 2rem); }
  h2:focus { outline: none; }
  .award h2 { display: grid; align-items: center; min-block-size: 1.45em; margin-top: .25rem; max-inline-size: 100%; font-size: min(7vw, 1.7rem); line-height: 1.1; }
  .award h2, .xp-receipt, .quality-slot { justify-self: stretch; }
  .receipt-medal { display: grid; grid-template-columns: minmax(0, 1fr); width: 100%; min-width: 0; place-items: center; min-height: 8.625rem; color: var(--sage); gap: .45rem; }
  .collection { padding-top: 1.65rem; }
  .pins { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: .5rem .25rem; width: 100%; }
  .pins a { flex: 0 1 calc((100% - .5rem) / var(--columns)); display: flex; flex-direction: column; align-items: center; min-height: 44px; min-width: 0; gap: .25rem; color: var(--link); font-size: .85rem; font-weight: 650; line-height: 1.25; text-underline-offset: .16em; text-wrap: balance; overflow-wrap: anywhere; }
  .pins a:only-child { flex-basis: auto; }
  .pins a :global(svg) { max-width: 100%; height: auto; }
  .pins.compact { align-items: center; }
  .compact a { font-size: .8rem; }
  .pins.inline a { flex-direction: row; justify-content: center; }
  .compact a :global(svg) { flex: none; }
  @media (prefers-reduced-motion: no-preference) {
    .pins { animation: pin-in .44s cubic-bezier(.18,.96,.43,1.4) both; }
    @keyframes pin-in { from { opacity: 0; transform: scale(.63) rotate(-8deg); } }
  }
  .credit strong { color: var(--ink); }
  .credit a { color: var(--link); text-underline-offset: .16em; }
  .xp-receipt { display: grid; min-block-size: 4.8rem; justify-items: center; align-content: center; margin-top: .18rem; }
  .xp-receipt p:not(.earned) { color: var(--muted); font-size: .82rem; line-height: 1.35; }
  .earned { margin-top: .2rem; color: var(--sage); font-size: 1.05rem; font-weight: 650; }
  .earned.repeat { color: var(--ink); }
  .continue { margin-top: .9rem; }
  .quality-slot { display: grid; place-items: center; min-block-size: 4.2rem; margin-top: .45rem; }
  @media (max-height: 38rem) {
    .card.award { padding-block-end: .8rem; }
    .xp-receipt { min-block-size: 4rem; }
    .continue { margin-top: .45rem; }
    .quality-slot { margin-top: .15rem; }
  }
  .quality { display: inline-flex; align-items: center; gap: .45rem; padding: .25rem .65rem .25rem .35rem; min-height: 44px; border: 1px solid var(--line); border-radius: .4rem; color: var(--link); background: var(--panel); text-align: start; text-decoration: none; }
  .quality:hover { background: var(--hover); }
  .quality span { display: grid; gap: .08rem; }
  .quality strong, .quality small, .quality-unavailable { font-size: .82rem; }
  .quality small, .quality-unavailable { color: var(--muted); }
  .close { position: absolute; z-index: 2; inset-inline-end: .35rem; inset-block-start: .35rem; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; color: var(--muted); background: transparent; }
  .close:hover, .review:hover { color: var(--ink); background: var(--hover); }
  .recommendation { margin-block: .6rem 1rem; }
  h3 { font-size: 1.12rem; font-weight: 675; overflow-wrap: anywhere; }
  .problem-meta { display: flex; align-items: baseline; gap: .55rem; margin-top: .25rem; color: var(--muted); font-size: .82rem; }
  .recommendation .button { margin-top: .8rem; }
  .worked, .review { display: inline-flex; align-items: center; min-height: 44px; padding: .25rem .55rem; font-size: .9rem; }
  .worked { color: var(--link); text-underline-offset: .2em; }
  .review { margin-block-start: .35rem; margin-inline-start: -.55rem; border: 0; border-radius: .35rem; color: var(--muted); background: transparent; }
  @media (prefers-reduced-motion: no-preference) {
    .award { animation: arrive .28s cubic-bezier(.22,.7,.3,1) both; }
    @keyframes arrive { from { opacity: 0; transform: translateY(.6rem) scale(.96); } to { opacity: 1; transform: none; } }
  }
</style>
