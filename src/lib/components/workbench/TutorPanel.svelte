<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { guardReload } from '#lib/release.js';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import CornerDownRight from '@lucide/svelte/icons/corner-down-right';
  import Gem from '@lucide/svelte/icons/gem';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import Terminal from '@lucide/svelte/icons/terminal';
  import type { Conversation, RunContext, Turn } from '#lib/tutor/context.svelte.ts';
  import type { TutorAction, TutorStatus } from '#lib/tutor/protocol.ts';
  import AskDictation from './AskDictation.svelte';
  import LearnerReviewLink from '../quality/LearnerReviewLink.svelte';

  type Availability = TutorStatus['status'] | 'idle' | 'loading' | 'error' | 'paper-active' | 'account-changed';
  let { active, availability, errorMessage, thread, busy, retryDisabled, isExercise, canReviewQuality, reviewing, canHint, suggestion, suggestionAction, run, signInHref, prepareSignIn,
    fullReview, onOpenReview, onSend, onRetry, onReconnect, onDraft, hasEarlier, loadingEarlier, onEarlier }: {
    active: boolean;
    availability: Availability;
    errorMessage: string;
    thread: Conversation;
    busy: boolean;
    retryDisabled: boolean;
    isExercise: boolean;
    canReviewQuality: boolean;
    reviewing: boolean;
    fullReview?: { questionId: string; attemptId: string; exact?: { attemptId: string; code: string }; current: boolean };
    onOpenReview: () => void;
    canHint: boolean;
    suggestion: string;
    suggestionAction: TutorAction;
    run: RunContext | null;
    signInHref: string;
    prepareSignIn: () => void;
    onSend: (action: TutorAction, text?: string, fromComposer?: boolean) => void;
    onRetry: (id: string) => void;
    onReconnect: () => void;
    onDraft: (value: string) => void;
    hasEarlier: boolean;
    loadingEarlier: boolean;
    onEarlier: () => void;
  } = $props();

  let transcript = $state<HTMLDivElement>();
  let composer = $state<HTMLTextAreaElement>();
  let signIn = $state<HTMLAnchorElement>();
  let Reply = $state<typeof import('./AskReply.svelte').default>();
  let recording = $state(false);
  onMount(() => guardReload({ blocked: () => recording ? 'Finish dictation first.' : undefined }));
  let voicePreview = $state('');
  const visibleDraft = $derived(recording ? appendTranscript(thread.draft, voicePreview) : thread.draft);
  const hasHint = $derived(thread.turns.some((turn) => turn.request.action === 'hint' && turn.status === 'answered'));
  const showSuggestion = $derived(!thread.turns.length && !run && !reviewing);
  const showQualityShortcut = $derived(canReviewQuality && (!showSuggestion || suggestionAction !== 'quality'));
  let lastAvailability: Availability | undefined;
  let lastScroll: { thread: Conversation; first?: string; last?: string; status?: string; notice?: string; reply?: string; reasoning?: string; renderer: boolean } | undefined;
  let following = true;
  let lastScrollTop = 0;

  $effect(() => {
    if (active && !Reply) void import('./AskReply.svelte').then((module) => { Reply = module.default; }).catch(() => {});
  });

  $effect(() => {
    if (active && lastAvailability === 'ready' && availability === 'sign-in-required') signIn?.focus({ preventScroll: true });
    lastAvailability = availability;
  });

  function moveTranscript(area: HTMLDivElement, position: number) {
    area.scrollTop = position;
    lastScrollTop = area.scrollTop;
  }

  function transcriptScroll(event: Event & { currentTarget: HTMLDivElement }) {
    const area = event.currentTarget;
    if (area.scrollTop === lastScrollTop) return;
    lastScrollTop = area.scrollTop;
    following = area.scrollHeight - area.scrollTop - area.clientHeight < 90;
  }

  // Measure the old row before a fetched page is prepended. Keep that row at the same screen position.
  $effect.pre(() => {
    const area = transcript;
    if (!active || availability !== 'ready' || !area) { lastScroll = undefined; return; }
    const first = thread.turns[0]?.id;
    const newest = thread.turns.at(-1);
    const current = { thread, first, last: newest?.id, status: newest?.status, notice: newest && turnNotice(newest), reply: newest?.reply,
      reasoning: newest?.reasoning?.join('\n\n'), renderer: !!Reply };
    const prior = lastScroll;
    lastScroll = current;
    const sameThread = prior?.thread === current.thread;
    if (!sameThread) following = true;
    const previousFirst = sameThread && prior.first !== first && prior.last === current.last && prior.first
      ? area.querySelector<HTMLElement>(`[data-turn="${CSS.escape(prior.first)}"]`) : null;
    if (previousFirst) {
      const top = previousFirst.getBoundingClientRect().top;
      void tick().then(() => {
        if (previousFirst.isConnected && area === transcript) moveTranscript(area, area.scrollTop + previousFirst.getBoundingClientRect().top - top);
      });
    } else {
      const follow = !sameThread || (following && (prior.last !== current.last || prior.status !== current.status || prior.notice !== current.notice ||
        prior.reply !== current.reply || prior.reasoning !== current.reasoning || prior.renderer !== current.renderer));
      if (follow) void tick().then(() => { if (area === transcript && active && following) moveTranscript(area, area.scrollHeight); });
    }
  });

  function turnNotice(turn: Turn) {
    if (turn.interrupted) return 'Connection interrupted.';
    if (turn.status === 'failed') return turn.error || 'Reply interrupted.';
    if (turn.status !== 'pending') return '';
    if (turn.phase === 'thinking') return 'Thinking…';
    if (!turn.phase || turn.phase === 'connecting') return 'Connecting…';
    return '';
  }

  function appendTranscript(draft: string, text: string) {
    if (!text.trim()) return draft;
    const separator = draft && !/\s$/u.test(draft) ? ' ' : '';
    return (draft + separator + text.trim()).slice(0, 2000);
  }

  function send(action: TutorAction, text?: string, fromComposer = false) {
    if (busy || recording || availability !== 'ready' || thread.closed) return;
    lastScroll = undefined;
    onSend(action, text, fromComposer);
  }

  function sendDraft() {
    const text = thread.draft.trim();
    if (!text || recording) return;
    send('ask', text, true);
    composer?.focus({ preventScroll: true });
  }

  function composerKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) sendDraft();
  }
</script>

<div class="questions">
  {#if run && availability !== 'ready'}<div class="attached"><Terminal size={15} aria-hidden="true" /><span>{run.label}</span></div>{/if}
  {#if availability !== 'ready'}
    <div class="availability">
      {#if availability === 'sign-in-required'}
        <a class="login" href={signInHref} onclick={prepareSignIn} data-sveltekit-reload data-sveltekit-preload-data="false" bind:this={signIn}>Continue with Google</a>
      {:else if availability === 'idle' || availability === 'loading'}
        <p role="status">Connecting…</p>
      {:else if availability === 'account-changed'}
        <p role="status">Your Google account has changed.</p><button type="button" onclick={() => location.reload()}>Refresh</button>
      {:else if availability === 'paper-active'}
        <p role="status">Ask opens after you finish your paper.</p>
      {:else if availability === 'error'}
        <p role="status">{errorMessage || 'Could not connect.'}</p><button type="button" onclick={onReconnect}>Try again</button>
      {:else}<p role="status">Unavailable right now.</p>{/if}
    </div>
  {:else}
    <div class="transcript" role="log" aria-label="Conversation" bind:this={transcript} onscroll={transcriptScroll}>
      {#if hasEarlier || loadingEarlier}
        <button type="button" class="earlier" aria-disabled={loadingEarlier} onclick={() => { if (!loadingEarlier) onEarlier(); }}>
          {loadingEarlier ? 'Loading…' : 'Earlier messages'}
        </button>
      {/if}
      {#if showSuggestion}
        <button class="suggestion" type="button" disabled={busy || recording} title={suggestionAction === 'quality' ? 'Review the current draft' : undefined} onclick={() => send(suggestionAction, suggestion)}>
          {#if suggestionAction === 'quality'}<Gem size={15} aria-hidden="true" />{:else}<CornerDownRight size={14} aria-hidden="true" />{/if}{suggestion}
        </button>
      {/if}
      {#each thread.turns as turn (turn.id)}
        {@const notice = turnNotice(turn)}
        {@const interrupted = turn.status === 'failed' || turn.interrupted}
        <!-- The final practice action is validated separately, even while Markdown is loading. -->
        {@const reply = isExercise ? turn.reply.replace(/(?:^|\r?\n\r?\n)\[Try [^\r\n]*(?:\r?\n)*$/u, '') : turn.reply}
        <div data-turn={turn.id}>
          {#if turn.contextLabel && !isExercise}<small class="turn-context">{turn.contextLabel}</small>{/if}
          {#if turn.caseLabel && turn.request.runOutput}
            <details class="run-attachment">
              <summary>Run result attached · {turn.caseLabel}</summary>
              <pre>{turn.request.runOutput}</pre>
            </details>
          {:else if turn.caseLabel}
            <p class="attached in-thread"><Terminal size={15} aria-hidden="true" />{turn.caseLabel}</p>
          {:else if turn.request.text}
            <p class="message student"><span class="sr-only">You: </span>{turn.request.text}</p>
          {:else if turn.request.action === 'hint'}
            <p class="message student"><span class="sr-only">You: </span>Get a hint</p>
          {/if}
          {#if turn.notice}
            <div class="conduct-notice">
              <strong>{turn.notice === 'warning' ? 'Warning' : 'Conversation ended'}</strong>
              <p>{turn.reply}</p>
            </div>
          {:else if Reply}
            <Reply {turn} {reply} />
          {:else if reply}
            <p class="message" aria-busy={turn.status === 'pending' && !turn.interrupted}><span class="sr-only">Reply: </span>{reply}</p>
          {/if}
          {#if fullReview && turn.status === 'answered' && !turn.notice && !turn.request.reviewContext &&
            turn.request.questionId === fullReview.questionId && (turn.qualityReview || turn.request.action === 'quality')}
            {@const match = fullReview.exact && fullReview.exact.code === turn.request.code ? fullReview.exact : undefined}
            <div class="review-link">
              <LearnerReviewLink full questionId={fullReview.questionId} attemptId={match?.attemptId ?? fullReview.attemptId}
                onOpen={onOpenReview} />
              {#if !match || !fullReview.current}<span>For your accepted solution</span>{/if}
            </div>
          {/if}
          <div class="notice" class:error={interrupted} class:sr-only={!notice}>
            <p role="status">{notice}</p>
            {#if interrupted}
              <button type="button" disabled={thread.closed || retryDisabled || recording || (busy && !turn.interrupted)} onclick={() => onRetry(turn.id)}>Retry</button>
            {/if}
          </div>
        </div>
      {/each}
      {#if errorMessage}<div class="error"><p role="status">{errorMessage}</p><button type="button" onclick={onReconnect}>Try again</button></div>{/if}
    </div>
    {#if !thread.closed}
      <form class="composer" onsubmit={(e) => { e.preventDefault(); sendDraft(); }}>
        {#if canHint || showQualityShortcut || reviewing}
          <div class="prompts">
            {#if reviewing}<button type="button" class="hint" onclick={() => send('ask', suggestion)} disabled={busy || recording}><CornerDownRight size={15} aria-hidden="true" />{suggestion}</button>{/if}
            {#if canHint}<button type="button" class="hint" onclick={() => send('hint')} disabled={busy || recording}><Lightbulb size={15} aria-hidden="true" />{hasHint ? 'Another hint' : 'Get a hint'}</button>{/if}
            {#if showQualityShortcut}<button type="button" class="hint" title="Review the current draft" onclick={() => send('quality')} disabled={busy || recording}><Gem size={15} aria-hidden="true" />Quick review</button>{/if}
          </div>
        {/if}
        <div class="field">
          <textarea rows="1" aria-label="Ask a question" placeholder={reviewing ? 'Ask about this review…' : 'Ask or share feedback…'} bind:this={composer} value={visibleDraft} readonly={recording}
            oninput={(e) => onDraft(e.currentTarget.value)} maxlength="2000" onkeydown={composerKey}></textarea>
          {#key thread}
            {@const destination = thread}
            <AskDictation disabled={!active || thread.draft.length >= 2000} bind:recording
              onPreview={(text) => { if (destination === thread) voicePreview = text; }}
              onTranscript={(text) => {
                if (active && availability === 'ready' && destination === thread) onDraft(appendTranscript(destination.draft, text));
              }} />
          {/key}
          <button type="submit" class="send" aria-label="Send" disabled={busy || recording || !thread.draft.trim()}><ArrowUp size={18} aria-hidden="true" /></button>
        </div>
      </form>
    {/if}
  {/if}
</div>

<style>
  .questions { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  .attached { display: flex; gap: .4rem; align-items: center; color: var(--editor-error); background: var(--editor-error-bg); font: 500 .76rem/1.4 var(--mono); padding: .52rem .95rem; }
  .in-thread { width: fit-content; max-width: 100%; margin: 0 0 .72rem; padding: .35rem .55rem; border-radius: .35rem; }
  .run-attachment { width: fit-content; max-width: 100%; margin: 0 0 .72rem; padding: .35rem .55rem; border: 1px solid var(--line); border-radius: .35rem; color: var(--muted); background: var(--panel); font-size: .8rem; }
  .run-attachment summary { cursor: pointer; }
  .run-attachment pre { margin: .4rem 0 .1rem; color: var(--ink); font: .78rem/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
  .transcript { flex: 1; min-block-size: 0; overflow: auto; overflow-anchor: none; overscroll-behavior: contain; padding: .8rem var(--ask-content-gutter, .85rem); scrollbar-color: var(--line) transparent; }
  .message { width: fit-content; max-width: 94%; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 .72rem; font-size: .91rem; line-height: 1.48; }
  .message.student { margin-inline-start: auto; padding: .45rem .65rem; border-radius: .6rem .6rem .15rem .6rem; background: var(--sage-soft); }
  .turn-context { display: block; margin: .2rem 0 .3rem; text-align: end; color: var(--muted); font-size: .74rem; }
  .earlier { display: block; margin: 0 auto .8rem; color: var(--muted); }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .notice, .error, .availability { font-size: .88rem; color: var(--muted); }
  .notice { margin-block-end: .72rem; }
  .review-link { display: grid; justify-items: start; margin-block: -.45rem .85rem; }
  .review-link span { font-size: .8rem; color: var(--muted); }
  .notice p { margin: 0; }
  .conduct-notice { margin-block-end: .75rem; padding: .48rem .66rem; border-inline-start: 3px solid var(--editor-error); border-radius: .25rem; color: var(--editor-error); background: var(--editor-error-bg); font-size: .88rem; line-height: 1.45; }
  .conduct-notice p { margin: .12rem 0 0; }
  .error { display: flex; align-items: center; justify-content: flex-start; gap: .5rem; margin-block-end: .72rem; color: var(--editor-error); }
  .availability { padding: .9rem; }
  button, .login { display: inline-flex; gap: .4rem; align-items: center; justify-content: center; border: 1px solid var(--line); border-radius: .38rem; min-height: 35px; padding: .4rem .65rem; color: var(--ink); background: var(--panel); font: inherit; font-size: .82rem; cursor: pointer; }
  .suggestion { text-align: left; color: var(--muted); }
  button:hover:not(:disabled) { background: var(--hover); }
  .login { background: var(--accent); color: var(--on-accent); text-decoration: none; font-weight: 640; }
  .composer { display: grid; justify-items: start; gap: .45rem; padding: .68rem var(--ask-content-gutter, .8rem) .75rem; border-top: 1px solid var(--line); }
  .prompts { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; }
  .hint { border: 0; color: var(--sage); padding: 0 .2rem; min-height: 30px; }
  .field { width: 100%; display: flex; align-items: flex-end; gap: .2rem; padding: .22rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--paper); }
  .field:focus-within { border-color: var(--link); }
  textarea { resize: none; field-sizing: content; flex: 1; width: 0; min-height: 35px; max-height: 8rem; line-height: 1.4; border: 0; background: transparent; padding: .35rem .4rem; color: var(--ink); font: inherit; font-size: 1rem; }
  textarea:focus-visible { outline: 0; }
  textarea::placeholder { color: var(--muted); }
  .send { flex: none; width: 34px; height: 34px; border: 0; background: var(--sage-soft); color: var(--sage); }
  button:disabled { cursor: default; opacity: .5; }
  @media (any-pointer: coarse) { button, .hint, .send, .login { min-height: 44px; } .send { width: 44px; } }
</style>
