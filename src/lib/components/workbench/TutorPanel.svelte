<script lang="ts">
  import { tick } from 'svelte';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import CornerDownRight from '@lucide/svelte/icons/corner-down-right';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import Terminal from '@lucide/svelte/icons/terminal';
  import type { Conversation, RunContext } from '#lib/tutor/context.svelte.ts';
  import type { TutorStatus } from '#lib/tutor/protocol.ts';

  type Availability = TutorStatus['status'] | 'idle' | 'loading' | 'error' | 'paper-active' | 'account-changed';
  let { active, availability, errorMessage, thread, busy, isExercise, suggestion, run, signInHref, prepareSignIn,
    onSend, onRetry, onReconnect, onDraft, hasEarlier, loadingEarlier, onEarlier }: {
    active: boolean;
    availability: Availability;
    errorMessage: string;
    thread: Conversation;
    busy: boolean;
    isExercise: boolean;
    suggestion: string;
    run: RunContext | null;
    signInHref: string;
    prepareSignIn: () => void;
    onSend: (action: 'ask' | 'hint', text?: string, fromComposer?: boolean) => void;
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
  const hasHint = $derived(thread.turns.some((turn) => turn.request.action === 'hint' && turn.status === 'answered'));
  let lastAvailability: Availability | undefined;
  let lastScroll: { thread: Conversation; first?: string; last?: string; status?: string; reply?: string } | undefined;

  $effect(() => {
    if (active && lastAvailability === 'ready' && availability === 'sign-in-required') signIn?.focus({ preventScroll: true });
    lastAvailability = availability;
  });

  // Measure the old row before a fetched page is prepended. Keep that row at the same screen position.
  $effect.pre(() => {
    const area = transcript;
    if (!active || availability !== 'ready' || !area) { lastScroll = undefined; return; }
    const first = thread.turns[0]?.id;
    const newest = thread.turns.at(-1);
    const current = { thread, first, last: newest?.id, status: newest?.status, reply: newest?.reply };
    const prior = lastScroll;
    lastScroll = current;
    const sameThread = prior?.thread === current.thread;
    const previousFirst = sameThread && prior.first !== first && prior.last === current.last && prior.first
      ? area.querySelector<HTMLElement>(`[data-turn="${CSS.escape(prior.first)}"]`) : null;
    if (previousFirst) {
      const top = previousFirst.getBoundingClientRect().top;
      void tick().then(() => {
        if (previousFirst.isConnected && area === transcript) area.scrollTop += previousFirst.getBoundingClientRect().top - top;
      });
    } else {
      const atEnd = area.scrollHeight - area.scrollTop - area.clientHeight < 90;
      const follow = !sameThread || prior.last !== current.last || (atEnd && (prior.status !== current.status || prior.reply !== current.reply));
      if (follow) void tick().then(() => { if (area === transcript && active) area.scrollTop = area.scrollHeight; });
    }
  });

  function sendDraft() {
    const text = thread.draft.trim();
    if (busy || availability !== 'ready' || !text) return;
    onSend('ask', text, true);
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
    <div class="transcript" role="log" aria-label="Conversation" bind:this={transcript}>
      {#if hasEarlier || loadingEarlier}
        <button type="button" class="earlier" aria-disabled={loadingEarlier} onclick={() => { if (!loadingEarlier) onEarlier(); }}>
          {loadingEarlier ? 'Loading…' : 'Earlier messages'}
        </button>
      {/if}
      {#if !thread.turns.length && !run}
        <button class="suggestion" type="button" disabled={busy} onclick={() => onSend('ask',suggestion)}><CornerDownRight size={14} aria-hidden="true" />{suggestion}</button>
      {/if}
      {#each thread.turns as turn (turn.id)}
        <div data-turn={turn.id}>
          {#if turn.contextLabel && !isExercise}<small class="turn-context">{turn.contextLabel}</small>{/if}
          {#if turn.caseLabel}
            <p class="attached in-thread"><Terminal size={15} aria-hidden="true" />{turn.caseLabel}</p>
          {:else if turn.request.text}
            <p class="message student"><span class="sr-only">You: </span>{turn.request.text}</p>
          {:else if turn.request.action === 'hint'}
            <p class="message student"><span class="sr-only">You: </span>Get a hint</p>
          {/if}
          {#if turn.status === 'answered'}
            <p class="message"><span class="sr-only">Reply: </span>{turn.reply}</p>
          {:else if turn.status === 'pending'}
            <p class="notice" role="status">Thinking…</p>
          {:else}
            <div class="error"><p role="status">{turn.error}</p><button type="button" disabled={busy} onclick={() => onRetry(turn.id)}>Retry</button></div>
          {/if}
        </div>
      {/each}
      {#if errorMessage}<div class="error"><p role="status">{errorMessage}</p><button type="button" onclick={onReconnect}>Try again</button></div>{/if}
    </div>
    <form class="composer" onsubmit={(e) => { e.preventDefault(); sendDraft(); }}>
      {#if isExercise}
        <button type="button" class="hint" onclick={() => onSend('hint')} disabled={busy}><Lightbulb size={15} aria-hidden="true" />{hasHint ? 'Another hint' : 'Get a hint'}</button>
      {/if}
      <div class="field">
        <textarea rows="1" aria-label="Ask a question" placeholder="Ask a question…" bind:this={composer} value={thread.draft}
          oninput={(e) => onDraft(e.currentTarget.value)} maxlength="2000" onkeydown={composerKey}></textarea>
        <button type="submit" class="send" aria-label="Send" disabled={busy || !thread.draft.trim()}><ArrowUp size={18} aria-hidden="true" /></button>
      </div>
    </form>
  {/if}
</div>

<style>
  .questions { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  .attached { display: flex; gap: .4rem; align-items: center; color: var(--editor-error); background: var(--editor-error-bg); font: 500 .76rem/1.4 var(--mono); padding: .52rem .95rem; }
  .in-thread { width: fit-content; max-width: 100%; margin: 0 0 .72rem; padding: .35rem .55rem; border-radius: .35rem; }
  .transcript { flex: 1; min-block-size: 0; overflow: auto; overflow-anchor: none; overscroll-behavior: contain; padding: .8rem .85rem; scrollbar-color: var(--line) transparent; }
  .message { width: fit-content; max-width: 94%; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 .72rem; font-size: .91rem; line-height: 1.48; }
  .message.student { margin-inline-start: auto; padding: .45rem .65rem; border-radius: .6rem .6rem .15rem .6rem; background: var(--sage-soft); }
  .turn-context { display: block; margin: .2rem 0 .3rem; text-align: end; color: var(--muted); font-size: .74rem; }
  .earlier { display: block; margin: 0 auto .8rem; color: var(--muted); }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .notice, .error, .availability { font-size: .88rem; color: var(--muted); }
  .error { display: flex; align-items: center; justify-content: flex-start; gap: .5rem; margin-block-end: .72rem; color: var(--editor-error); }
  .availability { padding: .9rem; }
  button, .login { display: inline-flex; gap: .4rem; align-items: center; justify-content: center; border: 1px solid var(--line); border-radius: .38rem; min-height: 35px; padding: .4rem .65rem; color: var(--ink); background: var(--panel); font: inherit; font-size: .82rem; cursor: pointer; }
  .suggestion { text-align: left; color: var(--muted); }
  button:hover:not(:disabled) { background: var(--hover); }
  .login { background: var(--accent); color: var(--on-accent); text-decoration: none; font-weight: 640; }
  .composer { display: grid; justify-items: start; gap: .45rem; padding: .68rem .8rem .75rem; border-top: 1px solid var(--line); }
  .hint { border: 0; color: var(--sage); padding: 0 .2rem; min-height: 30px; }
  .field { width: 100%; display: flex; align-items: center; gap: .2rem; padding: .22rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--paper); }
  .field:focus-within { border-color: var(--link); }
  textarea { resize: none; field-sizing: content; flex: 1; width: 0; min-height: 35px; max-height: 8rem; line-height: 1.4; border: 0; background: transparent; padding: .35rem .4rem; color: var(--ink); font: inherit; font-size: 1rem; }
  textarea:focus-visible { outline: 0; }
  textarea::placeholder { color: var(--muted); }
  .send { width: 34px; height: 34px; border: 0; background: var(--sage-soft); color: var(--sage); }
  button:disabled { cursor: default; opacity: .5; }
  @media (any-pointer: coarse) { button, .hint, .send, .login { min-height: 44px; } .send { width: 44px; } }
</style>
