<script lang="ts">
  import type { StudyDay } from '#lib/curriculum/types.ts';
  let { days, selectedDay, onSelect }: { days: StudyDay[]; selectedDay: number; onSelect?: (day: number) => void } = $props();
</script>

<div class="grid">
  {#each days as day (day.day)}
    {#if onSelect}
      <button class={day.kind} class:selected={day.day === selectedDay}
        aria-label={`Day ${day.day}: ${day.title}`}
        aria-pressed={day.day === selectedDay} onclick={() => onSelect?.(day.day)}>
        {String(day.day).padStart(2, '0')}
      </button>
    {:else}
      <a class={day.kind} class:selected={day.day === selectedDay} href={`/curriculum?day=${day.day}`}
        aria-label={`Day ${day.day}: ${day.title}`}>
        {String(day.day).padStart(2, '0')}
      </a>
    {/if}
  {/each}
</div>

<style>
  .grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .45rem; }
  .grid > :is(a, button) {
    display: grid; place-items: center; min-height: 42px; border-radius: .27rem; padding: .4rem;
    color: var(--grid-ink, var(--forest)); background: var(--grid-base, #ecf0e4); border: 1px solid var(--grid-line, #d9e1d2);
    line-height: 1; font-family: var(--mono); font-size: .78rem; text-decoration: none;
  }
  .grid > .mock { border-style: dashed; }
  .grid > .review { border-style: dotted; }
  .grid > .selected, .grid > :is(a, button):hover { background: var(--lime); color: #253124; border-color: #bacc89; }
</style>
