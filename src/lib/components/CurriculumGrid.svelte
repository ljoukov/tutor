<script lang="ts">
  import type { StudyDay } from '#lib/curriculum/types.ts';
  let { days, selectedDay }: { days: StudyDay[]; selectedDay: number } = $props();
</script>

<div class="grid">
  {#each days as day (day.day)}
    <a class={day.kind} class:selected={day.day === selectedDay} href={`/curriculum?day=${day.day}`}
      aria-label={`Day ${day.day}: ${day.title}`}>
      {String(day.day).padStart(2, '0')}
    </a>
  {/each}
</div>

<style>
  .grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .45rem; }
  .grid > a {
    display: grid; place-items: center; min-height: 42px; border-radius: .27rem; padding: .4rem;
    color: var(--grid-ink, var(--ink)); background: var(--grid-base, var(--soft)); border: 1px solid var(--grid-line, var(--line));
    line-height: 1; font-family: var(--mono); font-size: .78rem; text-decoration: none;
  }
  .grid > .mock { border-style: dashed; }
  .grid > .review { border-style: dotted; }
  .grid > a:hover { border-color: var(--accent); }
  .grid > .selected { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
</style>
