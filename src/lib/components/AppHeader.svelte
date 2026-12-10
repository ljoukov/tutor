<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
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

  let { user, fullscreenAvailable, fullscreenActive, toggleFullscreen }: {
    user: Learner; fullscreenAvailable: boolean; fullscreenActive: boolean; toggleFullscreen: () => void;
  } = $props();
  const fullscreenLabel = $derived(fullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen');
  const ask = getAsk();
  const practice = getProgress();
  const commands = getWorkspaceCommands();
  const paperLock = getPaperLock();
  const practiceId = $derived(page.params.id && page.url.pathname.startsWith('/practice/') ? page.params.id : null);
  const inSitting = $derived(page.route.id === '/curriculum/papers/sit/[year]');
  const written = $derived(page.data.writtenSubject);
  const textBack = $derived(page.url.pathname.startsWith('/text/') ? page.data.textBack : undefined);
  const workspace = $derived(!!(practiceId || textBack));
  const timedResource = $derived(practiceId ?? (written && !paperLock.active ? 'written:' + written.id : null));
  const evaluation = $derived(practiceId ? commands.current : undefined);
  const evaluating = $derived(Boolean(evaluation?.busy && evaluation.questionId === practiceId));
  const finishedAt = $derived.by(() => {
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
    return href === '/' ? path === '/' || workspace || paper : !paper && path.startsWith(href);
  }

  function closeMenus(event?: MouseEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
    if (!navMenu?.open) return;
    if (event instanceof MouseEvent && event.target instanceof Node && navMenu.contains(event.target)) return;
    navMenu.open = false;
    if (event instanceof KeyboardEvent) navMenu.querySelector('summary')?.focus();
  }
  function closeNavigationAndFocus() {
    closeMenus();
    navMenu?.querySelector('summary')?.focus({ preventScroll: true });
  }
  afterNavigate(() => closeMenus());
</script>

{#snippet fullscreenMenuItem(closeAndFocus: () => void)}
  {#if fullscreenAvailable}
    <button class="fullscreen-menu" type="button" onclick={() => {
      closeAndFocus();
      toggleFullscreen();
    }}>
      {#if fullscreenActive}<Minimize size={16} aria-hidden="true" />{:else}<Maximize size={16} aria-hidden="true" />{/if}
      {fullscreenLabel}
    </button>
  {/if}
{/snippet}

<svelte:window onclick={closeMenus} onkeydown={closeMenus} />
<a href="#main-content" class="button skip-link">Skip to content</a>
<header class:workspace class:sitting={inSitting} class:written={!!written && !textBack}>
  <div class="bar">
    {#if workspace}
      <details class="site-menu" bind:this={navMenu}>
        <summary aria-label="BIO navigation">
          <span class="logo" aria-hidden="true"><CodeXml size={19} strokeWidth={2.1} /></span><span class="bio-label">BIO</span><ChevronDown size={13} aria-hidden="true" />
        </summary>
        <div class="dropdown">
          <nav aria-label="Main navigation">
            {#each links as { href, text, Icon } (href)}
              <a {href} aria-current={active(href) ? 'page' : undefined}><Icon size={16} aria-hidden="true" />{text}</a>
            {/each}
            {#if practiceId && page.data.bankReturn}
              <a href={page.data.bankReturn}><List size={16} aria-hidden="true" />Problem bank</a>
            {/if}
            {@render fullscreenMenuItem(closeNavigationAndFocus)}
          </nav>
          <div class="menu-progress"><HeaderProgress /></div>
          {#if paperLock.allowsAssistance}<div class="practice-actions"><FocusMenu /></div>{/if}
        </div>
      </details>
      {#if practiceId}<PracticeToolbar questionId={practiceId} />
      {:else if textBack}<a class="text-back" href={textBack.href} title={'Back to ' + textBack.label}><ArrowLeft size={16} aria-hidden="true" /><span>{textBack.label}</span></a>{/if}
    {:else}
      <a class="wordmark" href="/" aria-label="BIO home">
        <span class="logo" aria-hidden="true"><CodeXml size={20} strokeWidth={2.1} /></span>BIO
      </a>
      {#if inSitting}<span class="exam-label">Paper practice</span>{:else}
      <nav class="primary" aria-label="Main navigation">
        {#each links as { href, text, Icon } (href)}
          <a {href} aria-current={active(href) ? 'page' : undefined}><Icon size={16} strokeWidth={1.7} aria-hidden="true" /><span>{text}</span></a>
        {/each}
      </nav>
      {/if}
    {/if}
    <div class="controls">
      {#if !inSitting}<div class="bar-progress"><HeaderProgress /></div>{/if}
      {#if timedResource}
        <ProblemTime account={user.id} resource={timedResource} {evaluating} {finishedAt} />
      {/if}
      {#if practiceId}
        <button class="fullscreen" class:available={fullscreenAvailable} type="button" disabled={!fullscreenAvailable}
          aria-label={fullscreenLabel} title={fullscreenLabel} onclick={toggleFullscreen}>
          {#if fullscreenActive}<Minimize size={17} aria-hidden="true" />{:else}<Maximize size={17} aria-hidden="true" />{/if}
        </button>
      {/if}
      {#if paperLock.active}
        {#if page.url.pathname !== `/curriculum/papers/sit/${paperLock.active.year}`}
          <a class="ask" href={`/curriculum/papers/sit/${paperLock.active.year}`}>Resume paper</a>
        {/if}
      {:else}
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
      <AccountMenu {user} learnerSettings>
        {#snippet children(closeAndFocus)}
          {#if !workspace}
            {@render fullscreenMenuItem(closeAndFocus)}
            {#if paperLock.allowsAssistance}<FocusMenu />{/if}
          {/if}
        {/snippet}
      </AccountMenu>
    </div>
  </div>
</header>

<style>
  header { position: sticky; top: 0; z-index: 8; background: var(--panel); border-block-end: 1px solid var(--line); }
  .bar { width: min(1380px, 100% - clamp(2rem, 6vw, 5.5rem)); margin-inline: auto; height: 68px; display: flex; align-items: center; gap: clamp(1rem, 3vw, 2.7rem); }
  .exam-label { color:var(--muted); font-size:.93rem; }
  .sitting .bar { height:51px; display:flex; padding-top:0; }
  .sitting .controls { margin-left:auto; }
  .workspace { color: var(--editor-ink); background: var(--editor-toolbar); border-color: var(--editor-line); }
  .workspace { --clock-ink: var(--editor-ink); --clock-muted: var(--editor-muted); --clock-hover: var(--editor-active); --clock-panel: var(--editor-panel); --clock-line: var(--editor-line); }
  .workspace .bar { height: 47px; width: calc(100% - 1rem); gap: .55rem; }
  .text-back { display:flex; align-items:center; gap:.4rem; min-width:0; min-height:44px; padding:0 .4rem; font-size:.86rem; font-weight:620; text-decoration:none; }
  .text-back:hover { text-decoration:underline; }
  .text-back :global(svg) { flex:none; }
  .text-back span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .wordmark, .site-menu > summary { display: inline-flex; align-items: center; gap: .6rem; color: inherit; text-decoration: none; font-size: 1.17rem; font-weight: 750; letter-spacing: -.035em; white-space: nowrap; min-height: 44px; }
  .logo { display: grid; place-items: center; width: 35px; height: 35px; color: var(--on-accent); background: var(--accent); border-radius: .4rem; }
  .workspace .logo { width: 30px; height: 30px; }
  .primary { display: flex; align-self: stretch; gap: .45rem; margin-inline: auto; }
  .primary a { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .94rem; font-weight: 620; text-decoration: none; padding: 0 .7rem; border-block: 2px solid transparent; }
  .primary a:hover { color: var(--ink); background: var(--hover); }
  .primary a[aria-current] { color: var(--ink); border-bottom-color: var(--accent); }
  .controls { display: flex; align-items: center; gap: .75rem; }
  .controls { margin-inline-start: auto; }
  .menu-progress { display: none; }
  .ask, summary { display: inline-flex; min-height: 40px; align-items: center; gap: .38rem; color: inherit; font-size: .86rem; font-weight: 650; text-decoration: none; white-space: nowrap; cursor: pointer; }
  .ask { min-height: 34px; padding-inline: .65rem; border: 1px solid var(--line); border-radius: .42rem; background: transparent; color: var(--sage); }
  .workspace .ask { color: var(--editor-pass); border-color: var(--editor-line); }
  header:not(.workspace) button.ask { inline-size: 4.25rem; justify-content: center; }
  .ask:hover, .ask[aria-expanded='true'] { background: var(--sage-soft); }
  .fullscreen { display: grid; place-items: center; inline-size: 34px; block-size: 34px; padding: 0;
    border: 1px solid var(--editor-line); border-radius: .42rem; color: var(--editor-ink); background: transparent; visibility: hidden; }
  .fullscreen.available { visibility: visible; }
  .fullscreen:hover { background: var(--editor-active); }
  .ask:disabled { color: var(--muted); cursor: default; background: transparent; }
  .ask :global(.status-spin) { animation: paper-status-spin .85s linear infinite; }
  @keyframes paper-status-spin { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .ask :global(.status-spin) { animation: none; } }
  .site-menu { position: relative; flex: none; }
  summary { list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .dropdown { position: absolute; inset-block-start: 100%; z-index: 9; min-width: 11rem; padding: .35rem; color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: .45rem; box-shadow: var(--shadow); }
  .workspace .dropdown { max-block-size: calc(100dvh - 3.65rem); overflow: auto; overscroll-behavior: contain; }
  .dropdown a, .fullscreen-menu { display: flex; align-items: center; gap: .55rem; min-height: 40px; width: 100%; border: 0; padding: .45rem .55rem; border-radius: .3rem; color: var(--ink); background: none; font-size: .88rem; text-decoration: none; text-align: start; }
  .dropdown a:hover, .fullscreen-menu:hover { background: var(--hover); }
  .practice-actions { border-top:1px solid var(--line); margin-top:.25rem; padding-top:.25rem; }
  @media (min-width: 1001px) {
    header:not(.workspace, .sitting) .bar { display: grid; grid-template-columns: 1fr auto 1fr; column-gap: 1rem; }
    .wordmark { justify-self: start; }
    .primary a { inline-size: 6.85rem; justify-content: center; padding-inline: .25rem; }
  }
  @media (max-width: 1000px) {
    .bar { display: grid; grid-template-columns: minmax(0,1fr) auto; width: calc(100% - 1.4rem); height: auto; gap: .18rem .4rem; padding-top: .33rem; }
    .primary { grid-column: 1/-1; grid-row: 2; width: 100%; justify-content: space-between; margin: 0; }
    .primary a { min-height: 39px; padding-inline: .18rem; gap: .28rem; font-size: .83rem; }
    .controls { grid-column: 2; grid-row: 1; gap: .4rem; }
    .workspace .bar { display: flex; padding-top: 0; }
  }
  @media (max-width: 500px) {
    .workspace .bar-progress, .written .bar-progress { display: none; }
    .menu-progress { display: block; padding-inline: .55rem; border-block-start: 1px solid var(--line); }
    .written { --clock-detail-offset: -4.8rem; }
    .workspace .bar { gap: .22rem; width: calc(100% - .5rem); }
    .workspace .bio-label { display: none; }
    .site-menu > summary { gap: .1rem; min-width: 44px; }
    .workspace .logo { width: 24px; height: 26px; }
    .workspace .ask { padding-inline: .28rem; gap: .2rem; font-size: .8rem; }
  }
  @media (max-width: 740px) { .fullscreen { display: none; } }
  @media (max-width: 400px) { .primary a :global(svg) { display: none; } .controls { gap: .3rem; } }
  @media (max-width: 360px) {
    .workspace button.ask { min-width: 44px; justify-content: center; }
    .workspace button.ask span { display: none; }
    .workspace .bar, .workspace .controls { gap: .12rem; }
  }
  @media (any-pointer: coarse) {
    .ask, summary, .dropdown a, .fullscreen-menu, .primary a { min-height: 44px; }
    .fullscreen { inline-size: 44px; block-size: 44px; }
  }
</style>
