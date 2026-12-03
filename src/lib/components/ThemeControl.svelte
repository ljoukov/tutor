<script lang="ts">
  import { onMount } from 'svelte';
  import Check from '@lucide/svelte/icons/check';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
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

  export function collapse(restoreFocus = false) {
    if (!menu?.open) return false;
    menu.open = false;
    if (restoreFocus) trigger.focus();
    return true;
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

<details bind:this={menu} onfocusout={(event) => {
  if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) collapse();
}}>
  <summary bind:this={trigger} aria-label="Appearance">
    {#if preference === 'light'}<Sun size={17} aria-hidden="true" />
    {:else if preference === 'dark'}<Moon size={17} aria-hidden="true" />
    {:else}<Monitor size={17} aria-hidden="true" />{/if}
    <span>Appearance</span>
    <span class="current">{choices.find((choice) => choice.value === preference)?.label}</span>
    <ChevronDown size={13} aria-hidden="true" class="chevron" />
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
  summary {
    display: flex; align-items: center; gap: .5rem; list-style: none; cursor: pointer;
    min-height: 38px; border-radius: .3rem; padding: .4rem .6rem;
    color: var(--ink); font-size: .9rem; font-weight: 600;
  }
  summary::-webkit-details-marker { display: none; }
  summary:hover { background: var(--hover); }
  .current { margin-inline-start: auto; font-size: .82rem; font-weight: 500; color: var(--muted); }
  details[open] :global(.chevron) { transform: rotate(180deg); }
  fieldset { margin: 0 0 .2rem .9rem; padding: 0 0 0 .4rem; min-width: 0; border: 0; border-inline-start: 1px solid var(--line); }
  legend, input { position: absolute; width: 1px; height: 1px; padding: 0; clip-path: inset(50%); overflow: hidden; }
  label {
    display: grid; grid-template-columns: auto minmax(0, 1fr) 1rem; align-items: center; gap: .5rem;
    padding: .46rem .55rem; border-radius: .27rem; color: var(--ink); font-size: .9rem; cursor: pointer;
  }
  label:hover, label:has(input:checked) { background: var(--hover); }
  label:has(input:focus-visible) { outline: 2px solid var(--link); outline-offset: -2px; }
  @media (any-pointer: coarse) { summary, label { min-height: 44px; } }
</style>
