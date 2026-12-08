<script lang="ts">
  import Flame from '@lucide/svelte/icons/flame';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import type { Streaks } from '#lib/progress/activity.js';
  import { count, formatDay, reportUrl } from './format.js';

  let { streaks, uid, date, today, days }: {
    streaks: Streaks | null | undefined; uid: string; date: string | null; today: string | null; days: number;
  } = $props();

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const selected = $derived(streaks?.week.find((day) => day.date === date));
  const selectedLabel = $derived(selected?.credited ? 'Streak credited' : selected?.practised ? 'Streak day earned' : 'No first solves');
</script>

{#snippet streakCount(value: number | undefined)}
  {#if streaks === undefined}<span class="placeholder figure" aria-hidden="true"></span>
  {:else}{value === undefined ? '—' : count(value)}{/if}
{/snippet}

<section class="streaks" aria-labelledby="student-streak-title" aria-busy={streaks === undefined}>
  <div class="heading">
    <h2 id="student-streak-title">Streaks</h2>
    <p>
      {#if streaks === undefined}<span class="placeholder description" aria-hidden="true"></span>
      {:else if streaks === null}Streaks unavailable
      {:else}{selectedLabel}{/if}
    </p>
  </div>
  <div class="body">
    <dl>
      <div><dt>Day streak</dt><dd><Flame size={17} aria-hidden="true" />{@render streakCount(streaks?.dailyStreak)}</dd></div>
      <div><dt>Week streak</dt><dd><CalendarDays size={17} aria-hidden="true" />{@render streakCount(streaks?.weeklyStreak)}</dd></div>
    </dl>
    <ol class="week" aria-label="Streak days in the selected week">
      {#each weekdays as weekday, index (weekday)}
        {@const day = streaks?.week[index]}
        {@const mark = day?.credited ? 'Credit' : day?.practised ? 'Done' : '—'}
        {@const label = day && formatDay(day.date) + ' · ' +
          (date && day.date > date ? 'After report date' : day.credited ? 'Streak credited' : day.practised ? 'Streak day earned' : 'No first solves')}
        <li class:credited={day?.credited} class:practised={day?.practised} class:selected={day?.date && day.date === date}>
          {#if day && today && day.date <= today}
            <a href={reportUrl(uid, day.date, days)} aria-current={day.date === date ? 'date' : undefined} aria-label={label}>
              <strong>{weekday}</strong><span>{mark}</span>
            </a>
          {:else}
            <span class="day-label" aria-label={label}><strong>{weekday}</strong><span>{mark}</span></span>
          {/if}
        </li>
      {/each}
    </ol>
  </div>
</section>

<style>
  .streaks { border-block: 1px solid var(--line); padding: .85rem .1rem; margin-top: 1.15rem; }
  .heading { display: flex; align-items: center; justify-content: space-between; gap: .45rem; min-height: 2rem; }
  h2 { font-size: clamp(1.45rem, 2.6vw, 1.95rem); }
  .heading p { color: var(--muted); font-size: .82rem; margin: 0; white-space: nowrap; }
  .body { display: grid; grid-template-columns: minmax(12rem, .55fr) minmax(0, 1fr); align-items: center; gap: .8rem clamp(.8rem, 3vw, 2.6rem); }
  dl, .week { display: grid; margin: 0; }
  dl { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  dl div { display: flex; flex-direction: column-reverse; gap: .15rem; }
  dt { color: var(--muted); font-size: .84rem; }
  dd { display: flex; gap: .28rem; align-items: center; margin: 0; min-height: 1.9rem; font: 540 1.7rem/1 var(--display); font-variant-numeric: tabular-nums; }
  dd :global(svg) { color: var(--sage); flex: none; }
  dl div:first-child dd :global(svg) { color: var(--amber); }
  .week { list-style: none; padding: 0; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .24rem; }
  .week a, .day-label { display: grid; justify-items: center; align-content: center; gap: .1rem; border: 1px solid var(--line); border-radius: .33rem; min-height: 43px; color: var(--muted); text-decoration: none; font-size: .73rem; }
  .week strong { font-size: .75rem; font-weight: 600; }
  .week a:hover { background: var(--hover); }
  .week .selected a { border-color: var(--link); }
  .week .practised a { color: var(--sage); background: var(--sage-soft); }
  .week .credited a { color: var(--blue); background: var(--blue-soft); }
  .placeholder { display: block; border-radius: .24rem; background: var(--progress-track); }
  .description { width: 6rem; height: .7rem; }
  .figure { width: 1.2rem; height: .78rem; }
  @media (max-width: 640px) { .body { grid-template-columns: minmax(0, 1fr); } }
</style>
