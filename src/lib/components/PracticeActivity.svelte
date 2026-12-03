<script lang="ts">
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import Check from '@lucide/svelte/icons/check';
  import Flame from '@lucide/svelte/icons/flame';
  import Plus from '@lucide/svelte/icons/plus';
  import Trophy from '@lucide/svelte/icons/trophy';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { totals }: { totals?: { solved: number; available: number; attempted: number; submissions: number } } = $props();
  const practice = getProgress();
  const active = $derived(practice.activity);
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const goal = $derived(active.todaySolved === 0 ? '2 new solves for a streak day, 3 for bonus XP.'
    : active.todaySolved === 1 ? '1 more new problem for a streak day.'
    : active.todaySolved === 2 ? 'Streak day earned. One more for bonus XP.'
    : `${active.todaySolved} solved today · bonus XP earned.`);
</script>

<section class="activity" class:detailed={!!totals} aria-label="Practice activity">
  <dl class="counts" aria-label="Streaks and XP">
    <div><dt>Day streak</dt><dd><Flame size={17} aria-hidden="true" />{active.dailyStreak}</dd></div>
    <div><dt>Week streak</dt><dd><CalendarDays size={17} aria-hidden="true" />{active.weeklyStreak}</dd></div>
    <div><dt>Total XP</dt><dd><Trophy size={17} aria-hidden="true" />{active.points}</dd></div>
  </dl>
  {#if totals}
    <dl class="counts totals" aria-label="Practice totals">
      <div><dt>Solved</dt><dd>{totals.solved}<small> / {totals.available}</small></dd></div>
      <div><dt>Attempted</dt><dd>{totals.attempted}</dd></div>
      <div><dt>Submissions</dt><dd>{totals.submissions}</dd></div>
    </dl>
  {/if}
  <ol class="week" aria-label="This week">
    {#each active.week as day, i (day.date)}
      {@const current = day.date === active.today}
      {@const label = `${dateFormat.format(new Date(day.date + 'T12:00:00Z'))}${current ? ', today' : ''}, ${day.solved} solved${day.solved >= 2 ? ', streak day' : ''}${day.solved >= 3 ? ', bonus XP' : ''}`}
      <li class:current class:partial={day.solved === 1} class:qualified={day.solved >= 2} title={label}>
        <span class="sr">{label}</span>
        <span class="day" aria-hidden="true">{weekdays[i]}</span>
        <span class="stamp" aria-hidden="true">
          {#if day.solved >= 3}<Plus size={14} strokeWidth={3} />{:else if day.solved === 2}<Check size={14} strokeWidth={3} />{:else}<i></i>{/if}
        </span>
      </li>
    {/each}
  </ol>
  <div class="foot">
  <p class="goal">{goal}</p>
  {#if totals}
    <details>
      <summary>How XP and streaks work</summary>
      <p>Each first solve earns 1 XP. Two in a day earn a streak day. Your third solve earns 2 XP. One streak day keeps your Monday–Sunday week streak going.</p>
    </details>
  {/if}
  </div>
</section>

<style>
  .activity { min-inline-size: 0; }
  .detailed { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: .78rem clamp(.85rem, 2.2vw, 1.75rem); }
  .detailed .totals > div:first-child { padding-inline-start: clamp(.45rem, 2vw, .9rem); border-inline-start: 1px solid var(--line); }
  dd small { font-size: .8rem; color: var(--muted); font-weight: 500; letter-spacing: 0; }
  .detailed .week, .detailed .foot { margin: 0; padding-top: .7rem; border-top: 1px solid var(--line); }
  .detailed .goal { margin: 0; }
  .counts { margin: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .counts > div { display: flex; flex-direction: column-reverse; align-items: flex-start; gap: .3rem; padding-inline-start: clamp(.45rem, 2vw, .9rem); border-inline-start: 1px solid var(--line); }
  .counts > div:first-child { border: 0; padding-inline-start: 0; }
  dt { color: var(--muted); font-size: .9rem; font-weight: 520; }
  dd { margin: 0; display: flex; align-items: center; gap: .29rem; font: 520 2.15rem/1 var(--display); letter-spacing: -.035em; font-variant-numeric: tabular-nums; line-height: 1; }
  dd :global(svg) { color: var(--link); flex-shrink: 0; }
  .counts > div:nth-child(2) dd :global(svg) { color: var(--sage); }
  .counts > div:last-child dd :global(svg) { color: var(--amber); }
  .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); margin: .9rem 0 .5rem; padding: .65rem 0 0; border-top: 1px solid var(--line); list-style: none; }
  .week li { display: grid; justify-items: center; gap: .26rem; min-inline-size: 0; }
  .week .day { font-size: .78rem; font-weight: 550; color: var(--muted); }
  .week .current .day { color: var(--ink); font-weight: 740; }
  .stamp { display: grid; width: 1.5rem; height: 1.5rem; place-items: center; border-radius: 50%; color: var(--ink); border: 1px solid var(--line); }
  .stamp i { width: .22rem; height: .22rem; background: var(--line); border-radius: 100%; }
  .current .stamp { outline: 1px solid var(--link); outline-offset: 2px; }
  .partial .stamp i { width: .48rem; height: .48rem; background: var(--sage); }
  .qualified .stamp { background: var(--sage); border-color: var(--sage); color: var(--panel); }
  .goal { margin: .58rem 0 0; font-size: .92rem; line-height: 1.48; color: var(--ink); }
  details { margin: .3rem 0 0; color: var(--muted); font-size: .9rem; line-height: 1.48; }
  summary { cursor: pointer; width: fit-content; padding-block: .34rem; text-underline-offset: .2em; }
  summary:hover { text-decoration: underline; }
  .detailed dd { font-size: clamp(2.45rem, 4vw, 3.6rem); }
  .detailed dd small { font-family: 'Instrument Sans Variable', sans-serif; font-size: .92rem; }
  @media (max-width: 690px) {
    .detailed { grid-template-columns: minmax(0, 1fr); gap: .65rem; }
    .detailed .totals { border-top: 1px solid var(--line); padding-top: .65rem; }
    .detailed .totals > div:first-child { padding: 0; border: 0; }
    .detailed .foot { padding: 0; border: 0; }
  }
  @media (any-pointer: coarse) { summary { min-height: 44px; padding-block: .8rem; } }
  .sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
