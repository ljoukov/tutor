<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { TextGrade } from '#lib/progress/text-completion.js';

  let { account, sittingId, part }: { account: string; sittingId: string; part: string } = $props();
  let grade = $state.raw<TextGrade | null>(null);
  let busy = $state(false);
  let message = $state('');
  const controller = new AbortController();
  const verdict = { correct: 'Correct', partial: 'Partly correct', incorrect: 'Incorrect' };

  async function read(check: boolean) {
    if (busy) return;
    busy = true;
    message = '';
    try {
      const url = new URL(resolve('/api/papers/feedback'), location.origin);
      const selection = { id: sittingId, part };
      const headers: Record<string, string> = { 'x-paper-account': account };
      if (check) headers['content-type'] = 'application/json';
      else url.search = new URLSearchParams(selection).toString();
      const response = await fetch(url, {
        method: check ? 'POST' : 'GET', headers, body: check ? JSON.stringify(selection) : undefined,
        cache: 'no-store', signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Couldn’t check this answer. Try again.');
      grade = data.grade;
    } catch (error) {
      if (!controller.signal.aborted && check) message = error instanceof Error ? error.message : 'Couldn’t check this answer. Try again.';
    } finally { busy = false; }
  }

  onMount(() => {
    void read(false);
    return () => controller.abort();
  });
</script>

<div class="feedback" aria-live="polite">
  {#if grade}
    <strong class:correct={grade.verdict === 'correct'}>{verdict[grade.verdict]}</strong>
    {#if grade.verdict !== 'correct'}<p>{grade.feedback}</p>{/if}
  {:else}
    <button type="button" disabled={busy} onclick={() => read(true)}>{busy ? 'Checking…' : 'Check answer'}</button>
    {#if message}<p>{message}</p>{/if}
  {/if}
</div>

<style>
  .feedback { display: grid; justify-items: start; gap: .3rem; }
  button { min-height: 44px; padding: .35rem .8rem; background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: .4rem; font: inherit; font-size: .9rem; font-weight: 620; }
  button:disabled { opacity: .65; }
  strong { color: var(--ink); font-size: .94rem; }
  strong.correct { color: var(--sage); }
  p { margin: 0; line-height: 1.5; }
</style>
