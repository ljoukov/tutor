<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Play from '@lucide/svelte/icons/play';
  import Square from '@lucide/svelte/icons/square';
  import { getWorkspaceCommands } from './commands.svelte.ts';

  let { questionId, compact = false }: { questionId: string; compact?: boolean } = $props();
  const workspace = getWorkspaceCommands();
  const commands = $derived(workspace.current?.questionId === questionId ? workspace.current : undefined);
</script>

<div class="practice-tools" class:compact>
  <button class="run" type="button" aria-label={commands?.busy ? 'Stop' : 'Run'} title={commands?.busy ? 'Stop execution' : 'Run (⌘/Ctrl + Enter)'}
    disabled={!commands?.canRun && !commands?.busy} onclick={() => commands?.run()}>
    {#if commands?.busy}<Square size={15} aria-hidden="true" /><span>Stop</span>{:else}<Play size={15} aria-hidden="true" /><span>Run</span>{/if}
  </button>
  <button class="submit" type="button" aria-label="Submit" title="Submit (⌘/Ctrl + Shift + Enter)"
    disabled={!commands?.canSubmit} onclick={() => commands?.submit()}><Check size={17} aria-hidden="true" /><span>Submit</span></button>
</div>

<style>
  .practice-tools { display: flex; align-items: center; justify-content: center; flex: 1; min-width: 0; gap: .32rem; color: var(--editor-ink); }
  button { display: inline-flex; align-items: center; justify-content: center; gap: .38rem; min-height: 32px; padding: 0 .8rem; border: 1px solid var(--editor-line); border-radius: .37rem; background: var(--editor-toolbar); color: var(--editor-ink); font-size: .85rem; font-weight: 650; }
  button:hover { background: var(--editor-active); }
  .run { min-width: 4.6rem; }
  .submit { color: var(--editor-on-success); background: var(--editor-success); border-color: var(--editor-success); }
  .submit:hover { background: var(--editor-success-hover); }
  button:disabled { cursor: default; opacity: .54; }
  .compact { flex: none; gap: .25rem; }
  .compact button { min-width: 44px; min-height: 44px; padding: 0; }
  .compact span { display: none; }
  @media (any-pointer: coarse) { button { min-height: 44px; } }
  @media (max-width: 740px) {
    button { padding-inline: .6rem; }
    .run { min-width: 3.65rem; }
  }
  @media (max-width: 360px) {
    button { padding-inline: .34rem; gap: .22rem; }
    .run { min-width: 44px; }
    .run span, .practice-tools:not(.compact) .submit :global(svg) { display: none; }
  }
</style>
