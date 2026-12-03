<script lang="ts">
  import { courseLessons, courseStages } from '#lib/curriculum/course.js';

  let { active, darkBackdrop = false }: { active: string; darkBackdrop?: boolean } = $props();
</script>

<ol class="map" class:backdrop={darkBackdrop} aria-label="Course stages">
  {#each courseStages as stage, index (stage.id)}
    {@const first = courseLessons.find((lesson) => lesson.stage === stage.id)}
    {#if first}
      <li>
        <a class:current={stage.id === active} href={`/curriculum?topic=${first.id}`}
          aria-current={stage.id === active ? 'step' : undefined}>
          <span class="step">{String(index + 1).padStart(2, '0')}</span>
          <span>{stage.title}</span>
        </a>
      </li>
    {/if}
  {/each}
</ol>

<style>
  .map { list-style: none; padding: 0; margin: 0; display: grid; gap: .48rem; }
  .map a { display: flex; align-items: center; gap: .65rem; padding: .47rem .55rem; min-height: 42px; text-decoration: none; border-radius: .32rem; font-size: .91rem; font-weight: 620; color: var(--ink); border: 1px solid var(--line); background: var(--panel); }
  .map .step { font: 500 .75rem var(--mono); color: var(--muted); }
  .map a:hover, .map a.current { background: var(--hover); border-color: var(--link); }
  .backdrop a { color: var(--hero-ink); background: var(--hero-grid); border-color: var(--hero-line); }
  .backdrop .step { color: var(--hero-muted); }
  .backdrop a:hover, .backdrop a.current { color: var(--on-accent); background: var(--accent); border-color: var(--accent); }
  .backdrop a:hover .step, .backdrop a.current .step { color: currentColor; }
</style>
