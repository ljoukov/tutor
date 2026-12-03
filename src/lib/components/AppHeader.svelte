<script lang="ts">
  import { page } from '$app/state';
  import { ChartNoAxesColumnIncreasing, ChevronDown, CodeXml, Files, ListOrdered, LogIn } from '@lucide/svelte';
  import ThemeControl from '#lib/components/ThemeControl.svelte';
  import type { Learner } from '#lib/auth/types.js';

  let { user, authConfigured }: { user: Learner | null; authConfigured: boolean } = $props();
  const returnTo = $derived(page.url.pathname + page.url.search);
  const initial = $derived(user ? [...user.name.trim()][0]?.toUpperCase() ?? 'U' : '');

  const links = [
    { href: '/', text: 'Practice', Icon: CodeXml },
    { href: '/curriculum', text: 'Curriculum', Icon: ListOrdered },
    { href: '/papers', text: 'Papers', Icon: Files },
    { href: '/progress', text: 'Progress', Icon: ChartNoAxesColumnIncreasing }
  ];

  function active(href: string, pathname: string) {
    return href === '/' ? pathname === '/' || pathname.startsWith('/practice/') : pathname.startsWith(href);
  }
</script>

<a href="#main-content" class="button skip-link">Skip to content</a>
<header>
  <div class="bar">
    <a class="wordmark" href="/" aria-label="BIO Tutor home">
      <span class="logo" aria-hidden="true"><CodeXml size={21} strokeWidth={2.1} /></span>
      <span>BIO<span class="wordmark-light">Tutor</span></span>
    </a>
    <nav aria-label="Main navigation">
      {#each links as { href, text, Icon } (href)}
        <a {href} aria-current={active(href, page.url.pathname) ? 'page' : undefined}>
          <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
          <span>{text}</span>
        </a>
      {/each}
    </nav>
    <div class="controls">
      {#if user}
        <details class="account">
          <summary aria-label="Google account for {user.name}">
            <span class="avatar" aria-hidden="true">{initial}</span>
            <span class="account-name">{user.name}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <div class="account-menu">
            <span class="email">{user.email}</span>
            <form method="POST" action="/auth/logout" data-sveltekit-reload>
              <input type="hidden" name="returnTo" value={returnTo} />
              <button type="submit">Sign out</button>
            </form>
          </div>
        </details>
      {:else if authConfigured}
        <a class="signin" aria-label="Sign in with Google" data-sveltekit-reload data-sveltekit-preload-data="false"
          href={`/auth/start?returnTo=${encodeURIComponent(returnTo)}`}>
          <LogIn size={16} aria-hidden="true" />
          <span>Sign in<span class="google-label"> with Google</span></span>
        </a>
      {/if}
      <ThemeControl />
    </div>
  </div>
</header>

<style>
  header { background: var(--panel); border-bottom: 1px solid var(--line); }
  .bar { width: min(1380px, 100% - clamp(2rem, 6vw, 5.5rem)); margin-inline: auto; min-height: 68px; display: flex; align-items: center; gap: clamp(1rem, 4vw, 3rem); }
  .wordmark { display: flex; align-items: center; gap: .6rem; color: var(--ink); text-decoration: none; white-space: nowrap; font-size: 1.17rem; font-weight: 750; letter-spacing: -.035em; }
  .wordmark-light { font-weight: 530; margin-left: .2rem; }
  .logo { display: grid; place-items: center; width: 35px; height: 35px; color: var(--on-accent); background: var(--accent); border-radius: .4rem; }
  nav { display: flex; align-items: stretch; gap: .45rem; align-self: stretch; margin-inline: auto; }
  nav a { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .91rem; font-weight: 620; text-decoration: none; padding: 0 .8rem; border-block: 2px solid transparent; }
  nav a:hover { color: var(--ink); background: var(--hover); }
  nav a[aria-current] { color: var(--ink); border-bottom-color: var(--accent); }
  .controls { display: flex; align-items: center; justify-content: end; gap: .65rem; margin-left: auto; }
  .signin, .account { flex-shrink: 0; }
  .signin, summary { display: flex; min-height: 40px; align-items: center; gap: .42rem; color: var(--ink); font-size: .875rem; font-weight: 650; text-decoration: none; white-space: nowrap; }
  .signin:hover { text-decoration: underline; text-underline-offset: .2em; }
  .account { position: relative; }
  summary { cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  .avatar { width: 29px; height: 29px; display: grid; place-items: center; border-radius: 50%; color: var(--on-accent); background: var(--accent); }
  .account-name { max-width: 8rem; overflow: hidden; text-overflow: ellipsis; }
  .account-menu { position: absolute; top: 100%; right: 0; z-index: 5; min-width: 160px; padding: .65rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); box-shadow: var(--shadow); }
  .email { display: block; padding: .2rem .45rem .5rem; color: var(--muted); font-size: .86rem; }
  .account-menu button { text-align: left; width: 100%; padding: .48rem; border: 0; border-radius: .25rem; color: var(--ink); background: transparent; }
  .account-menu button:hover { background: var(--hover); }
  @media (max-width: 780px) {
    .bar { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .45rem .5rem; padding-top: .6rem; width: calc(100% - 2rem); }
    nav { grid-column: 1 / -1; grid-row: 2; width: 100%; margin: 0; justify-content: space-between; gap: .2rem; }
    .controls { grid-column: 2; grid-row: 1; gap: .35rem; }
    nav a { padding: .65rem .18rem; gap: .28rem; font-size: .83rem; }
    .signin { font-size: .8rem; }
    .account-name { max-width: 6rem; }
  }
  @media (max-width: 360px) {
    nav a :global(svg) { display: none; }
    nav a { min-height: 44px; }
    .google-label { display: none; }
    .controls { gap: .5rem; }
  }
</style>
