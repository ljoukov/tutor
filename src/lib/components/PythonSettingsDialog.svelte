<script lang="ts">
  import Cloud from '@lucide/svelte/icons/cloud';
  import Laptop from '@lucide/svelte/icons/laptop';
  import Vibrate from '@lucide/svelte/icons/vibrate';
  import { awardHapticsEnabled, setAwardHaptics, supportsAwardHaptics } from '#lib/progress/award-haptics.js';
  import { getPythonSettings } from '#lib/python/settings.svelte.js';
  import type { PythonRuntime } from '#lib/python/preferences.js';
  import PythonRuntimeDownload from './PythonRuntimeDownload.svelte';

  let { onclose }: { onclose: () => void } = $props();
  const settings = getPythonSettings();
  const id = $props.id();
  let dialog: HTMLDialogElement;
  let heading: HTMLElement;
  let open = $state(false);
  let choice = $state<PythonRuntime>('browser');
  let changed = $state(false);
  let failed = $state(false);
  let showHaptics = $state(false);
  let haptics = $state(true);
  let initialHaptics = $state(true);

  $effect(() => { if (!changed) choice = settings.runtime; });

  export function show() {
    changed = false;
    failed = false;
    choice = settings.runtime;
    showHaptics = supportsAwardHaptics();
    haptics = initialHaptics = awardHapticsEnabled();
    open = true;
    dialog.showModal();
    heading.focus();
  }

  function choose(runtime: PythonRuntime) {
    choice = runtime;
    changed = true;
    failed = false;
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (choice !== settings.runtime && !await settings.save(choice)) {
      failed = true;
      return;
    }
    if (haptics !== initialHaptics) setAwardHaptics(haptics);
    dialog.close();
  }

  function close() {
    open = false;
    onclose();
  }
</script>

<dialog bind:this={dialog} aria-labelledby={id} onclose={close}>
  <h2 bind:this={heading} tabindex="-1" {id}>Settings</h2>
  <form onsubmit={save}>
    <fieldset disabled={settings.loading || settings.saving}>
      <legend>Python runtime</legend>
      <label class:selected={choice === 'daytona'}>
        <Cloud size={20} aria-hidden="true" />
        <span class="option"><strong>Cloud</strong><small>{settings.loading || settings.daytonaAvailable ? 'Runs online' : 'Currently unavailable'}</small></span>
        <input type="radio" name={id + '-runtime'} value="cloud" aria-label="Cloud" checked={choice === 'daytona'} disabled={!settings.daytonaAvailable} onchange={() => choose('daytona')} />
      </label>
      <label class:selected={choice === 'browser'}>
        <Laptop size={20} aria-hidden="true" />
        <span class="option"><strong>This browser</strong><small>Runs on this device</small></span>
        <input type="radio" name={id + '-runtime'} value="browser" aria-label="This browser" checked={choice === 'browser'} onchange={() => choose('browser')} />
      </label>
      {#if open && choice === 'browser' && !settings.loading}<PythonRuntimeDownload />{/if}
    </fieldset>
    {#if showHaptics}
      <label class="feedback">
        <Vibrate size={20} aria-hidden="true" />
        <span class="option"><strong>Award haptics</strong><small>On this device, unless Reduce Motion is on</small></span>
        <input type="checkbox" aria-label="Award haptics" bind:checked={haptics} disabled={settings.saving} />
      </label>
    {/if}
    <p class="status" class:failed role="status">{#if settings.loading}Loading settings…{:else if failed}Couldn’t save the setting. Try again.{/if}</p>
    <div class="actions">
      <button type="button" class="cancel" onclick={() => dialog.close()}>Cancel</button>
      <button type="submit" class="save" disabled={settings.loading || settings.saving || (choice === settings.runtime && haptics === initialHaptics) || (choice === 'daytona' && !settings.daytonaAvailable)}>{settings.saving ? 'Saving…' : 'Save'}</button>
    </div>
  </form>
</dialog>

<style>
  dialog { width: min(25rem, calc(100vw - 2rem)); max-block-size: calc(100dvh - 2rem); margin: auto; padding: 1.4rem; color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: .65rem; box-shadow: var(--shadow); }
  dialog::backdrop { background: #10171d72; }
  h2 { margin: 0 0 .95rem; font-size: 1.65rem; }
  h2:focus { outline: none; }
  fieldset { display: grid; gap: .42rem; min-inline-size: 0; padding: 0; margin: 0; border: 0; }
  legend { padding: 0; margin: 0 0 .4rem; color: var(--muted); font-size: .88rem; font-weight: 620; }
  label { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: .65rem; align-items: center; min-height: 54px; padding: .6rem .68rem; color: var(--ink); border: 1px solid var(--line); border-radius: .44rem; cursor: pointer; }
  label.selected { border-color: var(--sage); background: var(--sage-soft); }
  .feedback { margin-top: .85rem; }
  label:hover, label:focus-within { border-color: var(--link); }
  label:has(input:disabled) { opacity: .62; cursor: default; }
  label :global(svg) { color: var(--muted); }
  .option { display: grid; min-width: 0; gap: .12rem; }
  strong { font-size: .92rem; font-weight: 650; }
  small { color: var(--muted); font-size: .82rem; }
  input { margin: 0; accent-color: var(--sage); }
  .status { min-block-size: 1.3rem; margin: .44rem 0 .2rem; color: var(--muted); font-size: .8rem; }
  .failed { color: var(--editor-error); }
  .actions { display: flex; justify-content: flex-end; gap: .55rem; }
  button { min-height: 42px; padding: .45rem .9rem; border: 1px solid var(--line); border-radius: .4rem; cursor: pointer; font: inherit; font-size: .9rem; font-weight: 620; }
  .cancel { background: var(--panel); color: var(--ink); }
  .cancel:hover { background: var(--hover); }
  .save { min-width: 6rem; background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  button:disabled { opacity: .6; cursor: default; }
  @media (max-width: 26rem) { dialog { padding: 1rem; } }
  @media (any-pointer:coarse) { button { min-height: 44px; } }
</style>
