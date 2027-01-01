<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ChartNoAxesColumnIncreasing from '@lucide/svelte/icons/chart-no-axes-column-increasing';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import CodeXml from '@lucide/svelte/icons/code-xml';
  import List from '@lucide/svelte/icons/list';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  import Maximize from '@lucide/svelte/icons/maximize';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Minimize from '@lucide/svelte/icons/minimize';
  import AccountMenu from '#lib/components/AccountMenu.svelte';
  import NewYear from '#lib/components/NewYear.svelte';
  import HeaderProgress from '#lib/components/HeaderProgress.svelte';
  import ProblemTime from '#lib/components/ProblemTime.svelte';
  import FocusMenu from '#lib/components/focus/FocusMenu.svelte';
  import PracticeToolbar from '#lib/components/workbench/PracticeToolbar.svelte';
  import { getWorkspaceCommands } from '#lib/components/workbench/commands.svelte.ts';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { earliestSolve } from '#lib/progress/model.js';
  import { getAsk } from '#lib/tutor/context.svelte.ts';
  import type { Learner } from '#lib/auth/types.ts';

  let { user, onBreak, showAsk }: { user: Learner; onBreak: boolean; showAsk: boolean } = $props();
  const screen = getStudyScreen();
  const fullscreenActive = $derived(screen.mode.fullscreen);
  const fullscreenAvailable = $derived(fullscreenActive || (screen.mode.available && !screen.mode.standalone));
  const fullscreenLabel = $derived(fullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen');
  const ask = getAsk();
  const practice = getProgress();
  const commands = getWorkspaceCommands();
  const paperLock = getPaperLock();
  const practiceId = $derived(page.route.id === '/practice/[id]' ? page.params.id : null);
  const inSitting = $derived(page.route.id === '/curriculum/papers/sit/[year]');
  const textBack = $derived(page.url.pathname.startsWith('/text/') ? page.data.textBack : undefined);
  const workspace = $derived(!!practiceId || page.url.pathname.startsWith('/text/'));
  const browsing = $derived(['/', '/progress', '/progress/history', '/curriculum', '/curriculum/papers'].includes(page.url.pathname));
  const canUpdate = $derived(browsing && paperLock.allowsAssistance && !ask.open && !ask.unfinished &&
    practice.syncStatus === 'synced' && !practice.hasPendingAttempts);
  const reloadBlocked = $derived(inSitting || paperLock.active ? 'Finish your paper first.'
    : practice.hasPendingAttempts ? 'Waiting for your submission to sync.' : undefined);
  const evaluation = $derived(practiceId ? commands.current : undefined);
  const evaluating = $derived(Boolean(evaluation?.waitingForTests && evaluation.questionId === practiceId));
  const firstSolvedAt = $derived.by(() => {
    const record = practiceId ? practice.progress[practiceId] : undefined;
    if (!record?.solved) return undefined;
    const first = earliestSolve(record.firstSolved, record.best, record.latest);
    const timestamp = Date.parse(first?.recordedAt ?? '');
    return Number.isFinite(timestamp) ? timestamp : undefined;
  });
  let navMenu = $state<HTMLDetailsElement>();
  const links = [
    { href: '/', text: 'Practice', Icon: CodeXml },
    { href: '/curriculum', text: 'Explore', Icon: BookOpen },
    { href: '/progress', text: 'Progress', Icon: ChartNoAxesColumnIncreasing }
  ];

  function active(href: string) {
    const path = page.url.pathname;
    const paper = path === '/curriculum/papers' || path.startsWith('/curriculum/papers/');
    return href === '/' ? path === '/' || path.startsWith('/practice/') || workspace || paper : !paper && path.startsWith(href);
  }

  function closeMenus(event?: MouseEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
    if (!navMenu?.open) return;
    if (event instanceof MouseEvent && event.target instanceof Node && navMenu.contains(event.target)) return;
    navMenu.open = false;
    if (event instanceof KeyboardEvent) navMenu.querySelector('summary')?.focus();
  }
  afterNavigate(() => closeMenus());
</script>

<svelte:window onclick={closeMenus} onkeydown={closeMenus} />
<a href="#main-content" class="button skip-link">Skip to content</a>
<header class:workspace class:sitting={inSitting}>
  <div class="bar">
    <details class="site-menu" bind:this={navMenu}>
      <summary aria-label="BIO navigation">
        <span class="logo" aria-hidden="true"><CodeXml size={19} strokeWidth={2.1} />{#if !inSitting && !workspace}<NewYear />{/if}</span><span class="bio-label">BIO</span><ChevronDown size={13} aria-hidden="true" />
      </summary>
      <div class="dropdown">
        <nav aria-label="Main navigation">
          {#each links as { href, text, Icon } (href)}
            <a {href} data-release-link aria-current={active(href) ? 'page' : undefined}><Icon size={16} aria-hidden="true" />{text}</a>
          {/each}
          {#if practiceId && page.data.bankReturn}
            <a href={page.data.bankReturn}><List size={16} aria-hidden="true" />Problem bank</a>
          {/if}
        </nav>
        {#if workspace && paperLock.allowsAssistance && screen.allowed}<div class="practice-actions"><FocusMenu /></div>{/if}
      </div>
    </details>
    {#if workspace}
      {#if practiceId && screen.allowed && !onBreak}<div class="header-tools"><PracticeToolbar questionId={practiceId} /></div>
      {:else if textBack}<a class="text-back" href={textBack.href} title={'Back to ' + textBack.label}><ArrowLeft size={16} aria-hidden="true" /><span>{textBack.label}</span></a>{/if}
    {:else}
      <a class="wordmark" href="/" aria-label="BIO home" data-release-link>
        <span class="logo" aria-hidden="true"><CodeXml size={20} strokeWidth={2.1} />{#if !inSitting}<NewYear />{/if}</span>BIO
      </a>
      {#if inSitting}<span class="exam-label">Paper practice</span>{:else}
      <nav class="primary" aria-label="Main navigation">
        {#each links as { href, text, Icon } (href)}
          <a {href} data-release-link aria-current={active(href) ? 'page' : undefined}><Icon size={16} strokeWidth={1.7} aria-hidden="true" /><span>{text}</span></a>
        {/each}
      </nav>
      {/if}
    {/if}
    <div class="controls">
      {#if practiceId}
        <ProblemTime account={user.id} resource={practiceId} paused={!screen.allowed || onBreak} {evaluating} {firstSolvedAt} />
      {/if}
      <HeaderProgress studying={workspace || inSitting || !!paperLock.active} />
      <button class="fullscreen" class:apple={screen.mode.appleMobile} type="button" disabled={!fullscreenAvailable}
        aria-label={fullscreenLabel} title={fullscreenAvailable ? fullscreenLabel : 'Fullscreen is unavailable'} onclick={screen.toggle}>
        {#if fullscreenActive}<Minimize size={17} aria-hidden="true" />{:else}<Maximize size={17} aria-hidden="true" />{/if}
      </button>
      <div class="assistance-slot">
        {#if paperLock.active}
          {#if page.url.pathname !== `/curriculum/papers/sit/${paperLock.active.year}`}
            <a class="ask" aria-label="Resume paper" href={`/curriculum/papers/sit/${paperLock.active.year}`}><BookOpen size={16} aria-hidden="true" /><span>Resume</span></a>
          {/if}
        {:else if showAsk}
          {@const waiting = paperLock.status === 'loading'}
          <button type="button" class="ask" disabled={!paperLock.allowsAssistance} aria-busy={waiting}
            aria-label={paperLock.allowsAssistance ? 'Ask' : waiting ? 'Checking paper status' : 'Paper status unavailable'}
            title={paperLock.status === 'unavailable' ? 'Paper status unavailable' : undefined}
            aria-expanded={ask.open} aria-controls={paperLock.allowsAssistance ? 'bio-ask' : undefined}
            onclick={() => { if (paperLock.allowsAssistance) ask.open ? ask.hide() : ask.show(); }}>
            {#if waiting}
              <LoaderCircle size={16} class="status-spin" aria-hidden="true" />
            {:else}
              <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />
            {/if}
            <span>Ask</span>
          </button>
        {/if}
      </div>
      {#key screen.allowed}<AccountMenu {user} learnerSettings {canUpdate} {reloadBlocked} onReload={() => ask.hide()}>
        {#snippet children()}
          {#if !workspace && paperLock.allowsAssistance && screen.allowed}<FocusMenu />{/if}
        {/snippet}
      </AccountMenu>{/key}
    </div>
  </div>
</header>

<style>
  header { position: sticky; top: 0; z-index: 8; background: var(--panel); border-block-end: 1px solid var(--line); }
  .bar { width: calc(100% - 1rem); margin-inline: auto; height: var(--app-bar-height, 47px); display: flex; align-items: center; gap: clamp(.5rem, 2.2vw, 1.6rem); }
  .exam-label { color:var(--muted); font-size:.93rem; }
  .workspace { color: var(--editor-ink); background: var(--editor-toolbar); border-color: var(--editor-line); }
  .workspace { --clock-ink: var(--editor-ink); --clock-muted: var(--editor-muted); --clock-hover: var(--editor-active); --clock-panel: var(--editor-panel); --clock-line: var(--editor-line); }
  .workspace .bar { gap: .55rem; }
  .text-back { display:flex; align-items:center; gap:.4rem; min-width:0; min-height:44px; padding:0 .4rem; font-size:.86rem; font-weight:620; text-decoration:none; }
  .text-back:hover { text-decoration:underline; }
  .text-back :global(svg) { flex:none; }
  .text-back span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .wordmark, .site-menu > summary { display: inline-flex; align-items: center; gap: .6rem; color: inherit; text-decoration: none; font-size: 1.17rem; font-weight: 750; letter-spacing: -.035em; white-space: nowrap; min-height: 44px; }
  .logo { position: relative; display: grid; place-items: center; width: 30px; height: 30px; color: var(--on-accent); background: var(--accent); border-radius: .4rem; }
  .primary { display: flex; align-self: stretch; gap: .45rem; margin-inline: auto; }
  .primary a { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .94rem; font-weight: 620; text-decoration: none; padding: 0 .7rem; border-block: 2px solid transparent; }
  .primary a:hover { color: var(--ink); background: var(--hover); }
  .primary a[aria-current] { color: var(--ink); border-bottom-color: var(--accent); }
  .controls { display: flex; flex: none; align-items: center; gap: .65rem; margin-inline-start: auto; }
  .assistance-slot { flex: none; inline-size: 4.9rem; display: grid; align-self: stretch; align-items: center; }
  .header-tools { display: flex; flex: 1; min-inline-size: 0; }
  .ask, summary { display: inline-flex; min-height: 40px; align-items: center; gap: .38rem; color: inherit; font-size: .86rem; font-weight: 650; text-decoration: none; white-space: nowrap; cursor: pointer; }
  .ask { justify-content: center; inline-size: 100%; min-height: 34px; padding-inline: .4rem; border: 1px solid var(--line); border-radius: .42rem; background: transparent; color: var(--sage); }
  .workspace .ask { color: var(--editor-pass); border-color: var(--editor-line); }
  .ask:hover, .ask[aria-expanded='true'] { background: var(--sage-soft); }
  .fullscreen { display: grid; place-items: center; inline-size: 34px; block-size: 34px; padding: 0;
    border: 1px solid var(--line); border-radius: .42rem; color: var(--ink); background: transparent; }
  .workspace .fullscreen { border-color: var(--editor-line); color: var(--editor-ink); }
  .fullscreen:hover:not(:disabled) { background: var(--hover); }
  .workspace .fullscreen:hover:not(:disabled) { background: var(--editor-active); }
  .fullscreen:disabled { opacity: .45; cursor: default; }
  .fullscreen.apple { visibility: hidden; }
  @supports (-webkit-touch-callout: none) { .fullscreen { display: none; } }
  .ask:disabled { color: var(--muted); cursor: default; background: transparent; }
  .ask :global(.status-spin) { animation: paper-status-spin .85s linear infinite; }
  @keyframes paper-status-spin { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .ask :global(.status-spin) { animation: none; } }
  .site-menu { display: none; position: relative; flex: none; }
  .workspace .site-menu { display: block; }
  summary { list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .dropdown { position: absolute; inset-block-start: 100%; z-index: 9; min-width: 11rem; padding: .35rem; color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: .45rem; box-shadow: var(--shadow); }
  .dropdown { max-block-size: calc(100dvh - 3.65rem); overflow: auto; overscroll-behavior: contain; }
  .dropdown a { display: flex; align-items: center; gap: .55rem; min-height: 40px; width: 100%; border: 0; padding: .45rem .55rem; border-radius: .3rem; color: var(--ink); background: none; font-size: .88rem; text-decoration: none; text-align: start; }
  .dropdown a:hover { background: var(--hover); }
  .practice-actions { border-top:1px solid var(--line); margin-top:.25rem; padding-top:.25rem; }
  @media (min-width: 1001px) {
    header:not(.workspace, .sitting) .bar { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); column-gap: .5rem; }
    .wordmark { justify-self: start; }
    .primary a { inline-size: 6.85rem; justify-content: center; padding-inline: .25rem; }
  }
  @media (max-width: 1000px) {
    .site-menu { display: block; }
    .primary, .wordmark { display: none; }
    .controls { gap: .4rem; }
  }
  @media (max-width: 540px) {
    .bar, .workspace .bar { width: calc(100% - .5rem); gap: .15rem; }
    .controls { gap: .17rem; }
    .header-tools, .exam-label, .bio-label, .ask span { display: none; }
    .site-menu > summary { gap: .12rem; min-width: 44px; justify-content: center; }
    .logo { width: 25px; height: 26px; }
    .assistance-slot, .fullscreen { inline-size: 44px; }
    .ask { padding-inline: 0; }
    .text-back { padding-inline: .18rem; }
    .workspace { --clock-detail-offset: -8.25rem; }
  }
  @media (max-width: 360px) { .controls { gap: 1px; } }
  @media (any-pointer: coarse) {
    .ask, summary, .dropdown a, .primary a { min-height: 44px; }
    .fullscreen { inline-size: 44px; block-size: 44px; }
  }
</style>
