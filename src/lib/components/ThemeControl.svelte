<script lang="ts">
  import { onMount } from 'svelte';
  import Check from '@lucide/svelte/icons/check';
  import Monitor from '@lucide/svelte/icons/monitor';
  import Moon from '@lucide/svelte/icons/moon';
  import Sun from '@lucide/svelte/icons/sun';

  type Theme = 'system' | 'light' | 'dark';
  const storageKey = 'bio-tutor:theme';
  const group = $props.id();
  const choices = [
    { value: 'system', label: 'System', Icon: Monitor },
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon }
  ] as const;

  let preference = $state<Theme>('system');
  let menu: HTMLDetailsElement;
  let trigger: HTMLElement;

  function showTheme(value: string | undefined | null) {
    preference = value === 'light' || value === 'dark' ? value : 'system';
    if (preference === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = preference;
  }

  function select(value: Theme) {
    showTheme(value);
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // The current selection still applies if browser storage is unavailable.
    }
  }

  function closeMenu() {
    menu.open = false;
    trigger.focus();
  }

  onMount(() => {
    showTheme(document.documentElement.dataset.theme);
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) showTheme(event.newValue);
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  });
</script>

<svelte:window onpointerdown={(event) => { if (menu?.open && !event.composedPath().includes(menu)) menu.open = false; }}
  onkeydown={(event) => { if (event.key === 'Escape' && menu?.open) closeMenu(); }} />

<details bind:this={menu}>
  <summary bind:this={trigger} aria-label="Appearance" title="Appearance">
    {#if preference === 'light'}<Sun size={17} aria-hidden="true" />
    {:else if preference === 'dark'}<Moon size={17} aria-hidden="true" />
    {:else}<Monitor size={17} aria-hidden="true" />{/if}
  </summary>
  <fieldset>
    <legend>Appearance</legend>
    {#each choices as { value, label, Icon } (value)}
      <label>
        <input type="radio" name={group} {value} checked={preference === value} onchange={() => select(value)} />
        <Icon size={15} aria-hidden="true" />
        <span>{label}</span>
        {#if preference === value}<Check size={15} aria-hidden="true" />{/if}
      </label>
    {/each}
  </fieldset>
</details>

<style>
  details { position: relative; flex-shrink: 0; }
  summary {
    display: grid; place-items: center; list-style: none; cursor: pointer;
    width: 37px; height: 37px; border: 1px solid var(--line); border-radius: .45rem;
    color: var(--muted); background: var(--panel);
  }
  summary::-webkit-details-marker { display: none; }
  summary:hover, details[open] summary { background: var(--hover); color: var(--ink); }
  fieldset {
    position: absolute; inset: calc(100% + .42rem) 0 auto auto; z-index: 6;
    margin: 0; padding: .35rem; min-width: 9.6rem; border: 1px solid var(--line); border-radius: .42rem;
    background: var(--panel); box-shadow: var(--shadow);
  }
  legend, input { position: absolute; width: 1px; height: 1px; padding: 0; clip-path: inset(50%); overflow: hidden; }
  label {
    display: grid; grid-template-columns: auto minmax(0, 1fr) 1rem; align-items: center; gap: .5rem;
    padding: .46rem .55rem; border-radius: .27rem; color: var(--ink); font-size: .9rem; cursor: pointer;
  }
  label:hover, label:has(input:checked) { background: var(--hover); }
  label:has(input:focus-visible) { outline: 2px solid var(--link); outline-offset: -2px; }
  @media (any-pointer: coarse) { summary { width: 44px; height: 44px; } label { min-height: 44px; } }
</style>
