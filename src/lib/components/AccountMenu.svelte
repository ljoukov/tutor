<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import LogOut from '@lucide/svelte/icons/log-out';
  import type { Snippet } from 'svelte';
  import type { Learner } from '#lib/auth/types.js';
  import ThemeControl from './ThemeControl.svelte';

  let { user, children }: { user: Learner; children?: Snippet } = $props();
  const titleId = $props.id();
  const initials = $derived(user.name.trim().split(/\s+/u)
    .filter((_, i, words) => i === 0 || i === words.length - 1)
    .map((word) => [...word][0] ?? '').join('').toLocaleUpperCase());
  let menu: HTMLDetailsElement;
  let trigger: HTMLElement;
  let confirmation: HTMLDialogElement;
  let cancel: HTMLButtonElement;
  let appearance: ReturnType<typeof ThemeControl>;

  function closeMenu() {
    appearance?.collapse();
    if (menu) menu.open = false;
  }
  function confirmLogout() {
    closeMenu();
    confirmation.showModal();
    cancel.focus();
  }
  afterNavigate(({ from }) => { if (from) closeMenu(); });
</script>

<svelte:window onpointerdown={(event) => {
  if (menu?.open && !event.composedPath().includes(menu)) closeMenu();
}} onkeydown={(event) => {
  if (event.key === 'Escape' && menu?.open && !appearance.collapse(true)) { closeMenu(); trigger.focus(); }
}} />

<details bind:this={menu} ontoggle={() => { if (!menu.open) appearance?.collapse(); }} onfocusout={(event) => {
  if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) closeMenu();
}}>
  <summary bind:this={trigger} aria-label={'Account for ' + user.name} title="Account">
    <span class="avatar" aria-hidden="true">{initials}</span>
  </summary>
  <div class="drop">
    <div class="identity"><strong>{user.name}</strong><span>{user.email}</span></div>
    <div class="extras">
      <ThemeControl bind:this={appearance} />
      {@render children?.()}
    </div>
    <button type="button" class="logout" onclick={confirmLogout}><LogOut size={16} aria-hidden="true" />Log out</button>
  </div>
</details>
<dialog bind:this={confirmation} aria-labelledby={titleId} onclose={() => trigger.focus()}>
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
  .identity { display: grid; gap: .2rem; padding: .55rem .6rem .7rem; border-block-end: 1px solid var(--line); overflow-wrap: anywhere; }
  .identity strong { font-size: .95rem; font-weight: 650; }
  .identity span, p { color: var(--muted); font-size: .85rem; }
  .extras { border-block-end: 1px solid var(--line); padding-block: .2rem; }
  button { cursor: pointer; font: inherit; }
  .logout { width: 100%; display: flex; align-items: center; gap: .5rem; margin-top: .18rem; padding: .5rem .6rem; min-height: 38px; color: var(--editor-error); background: transparent; border: 0; border-radius: .3rem; text-align: start; font-size: .9rem; font-weight: 620; }
  .logout:hover { background: var(--editor-error-bg); }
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
