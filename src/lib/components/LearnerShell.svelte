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
  import { provideStudyScreen, sittingRoute } from '#lib/focus/study-screen.svelte.js';
  import StudyGate from './focus/StudyGate.svelte';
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
  const focus = provideFocus();
  let focusHeight = $state(0);
  const ask = provideAsk();
  const paperLock = providePaperLock(untrack(() => data.paperStatus));
  const coding = $derived(page.route.id === '/practice/[id]');
  const workspace = $derived(coding || page.route.id === '/text/[id]');
  const sitting = $derived(page.route.id === sittingRoute);
  const reader = $derived(page.route.id === '/curriculum/papers/[year]/[question]');
  const resource = $derived((sitting || reader || workspace) && !page.error
    ? 'bio:screen:' + encodeURIComponent(user.id) + ':' + page.url.pathname : null);
  const onBreak = $derived(workspace && focus.paused);
  const screen = provideStudyScreen(() => resource, () => onBreak);
  const reviewing = $derived(page.route.id === '/practice/[id]/review');
  const showAsk = $derived.by(() => {
    if (page.error || !screen.allowed || onBreak) return false;
    if (!reviewing) return true;
    // A review URL identifies a problem before the server has verified the saved solution.
    // Only the mounted accepted solution can supply its discussion context.
    const exercise = ask.exercise?.();
    return practice.syncStatus !== 'locked' && exercise?.review?.uid === user.id &&
      exercise.questionId === page.params.id && exercise.review.attemptId === page.data.attemptId;
  });
  const assistance = $derived(paperLock.allowsAssistance && showAsk);
  let viewportWidth = $state(1180);
  let askWidth = $state(328);
  const askMinWidth = 290;
  // Leave enough room for both workspace panes at the desktop breakpoint.
  const askMaxWidth = $derived(Math.min(720, Math.max(askMinWidth, viewportWidth - 756)));
  const docked = $derived(workspace && viewportWidth >= 1180 && ask.open && assistance);
  $effect(() => { if (docked && askWidth > askMaxWidth) askWidth = askMaxWidth; });
  $effect(() => paperLock.bind(user.id, data.paperStatus));
  $effect(() => { if (!assistance && ask.open) ask.hide(); });
  provideWorkspaceCommands();
  onMount(() => {
    practice.setAccount(user.id);
    return practice.start();
  });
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
  <AppHeader {user} {onBreak} {showAsk} />
  <PracticeFocus bind:height={focusHeight} />
  <div class="page-shell" class:docked>
    <main id="main-content" tabindex="-1" class:discussing={reviewing && ask.open && assistance}>
      {#if !screen.allowed}
        {#key resource}<StudyGate paper={sitting} />{/key}
      {/if}
      {#if sitting || screen.mounted}
        <div class="content" hidden={!screen.allowed || onBreak} inert={!screen.allowed || onBreak}>{@render children()}</div>
      {/if}
    </main>
    {#if docked}
      <PaneDivider orientation="vertical" label="Ask width" panel="bio-ask" min={askMinWidth} max={askMaxWidth} bind:value={askWidth} pixels trailing />
    {/if}
    {#if assistance}{#key user.id}<AskSurface {workspace} {docked} />{/key}{/if}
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
  .content:not([hidden]) { display: contents; }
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
  .coding main:has(.content[hidden]), .coding main:not(:has(.content)) { overflow: auto; }
</style>
