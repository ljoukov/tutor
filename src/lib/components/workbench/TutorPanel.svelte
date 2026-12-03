<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { resolve } from '$app/paths';
  import type { TutorError, TutorMessage, TutorRequest, TutorResponse } from '#lib/tutor/protocol.ts';

  let { questionId, code, runOutput }: { questionId: string; code: string; runOutput: string } = $props();
  const accessId = $props.id();

  let message = $state('');
  let accessCode = $state('');
  let lastHint = $state('');
  let messages = $state<TutorMessage[]>([]);
  let activity = $state<'hint' | 'ask' | 'unlock' | null>(null);
  let error = $state('');
  let locked = $state(false);
  let blockedRequest: TutorRequest | undefined;
  let transcript = $state<HTMLDivElement>();
  let accessField = $state<HTMLInputElement>();
  let controller: AbortController | undefined;

  onDestroy(() => controller?.abort());

  async function send(request: TutorRequest) {
    controller = new AbortController();
    const response = await fetch(resolve('/api/tutor'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal
    });
    const body: TutorResponse | TutorError = await response.json();
    return { status: response.status, body };
  }

  async function scrollToLatest() {
    await tick();
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }

  async function ask(request: TutorRequest) {
    if (request.action !== 'ask' && request.action !== 'hint') return;
    activity = request.action;
    error = '';
    void scrollToLatest();

    try {
      const { status, body } = await send(request);
      if (status === 401) {
        locked = true;
        blockedRequest = request;
        await tick();
        accessField?.focus();
        return;
      }
      if ('message' in body) {
        error = body.message;
        return;
      }
      if (body.kind !== 'answer' && body.kind !== 'hint') return;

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
    if (activity || locked) return;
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

  async function unlock(event: SubmitEvent) {
    event.preventDefault();
    if (activity || !accessCode.trim()) return;
    activity = 'unlock';
    error = '';
    const password = accessCode;
    accessCode = '';
    try {
      const { body } = await send({ action: 'unlock', code: password });
      if ('message' in body) {
        error = body.message;
        accessField?.focus();
        return;
      }
      if (body.kind !== 'unlocked') return;
      locked = false;
      window.dispatchEvent(new Event('tutor-access-granted'));
      const resume = blockedRequest;
      blockedRequest = undefined;
      if (resume) await ask(resume);
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === 'AbortError')) error = 'Could not unlock the tutor. Try again.';
    } finally {
      activity = null;
    }
  }
</script>

<div class="tutor">
  {#if locked}
    <form class="unlock" onsubmit={unlock}>
      <label for={accessId}>Tutor access code</label>
      <div class="unlock-row">
        <input id={accessId} type="password" bind:this={accessField} bind:value={accessCode} maxlength="160" autocomplete="off" required />
        <button type="submit" class="send" disabled={activity !== null || !accessCode.trim()}>Unlock</button>
      </div>
      {#if error}<p class="error" role="status">{error}</p>{/if}
    </form>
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
  .message.student { margin-inline-start: auto; background: #30443d; }
  .sr-only { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .suggestions { display: flex; flex-wrap: wrap; gap: .38rem; }
  .suggestions button { color: var(--editor-muted); }
  .notice, .error { font-size: .86rem; margin: 0 0 .75rem; }
  .notice { color: var(--editor-muted); }
  .error { color: #f6c8b2; }
  .composer { display: flex; gap: .4rem; flex-wrap: wrap; padding: .7rem .8rem; border-block-start: 1px solid var(--editor-line); }
  .unlock { padding: .85rem; }
  .unlock label { display: block; margin-block-end: .45rem; font-size: .92rem; }
  .unlock-row { display: flex; gap: .4rem; margin-block-end: .5rem; }
  input { flex: 1 1 8rem; min-inline-size: 0; border: 1px solid var(--editor-line); border-radius: .34rem; background: var(--editor-bg); color: var(--editor-ink); padding: .37rem .6rem; font: inherit; font-size: 1rem; }
  input::placeholder { color: var(--editor-muted); }
  button { border: 1px solid var(--editor-line); border-radius: .35rem; color: var(--editor-ink); background: transparent; padding: .38rem .6rem; font: inherit; font-size: .8rem; cursor: pointer; white-space: nowrap; }
  button:hover:not(:disabled) { background: var(--editor-active); }
  button:disabled { cursor: default; opacity: .56; }
  .send { color: #17251f; background: var(--lime, #d9ed9e); border-color: var(--lime, #d9ed9e); font-weight: 650; }
  .send:hover:not(:disabled) { background: #e5f5b8; }
  .hint { min-inline-size: 5.8rem; }
</style>
