<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { TutorError, TutorMessage, TutorPracticeRequest, TutorResponse, TutorStatus } from '#lib/tutor/protocol.ts';

  let { questionId, code, runOutput, active }: { questionId: string; code: string; runOutput: string; active: boolean } = $props();
  const signInHref = $derived.by(() => {
    const url = new URL(page.url.href);
    url.searchParams.set('panel', 'tutor');
    const query = new URLSearchParams({ returnTo: url.pathname + url.search });
    return `${resolve('/auth/start')}?${query}`;
  });

  let message = $state('');
  let lastHint = $state('');
  let messages = $state<TutorMessage[]>([]);
  let activity = $state<'hint' | 'ask' | null>(null);
  let error = $state('');
  let availability = $state<TutorStatus['status'] | 'idle' | 'loading' | 'error'>('idle');
  let transcript = $state<HTMLDivElement>();
  let signInLink = $state<HTMLAnchorElement>();
  let controller: AbortController | undefined;
  let statusController: AbortController | undefined;

  onMount(() => () => {
    controller?.abort();
    statusController?.abort();
  });

  $effect(() => {
    if (active && availability === 'idle') void checkAvailability();
  });

  async function checkAvailability() {
    statusController = new AbortController();
    availability = 'loading';
    try {
      const response = await fetch(resolve('/api/tutor'), { signal: statusController.signal });
      if (!response.ok) throw new Error('Tutor status request failed.');
      const { status }: TutorStatus = await response.json();
      availability = status;
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === 'AbortError')) availability = 'error';
    }
  }

  async function send(request: TutorPracticeRequest) {
    controller = new AbortController();
    const response = await fetch(resolve('/api/tutor'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal
    });
    const body: TutorResponse | TutorError = await response.json();
    return body;
  }

  async function scrollToLatest() {
    await tick();
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }

  async function ask(request: TutorPracticeRequest) {
    activity = request.action;
    error = '';
    void scrollToLatest();

    try {
      const body = await send(request);
      if ('message' in body) {
        if (body.access) {
          availability = body.access;
          if (body.access === 'sign-in-required') {
            await tick();
            signInLink?.focus();
          }
        } else {
          error = body.message;
        }
        return;
      }

      if (request.action === 'ask' && request.text) {
        messages = [...messages, { role: 'user', text: request.text }];
        if (message.trim() === request.text) message = '';
      }
      if (body.kind === 'hint') lastHint = body.text;
      messages = [...messages, { role: 'assistant', text: body.text }];
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === 'AbortError')) error = 'The tutor could not reply. Try again.';
    } finally {
      activity = null;
      void scrollToLatest();
    }
  }

  function start(action: 'hint' | 'ask', text?: string) {
    if (activity || availability !== 'ready') return;
    const request = {
      action,
      questionId,
      code: code.slice(0, 12_000),
      runOutput: runOutput.slice(0, 2_000),
      history: messages.slice(-8).map(({ role, text }) => ({ role, text: text.slice(0, 2000) }))
    };
    if (action === 'hint') {
      void ask({ ...request, action, previousHint: lastHint.slice(0, 500) || undefined });
    } else if (text?.trim()) {
      void ask({ ...request, action, text: text.trim() });
    }
  }

</script>

<div class="tutor">
  {#if availability !== 'ready'}
    <div class="availability">
      {#if availability === 'sign-in-required'}
        <p>Sign in to ask the tutor a question.</p>
        <a class="send" href={signInHref} data-sveltekit-reload data-sveltekit-preload-data="false" bind:this={signInLink}>Sign in with Google</a>
      {:else if availability === 'idle' || availability === 'loading'}
        <p role="status">Loading tutor…</p>
      {:else if availability === 'error'}
        <p role="status">Could not reach the tutor.</p>
        <button type="button" onclick={checkAvailability}>Try again</button>
      {:else}
        <p role="status">The tutor is currently unavailable.</p>
      {/if}
    </div>
  {:else}
    <div class="transcript" role="log" aria-label="Tutor conversation" bind:this={transcript}>
      {#each messages as item, index (index)}
        <p class="message" class:student={item.role === 'user'}>
          <span class="sr-only">{item.role === 'user' ? 'You' : 'Tutor'}: </span>{item.text}
        </p>
      {/each}
      {#if !messages.length && !activity && !error}
        <div class="suggestions">
          <button type="button" onclick={() => start('ask', 'Where should I start?')}>Where should I start?</button>
          {#if runOutput}<button type="button" onclick={() => start('ask', 'Can you help me debug this run?')}>Help me debug</button>{/if}
        </div>
      {/if}
      {#if activity}<p class="notice" role="status">Thinking…</p>{/if}
      {#if error}<p class="error" role="status">{error}</p>{/if}
    </div>
    <form class="composer" onsubmit={(event) => { event.preventDefault(); start('ask', message); }}>
      <input aria-label="Ask the tutor" placeholder="Ask a question" bind:value={message} maxlength="2000" />
      <button type="button" class="hint" onclick={() => start('hint')} disabled={activity !== null}>{lastHint ? 'Another hint' : 'Get a hint'}</button>
      <button type="submit" class="send" disabled={activity !== null || !message.trim()}>Send</button>
    </form>
  {/if}
</div>

<style>
  .tutor { display: grid; grid-template-rows: minmax(0, 1fr) auto; block-size: 14.5rem; }
  .transcript { min-block-size: 0; overflow: auto; padding: .85rem .85rem 0; scrollbar-color: var(--editor-line) transparent; }
  .message { width: fit-content; max-inline-size: min(92%, 55ch); white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 .7rem; padding: .6rem .75rem; border-radius: .42rem; background: var(--editor-active); font-size: .91rem; line-height: 1.5; }
  .message.student { margin-inline-start: auto; background: var(--editor-student); }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .suggestions { display: flex; flex-wrap: wrap; gap: .38rem; }
  .suggestions button { color: var(--editor-muted); }
  .notice, .error { font-size: .86rem; margin: 0 0 .75rem; }
  .notice { color: var(--editor-muted); }
  .error { color: var(--editor-error); }
  .composer { display: flex; gap: .4rem; flex-wrap: wrap; padding: .7rem .8rem; border-block-start: 1px solid var(--editor-line); }
  .availability { padding: .85rem; }
  .availability p { margin: 0 0 .6rem; color: var(--editor-muted); font-size: .92rem; }
  .availability a { display: inline-block; text-decoration: none; }
  input { flex: 1 1 8rem; min-inline-size: 0; border: 1px solid var(--editor-line); border-radius: .34rem; background: var(--editor-bg); color: var(--editor-ink); padding: .37rem .6rem; font: inherit; font-size: 1rem; }
  input::placeholder { color: var(--editor-muted); }
  button, :where(.availability) a { border: 1px solid var(--editor-line); border-radius: .35rem; color: var(--editor-ink); background: transparent; padding: .38rem .6rem; font: inherit; font-size: .8rem; cursor: pointer; white-space: nowrap; }
  button:hover:not(:disabled) { background: var(--editor-active); }
  button:disabled { cursor: default; opacity: .56; }
  .send { color: var(--editor-on-success); background: var(--editor-success); border-color: var(--editor-success); font-weight: 650; }
  .send:hover:not(:disabled) { background: var(--editor-success-hover); }
  .hint { min-inline-size: 5.8rem; }
</style>
