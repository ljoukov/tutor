<script lang="ts">
  import Bell from '@lucide/svelte/icons/bell';
  import Coffee from '@lucide/svelte/icons/coffee';
  import { getFocus } from '#lib/focus/context.svelte.ts';
  const focus = getFocus();
  function act(event: MouseEvent, action: () => void) {
    const menu = event.currentTarget instanceof Element ? event.currentTarget.closest('details') : null;
    if (menu) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
    action();
  }
</script>

<button type="button" onclick={(e) => act(e,() => focus.showSettings())}><Bell size={15} aria-hidden="true" />Practice reminders</button>
{#if focus.active}
  <button type="button" onclick={(e) => act(e,() => focus.takeBreak(!focus.paused))}><Coffee size={15} aria-hidden="true" />{focus.paused ? 'Resume practice' : 'Take a break'}</button>
{/if}

<style>
  button { display:flex; align-items:center; gap:.48rem; text-align:start; min-height:40px; width:100%; padding:.42rem .5rem; background:transparent; color:inherit; border:0; border-radius:.3rem; font:inherit; font-size:.88rem; cursor:pointer; }
  button:hover { background:var(--hover); }
  @media (any-pointer:coarse) { button { min-height:44px; } }
</style>
