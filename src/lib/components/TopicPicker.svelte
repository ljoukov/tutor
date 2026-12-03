<script lang="ts">
  import { goto } from '$app/navigation';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ListTree from '@lucide/svelte/icons/list-tree';
  import { courseLessons, courseStages } from '#lib/curriculum/course.js';

  let { selected }: { selected: string } = $props();
  let menu: HTMLDetailsElement;
  let trigger: HTMLElement;
  const groups = courseStages.map((stage) => ({
    ...stage, topics: courseLessons.filter((lesson) => lesson.stage === stage.id)
  }));

  function close() {
    menu.open = false;
    trigger.focus({ preventScroll: true });
  }
</script>

<svelte:window onpointerdown={(event) => { if (menu?.open && !event.composedPath().includes(menu)) menu.open = false; }}
  onkeydown={(event) => { if (event.key === 'Escape' && menu?.open) close(); }} />

<details class="picker" bind:this={menu}>
  <summary bind:this={trigger}><ListTree size={18} aria-hidden="true" />Topics <ChevronDown size={15} aria-hidden="true" /></summary>
  <nav class="outline" aria-label="Topics" data-sveltekit-reset="false">
    {#each groups as group (group.id)}
      <div>
        <h3>{group.title}</h3>
        {#each group.topics as topic (topic.id)}
          <a href={`/curriculum?topic=${topic.id}`} aria-current={topic.id === selected ? 'page' : undefined} onclick={close}>{topic.title}</a>
        {/each}
      </div>
    {/each}
  </nav>
</details>
<label class="compact">
  <ListTree size={18} aria-hidden="true" /><span aria-hidden="true">Topics</span><ChevronDown size={15} aria-hidden="true" />
  <select aria-label="Topics" value={selected} onchange={(event) => goto(`/curriculum?topic=${event.currentTarget.value}`, { reset: false })}>
    {#each groups as group (group.id)}
      <optgroup label={group.title}>
        {#each group.topics as topic (topic.id)}
          <option value={topic.id}>{topic.title}</option>
        {/each}
      </optgroup>
    {/each}
  </select>
</label>

<style>
  .picker, .compact { position: relative; }
  summary, .compact { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 44px; padding: .5rem .85rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); color: var(--ink); font-weight: 620; font-size: .94rem; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary:hover, .picker[open] summary { background: var(--hover); }
  .outline { position: absolute; top: calc(100% + .4rem); inset-inline-end: 0; z-index: 4; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1.1rem; width: min(37rem,75vw); max-height: min(36rem,65dvh); overflow: auto; padding: 1.1rem; background: var(--panel); border: 1px solid var(--line); border-radius: .55rem; box-shadow: var(--shadow); }
  h3 { font: 640 1rem/1.4 'Instrument Sans Variable', sans-serif; margin: 0 0 .4rem; }
  .outline a { display: block; padding: .44rem .5rem; border-inline-start: 2px solid transparent; color: var(--muted); text-decoration: none; line-height: 1.4; font-size: .9rem; }
  .outline a:hover { background: var(--hover); color: var(--ink); }
  .outline a[aria-current] { border-color: var(--link); background: var(--hover); color: var(--ink); font-weight: 625; }
  .compact { display: none; }
  @media (max-width: 740px) {
    .picker { display: none; } .compact { display: inline-flex; }
    select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; font-size: 1rem; cursor: pointer; }
    .compact:focus-within { outline: 2px solid var(--link); outline-offset: 2px; }
  }
</style>
