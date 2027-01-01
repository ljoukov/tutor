<script lang="ts">
  import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
  import { navigating } from '$app/state';
  import { onMount } from 'svelte';
  import { online } from 'svelte/reactivity/window';
  import { reloadBlocker, saveForReload, watchRelease } from '#lib/release.js';
  import Refresh from '@lucide/svelte/icons/refresh-cw';
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import LogOut from '@lucide/svelte/icons/log-out';
  import Settings from '@lucide/svelte/icons/settings';
  import type { Snippet } from 'svelte';
  import type { Learner } from '#lib/auth/types.js';
  import ThemeControl from './ThemeControl.svelte';
  import PythonSettingsDialog from './PythonSettingsDialog.svelte';

  let { user, children, learnerSettings = false, canUpdate = true, reloadBlocked, onReload }: {
    user: Learner;
    canUpdate?: boolean;
    reloadBlocked?: string;
    onReload?: () => void;
    children?: Snippet<[closeAndFocus: () => void]>;
    learnerSettings?: boolean;
  } = $props();
  // The server can change during a navigation. Compare against the JS we are actually running.
  const build = __BIO_BUILD__;
  let watcher: ReturnType<typeof watchRelease>;
  let candidate = $state<string | null>(null);
  const available = $derived(canUpdate && candidate);
  const blocked = $derived(online.current === false ? 'Connect to the internet to reload.'
    : reloadBlocked || reloadBlocker());
  let saveFailed = $state(false);
  let checking = $state(false);
  let intent = 0;
  const lastAttempt = 'bio:release-navigation:' + build.version;
  onMount(() => {
    watcher = watchRelease(build.version, version => { candidate = version; });
    return () => { intent++; watcher.destroy(); };
  });

  // A rollout can serve another old document. Never force a reload on page load,
  // and leave subsequent clicks alone for a while if that happened.
  function recentlyTried() {
    try { return Date.now() - Number(sessionStorage.getItem(lastAttempt)) < 15 * 60_000; }
    catch { return true; }
  }
  function reloadApp() {
    if (checking || blocked || !menu.open || navigating.to || document.hidden || !navigator.onLine) return;
    saveFailed = !saveForReload();
    if (saveFailed) return;
    onReload?.();
    location.reload();
  }
  async function applyUpdate(destination?: URL) {
    const request = ++intent;
    const expected = candidate;
    const owner = user.id;
    const source = location.href;
    checking = true;
    // An unreachable release marker must not hold ordinary navigation hostage.
    let timeout: number | undefined;
    const version = await Promise.race([
      watcher.check(),
      new Promise<null>(resolve => { timeout = window.setTimeout(() => resolve(null), destination ? 1200 : 8000); })
    ]);
    window.clearTimeout(timeout);
    if (request !== intent) return;
    checking = false;
    if (location.href !== source || owner !== user.id || navigating.to || document.hidden) return;
    if (version && version === expected && available === version && navigator.onLine && !document.querySelector('dialog[open]')) {
      try { sessionStorage.setItem(lastAttempt, String(Date.now())); } catch { /* manual updates still work */ }
      if (destination) location.assign(destination.href);
      else if (menu.open) location.reload();
    } else if (destination) {
      await goto(destination);
    }
  }
  beforeNavigate(nav => {
    intent++;
    checking = false;
    if (!available || nav.type !== 'link' || nav.willUnload || nav.shallow || !nav.to ||
        !(nav.event.target instanceof Element) || !nav.event.target.closest('a[data-release-link]') || recentlyTried()) return;
    nav.cancel();
    void applyUpdate(nav.to.url);
  });
  const formatBuildDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const titleId = $props.id();
  const initials = $derived(user.name.trim().split(/\s+/u)
    .filter((_, i, words) => i === 0 || i === words.length - 1)
    .map((word) => [...word][0] ?? '').join('').toLocaleUpperCase());
  let menu: HTMLDetailsElement;
  let trigger: HTMLElement;
  let confirmation: HTMLDialogElement;
  let cancel: HTMLButtonElement;
  let appearance: ReturnType<typeof ThemeControl>;
  let settingsDialog = $state<ReturnType<typeof PythonSettingsDialog>>();
  let copyStatus = $state<'idle' | 'copied' | 'failed'>('idle');

  async function copyAccount() {
    copyStatus = 'idle';
    try {
      await navigator.clipboard.writeText([
        'Name: ' + user.name,
        'Email: ' + user.email,
        'User ID: ' + user.id,
        'BIO version: v' + build.version,
        ...(build.commit ? ['Commit: ' + build.commit] : []),
        'Built (UTC): ' + build.builtAt,
        'Copied at (UTC): ' + new Date().toISOString()
      ].join('\n'));
      if (menu.open) copyStatus = 'copied';
    } catch {
      if (menu.open) copyStatus = 'failed';
    }
  }
  function closeMenu() {
    appearance?.collapse();
    if (menu) menu.open = false;
  }
  function closeAndFocus() {
    closeMenu();
    trigger.focus({ preventScroll: true });
  }
  function confirmLogout() {
    closeMenu();
    confirmation.showModal();
    cancel.focus();
  }
  function openSettings() {
    closeMenu();
    settingsDialog?.show();
  }
  afterNavigate(({ from }) => { if (from) closeMenu(); });
</script>

<svelte:window onpointerdown={(event) => {
  if (menu?.open && !event.composedPath().includes(menu)) closeMenu();
}} onkeydown={(event) => {
  if (event.key === 'Escape' && menu?.open && !appearance.collapse(true)) closeAndFocus();
}} />

<details bind:this={menu} ontoggle={() => {
  if (!menu.open) {
    appearance?.collapse();
    copyStatus = 'idle';
    saveFailed = false;
  }
}} onfocusout={(event) => {
  if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) closeMenu();
}}>
  <summary bind:this={trigger} aria-label={'Account for ' + user.name} title={available ? 'Update available' : 'Account'}>
    <span class="avatar" aria-hidden="true">{initials}</span>
    {#if available}<span class="update-dot" aria-hidden="true"></span>{/if}
  </summary>
  <div class="drop">
    <div class="account-details">
      <button type="button" class="identity" aria-label={'Copy account details for ' + user.name} title="Copy account details" onclick={copyAccount}>
        <strong>{user.name}</strong><span>{user.email}</span>
        {#if copyStatus === 'copied'}<Check size={16} aria-hidden="true" />
        {:else}<Copy size={16} aria-hidden="true" />{/if}
      </button>
      <span class="copy-status" class:failed={copyStatus === 'failed'} role="status">
        {#if copyStatus === 'copied'}Copied to clipboard{:else if copyStatus === 'failed'}Couldn’t copy. Try again.{/if}
      </span>
    </div>
    <div class="extras">
      {#if available}
        <button type="button" class="settings update" aria-busy={checking} onclick={() => { if (!checking) void applyUpdate(); }}>
          <Refresh size={16} aria-hidden="true" />{checking ? 'Checking…' : 'Update BIO to v' + available}
        </button>
      {:else}
        <button type="button" class="settings reload" disabled={!!blocked || checking}
          aria-describedby={blocked || saveFailed ? titleId + '-reload' : undefined} onclick={reloadApp}>
          <Refresh size={16} aria-hidden="true" />Reload app
        </button>
        {#if blocked || saveFailed}
          <div class="reason" role="status" id={titleId + '-reload'}>{blocked || 'Couldn’t save your draft. Copy your work before leaving.'}</div>
        {/if}
      {/if}
      {#if learnerSettings}<button type="button" class="settings" onclick={openSettings}><Settings size={16} aria-hidden="true" />Settings</button>{/if}
      <ThemeControl bind:this={appearance} />
      {@render children?.(closeAndFocus)}
    </div>
    <button type="button" class="logout" onclick={confirmLogout}><LogOut size={16} aria-hidden="true" />Log out</button>
    <div class="build">
      v{build.version} · Built <time datetime={build.builtAt}>{formatBuildDate.format(new Date(build.builtAt))}</time>
      {#if build.commit} · <code title={build.commit}>{build.commit.slice(0, 7)}</code>{/if}
    </div>
  </div>
</details>
{#if learnerSettings}{#key user.id}<PythonSettingsDialog bind:this={settingsDialog} onclose={() => trigger?.focus()} />{/key}{/if}
<dialog bind:this={confirmation} aria-labelledby={titleId} onclose={() => trigger?.focus()}>
  <h2 id={titleId}>Log out?</h2>
  <p>{user.email}</p>
  <form method="POST" action="/auth/logout" data-sveltekit-reload>
    <button type="button" class="cancel" bind:this={cancel} onclick={() => confirmation.close()}>Cancel</button>
    <button type="submit" class="confirm">Log out</button>
  </form>
</dialog>

<style>
  details { position: relative; flex: none; }
  summary { display: grid; place-items: center; width: 38px; height: 38px; list-style: none; border-radius: 50%; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  .avatar { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: var(--on-accent); font-size: .77rem; font-weight: 680; line-height: 1; }
  summary:hover .avatar, details[open] .avatar { outline: 1px solid var(--link); outline-offset: 2px; }
  .drop { position: absolute; inset: calc(100% + .2rem) 0 auto auto; z-index: 12; width: min(16.5rem, calc(100vw - 1.6rem)); max-height: calc(100dvh - 5rem); overflow-y: auto; padding: .35rem; border-radius: .5rem; border: 1px solid var(--line); background: var(--panel); color: var(--ink); box-shadow: var(--shadow); }
  .account-details { padding-block-end: .15rem; border-block-end: 1px solid var(--line); }
  .identity { display: grid; width: 100%; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .2rem .55rem; padding: .55rem .6rem; border: 0; border-radius: .3rem; background: transparent; color: inherit; text-align: start; overflow-wrap: anywhere; }
  .identity:hover { background: var(--hover); }
  .identity strong, .identity span { grid-column: 1; }
  .identity :global(svg) { grid-column: 2; grid-row: 1 / 3; color: var(--muted); }
  .identity strong { font-size: .95rem; font-weight: 650; }
  .identity span, p { color: var(--muted); font-size: .85rem; }
  .copy-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .copy-status.failed { position: static; display: block; width: auto; height: auto; clip-path: none; padding: 0 .6rem .35rem; color: var(--editor-error); font-size: .8rem; }
  .extras { border-block-end: 1px solid var(--line); padding-block: .2rem; }
  button { cursor: pointer; font: inherit; }
  .settings { display: flex; align-items: center; gap: .48rem; width: 100%; min-height: 40px; padding: .42rem .5rem; border: 0; border-radius: .3rem; text-align: start; background: transparent; color: inherit; font-size: .88rem; }
  .settings:hover { background: var(--hover); }
  .settings.update { color:var(--link); font-weight:650; }
  .settings.reload, .settings.update { min-height: 44px; }
  .reload:disabled { color: var(--muted); cursor: default; background: none; }
  .reason { color: var(--muted); font-size: .8rem; padding: 0 .5rem .45rem 2rem; }
  .update-dot { position:absolute; top:2px; right:2px; width:12px; height:12px; background:var(--sage); border:2px solid var(--panel); border-radius:50%; }
  .logout { width: 100%; display: flex; align-items: center; gap: .5rem; margin-top: .18rem; padding: .5rem .6rem; min-height: 38px; color: var(--editor-error); background: transparent; border: 0; border-radius: .3rem; text-align: start; font-size: .9rem; font-weight: 620; }
  .logout:hover { background: var(--editor-error-bg); }
  .build { border-block-start: 1px solid var(--line); padding: .5rem .6rem .25rem; color: var(--muted); font-size: .72rem; }
  .build code { font-family: var(--mono); }
  dialog { width: min(21rem, calc(100% - 2rem)); margin: auto; padding: 1.35rem; background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: .65rem; box-shadow: var(--shadow); }
  dialog::backdrop { background: #10171d72; }
  h2 { font-size: 1.65rem; }
  p { margin: .55rem 0 1.25rem; overflow-wrap: anywhere; }
  form { display: flex; justify-content: end; gap: .55rem; }
  form button { min-height: 40px; padding: .45rem .85rem; border: 1px solid var(--line); border-radius: .4rem; font-size: .9rem; font-weight: 620; }
  .cancel { background: var(--panel); color: var(--ink); }
  .cancel:hover { background: var(--hover); }
  .confirm { background: var(--editor-error-bg); color: var(--editor-error); border-color: currentColor; }
  @media (any-pointer:coarse) { summary { width:44px; height:44px; } button,.logout,form button { min-height:44px; } }
</style>
