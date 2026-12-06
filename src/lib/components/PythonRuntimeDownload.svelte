<script lang="ts">
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import Download from '@lucide/svelte/icons/download';
  import { onMount, tick } from 'svelte';
  import { checkPythonRuntime, downloadPythonRuntime } from '#lib/python/download-runtime.js';

  let phase = $state<'checking' | 'idle' | 'downloading' | 'ready' | 'canceled' | 'failed'>('checking');
  let bytes = $state<{ loaded: number; total: number }>();
  let active: AbortController | undefined;
  let action = $state<HTMLButtonElement>();
  let status: HTMLParagraphElement;
  const percent = $derived(bytes?.total ? Math.min(100, Math.floor(bytes.loaded / bytes.total * 100)) : undefined);

  function stop() {
    active?.abort();
    active = undefined;
  }

  async function ready() {
    const restoreFocus = document.activeElement === action;
    phase = 'ready';
    if (restoreFocus) {
      await tick();
      status?.focus();
    }
  }

  async function check() {
    const controller = new AbortController();
    active = controller;
    let cached = false;
    try { cached = await checkPythonRuntime(controller.signal); }
    catch { /* The download remains available when the cache cannot be checked. */ }
    if (active !== controller) return;
    active = undefined;
    if (cached) await ready();
    else phase = 'idle';
  }

  async function download() {
    stop();
    const controller = new AbortController();
    active = controller;
    bytes = undefined;
    phase = 'downloading';
    try {
      await downloadPythonRuntime((progress) => {
        if (active === controller) bytes = progress;
      }, controller.signal);
      if (active !== controller) return;
      await ready();
    } catch {
      if (active === controller) phase = 'failed';
    } finally {
      if (active === controller) active = undefined;
    }
  }

  function cancelDownload() {
    stop();
    bytes = undefined;
    phase = 'canceled';
  }

  onMount(() => {
    void check();
    return stop;
  });
</script>

<div class="runtime-download">
  <div class="download-row">
    <p class="download-status" class:ready={phase === 'ready'} class:error={phase === 'failed'} role="status" tabindex="-1" bind:this={status}>
      {#if phase === 'checking'}Checking browser cache…
      {:else if phase === 'downloading'}Downloading Python…
      {:else if phase === 'ready'}<CircleCheck size={16} aria-hidden="true" />Python ready in this browser.
      {:else if phase === 'canceled'}Download canceled.
      {:else if phase === 'failed'}Couldn’t download Python.
      {/if}
    </p>
    {#if phase !== 'ready'}
      <button type="button" class="download" bind:this={action} onclick={phase === 'downloading' ? cancelDownload : download}>
        {#if phase === 'downloading'}Cancel download
        {:else if phase === 'failed'}Retry download
        {:else}<Download size={15} aria-hidden="true" />Download Python
        {/if}
      </button>
    {/if}
  </div>
  <div class="meter">
    {#if phase === 'downloading'}
      {#if percent === undefined}
        <progress max="100" aria-label="Python download progress"></progress>
      {:else}
        <progress max="100" value={percent} aria-label="Python download progress"></progress>
      {/if}
      <span class="percent" aria-hidden="true">{percent === undefined ? '' : `${percent}%`}</span>
    {/if}
  </div>
</div>

<style>
  .runtime-download { padding: .25rem .65rem .2rem; min-inline-size: 0; }
  .download-row { display: flex; align-items: center; justify-content: space-between; gap: .4rem; min-block-size: 44px; }
  .download-status { display: flex; align-items: center; gap: .4rem; margin: 0; color: var(--muted); font-size: .8rem; }
  .download-status:focus { outline: none; }
  .download-status :global(svg) { flex: none; }
  .download-status.ready { color: var(--ink); }
  .download-status.ready :global(svg) { color: var(--sage); }
  .download-status.error { color: var(--editor-error); }
  .download { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; flex: none; min-height: 44px; padding: .35rem .55rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); color: var(--ink); font: inherit; font-size: .8rem; font-weight: 620; cursor: pointer; }
  .download:hover { background: var(--hover); }
  .meter { display: flex; align-items: center; gap: .55rem; min-block-size: 1.2rem; }
  progress { inline-size: 100%; min-inline-size: 0; block-size: .5rem; accent-color: var(--link); }
  .percent { flex: none; min-inline-size: 3ch; margin-inline-end: .05rem; color: var(--muted); font-size: .75rem; font-variant-numeric: tabular-nums; text-align: end; }
</style>
