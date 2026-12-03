<script lang="ts">
  import { onDestroy, tick, untrack } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { ArrowUp, CornerDownRight, Lightbulb, Terminal } from '@lucide/svelte';
  import type { Conversation, RunContext } from '#lib/tutor/context.svelte.ts';
  import type { TutorError, TutorPracticeRequest, TutorResponse, TutorStatus } from '#lib/tutor/protocol.ts';

  let { active, thread, snapshot, run, isExercise, suggestion, signInHref, prepareSignIn }: {
    active: boolean;
    thread: Conversation;
    snapshot: () => Partial<TutorPracticeRequest>;
    run: RunContext | null;
    isExercise: boolean;
    suggestion: string;
    signInHref: string;
    prepareSignIn: () => void;
  } = $props();

  type Turn = Conversation['turns'][number];
  let pending = $state(false);
  let availability = $state<TutorStatus['status'] | 'idle' | 'loading' | 'error'>('idle');
  let transcript = $state<HTMLDivElement>();
  let composer = $state<HTMLTextAreaElement>();
  let signIn = $state<HTMLAnchorElement>();
  let inflight: { turn: Turn; controller: AbortController } | undefined;
  let statusController: AbortController | undefined;
  let handledRun: RunContext | null = null;
  let headers = $derived({ 'x-ask-account': page.data.user?.id ?? 'guest' });
  const hasHint = $derived(thread.turns.some((turn) => turn.request.action === 'hint' && turn.status === 'answered'));

  function interrupt() {
    if (!inflight) return;
    inflight.controller.abort();
    inflight.turn.status = 'failed';
    inflight.turn.error = 'Request interrupted.';
    inflight = undefined;
    pending = false;
  }
  onDestroy(() => { interrupt(); statusController?.abort(); });

  $effect(() => {
    if (active && availability === 'idle') void checkAvailability();
    const selected = run;
    if (active && selected && availability === 'ready' && selected !== handledRun) {
      handledRun = selected;
      untrack(() => {
        const text = `Help me debug this run (${selected.label}).`;
        const last = thread.turns.at(-1)?.request;
        if (last?.text === text && last.code === selected.code && last.runOutput === selected.runOutput) return;
        interrupt();
        start('ask', text, false, selected.label);
      });
    }
  });

  async function checkAvailability() {
    statusController?.abort();
    const current = new AbortController();
    statusController = current;
    availability = 'loading';
    try {
      const response = await fetch(resolve('/api/tutor'), { headers, signal: current.signal });
      if (!response.ok) throw new Error();
      const { status }: TutorStatus = await response.json();
      if (!current.signal.aborted) availability = status;
    } catch {
      if (!current.signal.aborted) availability = 'error';
    }
  }

  async function scrollToLatest() {
    await tick();
    transcript?.scrollTo({ top: transcript.scrollHeight });
  }

  function start(action: 'ask' | 'hint', text?: string, fromComposer = false, caseLabel?: string) {
    if (availability !== 'ready' || pending || (action === 'ask' && !text?.trim())) return;
    const answered = thread.turns.filter((turn) => turn.status === 'answered');
    const lastHint = answered.findLast((turn) => turn.request.action === 'hint');
    const request: TutorPracticeRequest = {
      ...snapshot(), action, text, previousHint: lastHint?.reply.slice(0,500),
      history: answered.flatMap((turn) => [
        ...(turn.request.text ? [{ role: 'user' as const, text: turn.request.text }] : []),
        { role: 'assistant' as const, text: turn.reply }
      ]).slice(-8).map(({ role, text }) => ({ role, text: text.slice(0,2000) }))
    };
    if (fromComposer) {
      thread.draft = '';
      composer?.focus({ preventScroll: true });
    }
    void deliver(thread.append(request, caseLabel));
  }

  async function deliver(turn: Turn) {
    if (availability !== 'ready' || pending) return;
    const current = new AbortController();
    inflight = { turn, controller: current };
    pending = true;
    turn.status = 'pending';
    turn.error = '';
    void scrollToLatest();
    try {
      const response = await fetch(resolve('/api/tutor'), {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(turn.request), signal: current.signal
      });
      const body: TutorResponse | TutorError = await response.json();
      if (current.signal.aborted) return;
      if ('message' in body) {
        turn.status = 'failed';
        turn.error = body.message;
        if (body.access) {
          availability = body.access;
          if (body.access === 'sign-in-required' && active) { await tick(); signIn?.focus(); }
        }
      } else {
        turn.reply = body.text;
        turn.status = 'answered';
      }
    } catch {
      if (!current.signal.aborted) { turn.status = 'failed'; turn.error = 'Could not reply.'; }
    } finally {
      if (inflight?.controller === current) { inflight = undefined; pending = false; void scrollToLatest(); }
    }
  }

  function composerKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) start('ask',thread.draft.trim(),true);
  }

</script>

<div class="questions">
  {#if run && availability !== 'ready'}<div class="attached"><Terminal size={15} aria-hidden="true" /><span>{run.label}</span></div>{/if}
  {#if availability !== 'ready'}
    <div class="availability">
      {#if availability === 'sign-in-required'}
        <a class="login" href={signInHref} onclick={prepareSignIn} data-sveltekit-reload data-sveltekit-preload-data="false" bind:this={signIn}>Sign in with Google</a>
      {:else if availability === 'idle' || availability === 'loading'}
        <p role="status">Connecting…</p>
      {:else if availability === 'error'}
        <p role="status">Could not connect.</p><button type="button" onclick={checkAvailability}>Try again</button>
      {:else}<p role="status">Unavailable right now.</p>{/if}
    </div>
  {:else}
    <div class="transcript" role="log" aria-label="Conversation" bind:this={transcript}>
      {#if !thread.turns.length && !run}
        <button class="suggestion" type="button" onclick={() => start('ask',suggestion)}><CornerDownRight size={14} aria-hidden="true" />{suggestion}</button>
      {/if}
      {#each thread.turns as turn (turn.id)}
        {#if turn.caseLabel}
          <p class="attached in-thread"><Terminal size={15} aria-hidden="true" />{turn.caseLabel}</p>
        {:else if turn.request.text}
          <p class="message student"><span class="sr-only">You: </span>{turn.request.text}</p>
        {/if}
        {#if turn.status === 'answered'}
          <p class="message"><span class="sr-only">Reply: </span>{turn.reply}</p>
        {:else if turn.status === 'pending'}
          <p class="notice" role="status">Thinking…</p>
        {:else}
          <div class="error"><p role="status">{turn.error}</p><button type="button" disabled={pending} onclick={() => deliver(turn)}>Retry</button></div>
        {/if}
      {/each}
    </div>
    <form class="composer" onsubmit={(e) => { e.preventDefault(); start('ask',thread.draft.trim(),true); }}>
      {#if isExercise}
        <button type="button" class="hint" onclick={() => start('hint')} disabled={pending}><Lightbulb size={15} aria-hidden="true" />{hasHint ? 'Another hint' : 'Get a hint'}</button>
      {/if}
      <div class="field">
        <textarea rows="1" aria-label="Ask a question" placeholder="Ask a question…" bind:this={composer} bind:value={thread.draft} maxlength="2000" onkeydown={composerKey}></textarea>
        <button type="submit" class="send" aria-label="Send" disabled={pending || !thread.draft.trim()}><ArrowUp size={18} aria-hidden="true" /></button>
      </div>
    </form>
  {/if}
</div>

<style>
  .questions { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  .attached { display: flex; gap: .4rem; align-items: center; color: var(--editor-error); background: var(--editor-error-bg); font: 500 .76rem/1.4 var(--mono); padding: .52rem .95rem; }
  .in-thread { width: fit-content; max-width: 100%; margin: 0 0 .72rem; padding: .35rem .55rem; border-radius: .35rem; }
  .transcript { flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; padding: .8rem .85rem; scrollbar-color: var(--line) transparent; }
  .message { width: fit-content; max-width: 94%; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 .72rem; font-size: .91rem; line-height: 1.48; }
  .message.student { margin-inline-start: auto; padding: .45rem .65rem; border-radius: .6rem .6rem .15rem .6rem; background: var(--sage-soft); }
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
