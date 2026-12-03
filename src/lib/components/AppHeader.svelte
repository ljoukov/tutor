<script lang="ts">
  import { page } from '$app/state';
  import { ChartNoAxesColumnIncreasing, CodeXml, Files, ListOrdered } from '@lucide/svelte';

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
  </div>
</header>

<style>
  header { background: var(--panel); border-bottom: 1px solid var(--line); }
  .bar { width: min(1380px, 100% - clamp(2rem, 6vw, 5.5rem)); margin-inline: auto; min-height: 68px; display: flex; align-items: center; gap: clamp(1rem, 5vw, 4rem); }
  .wordmark { display: flex; align-items: center; gap: .6rem; color: var(--ink); text-decoration: none; white-space: nowrap; font-size: 1.17rem; font-weight: 750; letter-spacing: -.035em; }
  .wordmark-light { font-weight: 530; margin-left: .2rem; }
  .logo { display: grid; place-items: center; width: 35px; height: 35px; color: var(--lime); background: var(--forest); border-radius: .4rem; }
  nav { display: flex; align-items: stretch; gap: .45rem; align-self: stretch; margin-inline: auto; }
  nav a { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .91rem; font-weight: 620; text-decoration: none; padding: 0 .8rem; border-block: 2px solid transparent; }
  nav a:hover { color: var(--leaf); background: #f2f4e9; }
  nav a[aria-current] { color: var(--forest); border-bottom-color: var(--leaf); }
  @media (max-width: 640px) {
    .bar { align-items: start; flex-direction: column; gap: .55rem; padding-top: .65rem; width: calc(100% - 2rem); }
    nav { width: 100%; margin: 0; justify-content: space-between; gap: .2rem; }
    nav a { padding: .65rem .18rem; gap: .28rem; font-size: .83rem; }
  }
</style>
