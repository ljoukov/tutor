<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { page } from '$app/state';
  import { provideWorkspaceCommands } from '#lib/components/workbench/commands.svelte.ts';
  import { provideAsk } from '#lib/tutor/context.svelte.ts';
  import { providePaperLock } from '#lib/papers/lock.svelte.ts';
  import AskSurface from '#lib/components/AskSurface.svelte';
  import PaneDivider from '#lib/components/workbench/PaneDivider.svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import ActivityTracker from '#lib/activity/ActivityTracker.svelte';
  import { provideProgress } from '#lib/progress/context.svelte.ts';
  import { provideFocus } from '#lib/focus/context.svelte.ts';
  import { providePythonSettings } from '#lib/python/settings.svelte.ts';
  import PracticeFocus from './focus/PracticeFocus.svelte';
  import type { Learner } from '#lib/auth/types.js';
  import { watchLearnerSession } from '#lib/auth/browser-session.js';
  import type { Snippet } from 'svelte';
  import type { LayoutServerData } from '../../routes/$types';

  let { children, data, user }: { children: Snippet; data: LayoutServerData; user: Learner } = $props();
  const practice = provideProgress();
  const pythonSettings = providePythonSettings();
  $effect(() => {
    const account = user.id;
    return untrack(() => pythonSettings.bind(account));
  });
  provideFocus();
  let focusHeight = $state(0);
  const ask = provideAsk();
  const paperLock = providePaperLock(untrack(() => data.paperStatus));
  const coding = $derived(page.route.id === '/practice/[id]');
  const workspace = $derived(coding || page.url.pathname.startsWith('/text/'));
  let fullscreenAvailable = $state(false);
  let fullscreenActive = $state(false);
  let viewportWidth = $state(1180);
  let askWidth = $state(328);
  const askMinWidth = 290;
  // Leave enough room for both workspace panes at the desktop breakpoint.
  const askMaxWidth = $derived(Math.min(720, Math.max(askMinWidth, viewportWidth - 756)));
  const docked = $derived(workspace && viewportWidth >= 1180 && ask.open && paperLock.allowsAssistance);
  $effect(() => { if (docked && askWidth > askMaxWidth) askWidth = askMaxWidth; });
  $effect(() => paperLock.bind(user.id, data.paperStatus));
  $effect(() => { if (!paperLock.allowsAssistance) ask.hide(); });
  provideWorkspaceCommands();
  onMount(() => {
    practice.setAccount(user.id);
    return practice.start();
  });
  onMount(() => {
    const root = document.documentElement;
    fullscreenAvailable = document.fullscreenEnabled && typeof root.requestFullscreen === 'function';
    function update() { fullscreenActive = document.fullscreenElement === root; }
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  });
  function toggleFullscreen() {
    if (!fullscreenAvailable) return;
    const root = document.documentElement;
    const transition = document.fullscreenElement === root ? document.exitFullscreen() : root.requestFullscreen();
    void transition.catch(() => {});
  }
  $effect(() => practice.setAccount(user.id));
  $effect(() => watchLearnerSession(user.id));
</script>

<svelte:window bind:innerWidth={viewportWidth} />
<svelte:head>
  <meta name="description" content="Practise Python for Round One of the British Informatics Olympiad." />
  <link rel="manifest" href="/bio.webmanifest" />
  <link rel="apple-touch-icon" sizes="180x180" href="/bio-touch-icon.png" />
</svelte:head>

<ActivityTracker account={user.id} />
<div class="app" class:workspace class:coding
  style:--focus-extra={focusHeight + 'px'} style:--ask-workspace-width={Math.min(askWidth, askMaxWidth) + 'px'}>
  <AppHeader {user} {fullscreenAvailable} {fullscreenActive} {toggleFullscreen} />
  <PracticeFocus bind:height={focusHeight} />
  <div class="page-shell" class:docked>
    <main id="main-content" tabindex="-1" class:discussing={page.route.id === '/practice/[id]/review' && ask.open && paperLock.allowsAssistance}>
      {@render children()}
    </main>
    {#if docked}
      <PaneDivider orientation="vertical" label="Ask width" panel="bio-ask" min={askMinWidth} max={askMaxWidth} bind:value={askWidth} pixels trailing />
    {/if}
    {#if paperLock.allowsAssistance}{#key user.id}<AskSurface {workspace} {docked} />{/key}{/if}
  </div>
</div>

<style>
  .app { --ask-width: 328px; --app-bar-height: 47px; --app-header-height: calc(var(--app-bar-height) + 1px + var(--focus-extra, 0px)); }
  .app.workspace {
    --ask-width: var(--ask-workspace-width);
    --workspace-inset: .38rem;
    --workspace-gap: .45rem;
  }
  main { min-width: 0; }
  @media (min-width: 1180px) {
    main.discussing { margin-inline-end: var(--ask-width); }
  }
  .workspace main { min-height: calc(100dvh - var(--app-header-height)); }
  .page-shell.docked {
    --workspace-end-inset: 0px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--workspace-gap) var(--ask-width);
    grid-template-rows: minmax(0, 1fr);
    height: calc(100dvh - var(--app-header-height));
    padding-inline-end: var(--workspace-inset);
    background: var(--workspace);
  }
  :global(html:has(.app.coding)) { overflow: clip; overscroll-behavior: none; }
  .app.coding {
    display: flex;
    flex-direction: column;
    block-size: 100dvh;
    overflow: clip;
    background: var(--workspace);
  }
  .coding .page-shell { flex: 1 1 0; height: auto; min-block-size: 0; }
  .coding main { block-size: 100%; min-block-size: 0; overflow: clip; }
</style>
