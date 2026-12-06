<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { page } from '$app/state';
  import { provideWorkspaceCommands } from '#lib/components/workbench/commands.svelte.ts';
  import { provideAsk } from '#lib/tutor/context.svelte.ts';
  import { providePaperLock } from '#lib/papers/lock.svelte.ts';
  import AskSurface from '#lib/components/AskSurface.svelte';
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
  $effect(() => paperLock.bind(user.id, data.paperStatus));
  $effect(() => { if (!paperLock.allowsAssistance) ask.hide(); });
  provideWorkspaceCommands();
  onMount(() => {
    practice.setAccount(user.id);
    return practice.start();
  });
  $effect(() => practice.setAccount(user.id));
  $effect(() => watchLearnerSession(user.id));
</script>

<svelte:head>
  <meta name="description" content="Practise Python for Round One of the British Informatics Olympiad." />
  <link rel="manifest" href="/bio.webmanifest" />
  <link rel="apple-touch-icon" sizes="180x180" href="/bio-touch-icon.png" />
</svelte:head>

<ActivityTracker account={user.id} />
<div class="app" class:workspace={page.url.pathname.startsWith('/practice/') || page.url.pathname.startsWith('/text/')}
  class:timed={page.route.id === '/curriculum/papers/sit/[year]'} style:--focus-extra={focusHeight + 'px'}>
  <AppHeader {user} />
  <PracticeFocus bind:height={focusHeight} />
  <div class="page-shell" class:open={ask.open && paperLock.allowsAssistance}>
    <main id="main-content" tabindex="-1">
      {@render children()}
    </main>
    {#if paperLock.allowsAssistance}{#key user.id}<AskSurface />{/key}{/if}
  </div>
</div>

<style>
  .app { --ask-width: 328px; --app-header-height: calc(69px + var(--focus-extra, 0px)); }
  .app.workspace { --app-header-height: calc(48px + var(--focus-extra, 0px)); }
  .app.timed { --app-header-height: calc(52px + var(--focus-extra, 0px)); }
  main { min-width: 0; }
  .workspace main { min-height: calc(100dvh - var(--app-header-height)); }
  @media (min-width: 1180px) { .workspace .page-shell.open { padding-inline-end: var(--ask-width); } }
</style>
