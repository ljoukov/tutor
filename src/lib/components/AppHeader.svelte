<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { ChartNoAxesColumnIncreasing, ChevronDown, CodeXml, Files, ListOrdered, LogIn, MessageCircle } from '@lucide/svelte';
  import ThemeControl from '#lib/components/ThemeControl.svelte';
  import HeaderProgress from '#lib/components/HeaderProgress.svelte';
  import PracticeToolbar from '#lib/components/workbench/PracticeToolbar.svelte';
  import { getAsk } from '#lib/tutor/context.svelte.ts';
  import type { Learner } from '#lib/auth/types.ts';

  let { user, authConfigured }: { user: Learner | null; authConfigured: boolean } = $props();
  const ask = getAsk();
  const practiceId = $derived(page.params.id && page.url.pathname.startsWith('/practice/') ? page.params.id : null);
  const returnTo = $derived(page.url.pathname + page.url.search + page.url.hash);
  const initial = $derived(user ? [...user.name.trim()][0]?.toUpperCase() ?? 'U' : '');
  let navMenu = $state<HTMLDetailsElement>(), accountMenu = $state<HTMLDetailsElement>();
  const links = [
    { href: '/', text: 'Practice', Icon: CodeXml },
    { href: '/curriculum', text: 'Curriculum', Icon: ListOrdered },
    { href: '/papers', text: 'Papers', Icon: Files },
    { href: '/progress', text: 'Progress', Icon: ChartNoAxesColumnIncreasing }
  ];

  function active(href: string) {
    return href === '/' ? page.url.pathname === '/' || !!practiceId : page.url.pathname.startsWith(href);
  }

  function closeMenus(event?: MouseEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
    for (const menu of [accountMenu, navMenu]) {
      if (!menu?.open) continue;
      if (event instanceof MouseEvent && event.target instanceof Node && menu.contains(event.target)) continue;
      menu.open = false;
      if (event instanceof KeyboardEvent) menu.querySelector('summary')?.focus();
    }
  }
  afterNavigate(() => closeMenus());
</script>

<svelte:window onclick={closeMenus} onkeydown={closeMenus} />
{#snippet account()}
  {#if user}
    <span class="email">{user.email}</span>
    <form method="POST" action={`/auth/logout?returnTo=${encodeURIComponent(returnTo)}`} data-sveltekit-reload>
      <button type="submit">Sign out</button>
    </form>
  {:else if authConfigured}
    <a class="menu-link" href={`/auth/start?returnTo=${encodeURIComponent(returnTo)}`} data-sveltekit-reload data-sveltekit-preload-data="false">Sign in with Google</a>
  {/if}
{/snippet}

<a href="#main-content" class="button skip-link">Skip to content</a>
<header class:workspace={!!practiceId}>
  <div class="bar">
    {#if practiceId}
      <details class="site-menu" bind:this={navMenu}>
        <summary aria-label="BIO navigation">
          <span class="logo" aria-hidden="true"><CodeXml size={19} strokeWidth={2.1} /></span><span class="bio-label">BIO</span><ChevronDown size={13} aria-hidden="true" />
        </summary>
        <div class="dropdown">
          <nav aria-label="Main navigation">
            {#each links as { href, text, Icon } (href)}
              <a {href} aria-current={active(href) ? 'page' : undefined}><Icon size={16} aria-hidden="true" />{text}</a>
            {/each}
          </nav>
          <div class="compact-account">
            {@render account()}
            <div class="appearance"><span>Appearance</span><ThemeControl /></div>
          </div>
        </div>
      </details>
      <PracticeToolbar questionId={practiceId} />
    {:else}
      <a class="wordmark" href="/" aria-label="BIO home">
        <span class="logo" aria-hidden="true"><CodeXml size={20} strokeWidth={2.1} /></span>BIO
      </a>
      <nav class="primary" aria-label="Main navigation">
        {#each links as { href, text, Icon } (href)}
          <a {href} aria-current={active(href) ? 'page' : undefined}><Icon size={16} strokeWidth={1.7} aria-hidden="true" /><span>{text}</span></a>
        {/each}
      </nav>
    {/if}
    <div class="controls">
      <HeaderProgress />
      <button type="button" class="ask" aria-expanded={ask.open} aria-controls="bio-ask" onclick={() => ask.open ? ask.hide() : ask.show()}>
        <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />Ask
      </button>
      <div class="utilities">
        {#if user}
          <details class="account" bind:this={accountMenu}>
            <summary aria-label={`Google account for ${user.name}`}><span class="avatar" aria-hidden="true">{initial}</span><span class="account-name">{user.name}</span><ChevronDown size={13} aria-hidden="true" /></summary>
            <div class="dropdown account-dropdown">{@render account()}</div>
          </details>
        {:else if authConfigured}
          <a class="signin" aria-label="Sign in with Google" data-sveltekit-reload data-sveltekit-preload-data="false"
            href={`/auth/start?returnTo=${encodeURIComponent(returnTo)}`}><LogIn size={16} aria-hidden="true" /><span>Sign in<span class="google-label"> with Google</span></span></a>
        {/if}
        <ThemeControl />
      </div>
    </div>
  </div>
</header>

<style>
  header { position: sticky; top: 0; z-index: 8; background: var(--panel); border-block-end: 1px solid var(--line); }
  .bar { width: min(1380px, 100% - clamp(2rem, 6vw, 5.5rem)); margin-inline: auto; height: 68px; display: flex; align-items: center; gap: clamp(1rem, 3vw, 2.7rem); }
  .workspace { color: var(--editor-ink); background: var(--editor-toolbar); border-color: var(--editor-line); }
  .workspace .bar { height: 47px; width: calc(100% - 1rem); gap: .55rem; }
  .wordmark, .site-menu > summary { display: inline-flex; align-items: center; gap: .6rem; color: inherit; text-decoration: none; font-size: 1.17rem; font-weight: 750; letter-spacing: -.035em; white-space: nowrap; min-height: 44px; }
  .logo { display: grid; place-items: center; width: 35px; height: 35px; color: var(--on-accent); background: var(--accent); border-radius: .4rem; }
  .workspace .logo { width: 30px; height: 30px; }
  .primary { display: flex; align-self: stretch; gap: .45rem; margin-inline: auto; }
  .primary a { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .94rem; font-weight: 620; text-decoration: none; padding: 0 .7rem; border-block: 2px solid transparent; }
  .primary a:hover { color: var(--ink); background: var(--hover); }
  .primary a[aria-current] { color: var(--ink); border-bottom-color: var(--accent); }
  .controls, .utilities { display: flex; align-items: center; gap: .75rem; }
  .controls { margin-inline-start: auto; }
  .ask, .signin, summary { display: inline-flex; min-height: 40px; align-items: center; gap: .38rem; color: inherit; font-size: .86rem; font-weight: 650; text-decoration: none; white-space: nowrap; cursor: pointer; }
  .ask { min-height: 34px; padding-inline: .65rem; border: 1px solid var(--line); border-radius: .42rem; background: transparent; color: var(--sage); }
  .workspace .ask { color: var(--editor-pass); border-color: var(--editor-line); }
  .ask:hover, .ask[aria-expanded='true'] { background: var(--sage-soft); }
  .account, .site-menu { position: relative; flex: none; }
  summary { list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .avatar { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; color: var(--on-accent); background: var(--accent); }
  .account-name { max-width: 6rem; overflow: hidden; text-overflow: ellipsis; }
  .dropdown { position: absolute; inset-block-start: 100%; z-index: 9; min-width: 11rem; padding: .35rem; color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: .45rem; box-shadow: var(--shadow); }
  .account-dropdown { inset-inline-end: 0; }
  .dropdown :is(a, button), .appearance { display: flex; align-items: center; gap: .55rem; min-height: 40px; width: 100%; border: 0; padding: .45rem .55rem; border-radius: .3rem; color: var(--ink); background: none; font-size: .88rem; text-decoration: none; text-align: start; }
  .dropdown :is(a, button):hover { background: var(--hover); }
  .appearance { justify-content: space-between; }
  .email { display: block; margin: .4rem .55rem; font-size: .82rem; color: var(--muted); overflow-wrap: anywhere; }
  .compact-account { display: none; }
  @media (max-width: 1000px) {
    .bar { display: grid; grid-template-columns: minmax(0,1fr) auto; width: calc(100% - 1.4rem); height: auto; gap: .18rem .4rem; padding-top: .33rem; }
    .primary { grid-column: 1/-1; grid-row: 2; width: 100%; justify-content: space-between; margin: 0; }
    .primary a { min-height: 39px; padding-inline: .18rem; gap: .28rem; font-size: .83rem; }
    .controls { grid-column: 2; grid-row: 1; gap: .4rem; }
    .workspace .bar { display: flex; padding-top: 0; }
    .workspace .utilities { display: none; }
    .compact-account { display: block; margin-top: .25rem; padding-top: .25rem; border-top: 1px solid var(--line); }
    .google-label { display: none; }
  }
  @media (max-width: 500px) {
    .workspace .bar { gap: .22rem; width: calc(100% - .5rem); }
    .workspace .bio-label { display: none; }
    .site-menu > summary { gap: .1rem; }
    .workspace .logo { width: 24px; height: 26px; }
    .workspace .ask { padding-inline: .28rem; gap: .2rem; font-size: .8rem; }
    .account-name { display: none; }
  }
  @media (max-width: 400px) { .primary a :global(svg), .signin span { display: none; } .signin { width: 32px; justify-content: center; } .controls, .utilities { gap: .3rem; } }
  @media (any-pointer: coarse) { .ask,.signin,summary,.dropdown :is(a,button),.primary a { min-height: 44px; } }
</style>
