<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Info from '@lucide/svelte/icons/info';
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import Star from '@lucide/svelte/icons/star';
  import { bonusTarget } from '#lib/progress/activity.js';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { loading }: { loading: boolean } = $props();
  const practice = getProgress();
  const active = $derived(practice.activity);
  const id = $props.id();
  let explain = $state(false);
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const todayCredited = $derived(active.week.some((day) => day.date === active.today && day.credited));
  const remaining = $derived(bonusTarget - active.todaySolved);
  const goal = $derived(todayCredited ? 'Streak credited today'
    : !active.todayQualified ? active.dailyStreak ? 'Solve a new problem to keep your streak' : 'Solve a new problem to start a streak'
    : remaining <= 0 ? 'Bonus earned today · +1 XP'
    : remaining + (remaining === 1 ? ' solve' : ' solves') + ' to bonus XP');
</script>

{#snippet count(value: number)}
  <dd>
    {#if loading}<span class="skeleton" aria-hidden="true"></span>{:else}{value}{/if}
  </dd>
{/snippet}

<section class="activity" aria-label="Streaks and XP" aria-busy={loading}>
  <div class="daily">
    <svg class="fire" viewBox="0 0 102 118" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + '-ember'} x1="32%" y1="0" x2="67%" y2="100%">
          <stop stop-color="#ffb336"/><stop offset=".45" stop-color="#ff6524"/><stop offset="1" stop-color="#ce2419"/>
        </linearGradient>
        <linearGradient id={id + '-core'} x1="50%" y1="0" x2="44%" y2="100%">
          <stop stop-color="#fff188"/><stop offset=".6" stop-color="#ffb013"/><stop offset="1" stop-color="#ff6813"/>
        </linearGradient>
      </defs>
      <ellipse cx="51" cy="108" rx="29" ry="3" fill="#b74611" opacity=".22" style="filter:blur(2px)"/>
      <path fill="#ffab23" d="m16 25 5-12 3 8-6 8Zm66-9 2 5 6 2-6 2-2 5-2-5-5-2 5-2ZM3 55l4-8 1 6-3 6Z"/>
      <path fill="#fa5b23" d="m69 6 5 5-1 6-5-6Zm24 41 3-8 3 5-2 8Z"/>
      <path fill={'url(#' + id + '-ember)'} d="M42 3 60 16 71 34 72 50 80 34 89 53 93 69 86 88 70 101 51 106 32 103 17 92 9 75 11 57 26 33 25 48 29 55 36 38 45 23Z"/>
      <path fill="#ffcb58" d="M42 3 60 16 55 26Z"/>
      <path fill="#ff7920" d="M42 3 55 26 45 23Z"/>
      <path fill="#ffac19" d="M45 23 55 26 36 38Z"/>
      <path fill="#ff4e17" d="M55 26 71 34 72 50Z"/>
      <path fill="#e93713" d="M55 26 72 50 62 69Z"/>
      <path fill="#ff922d" d="M36 38 55 26 29 55Z"/>
      <path fill="#ff9e31" d="M11 57 26 33 25 48Z"/>
      <path fill="#fa4b19" d="M25 48 29 55 20 67Z"/>
      <path fill="#ff7e12" d="M11 57 20 67 9 75Z"/>
      <path fill="#f03c0b" d="M9 75 20 67 32 103 17 92Z"/>
      <path fill="#c32316" d="M17 92 27 89 32 103Z"/>
      <path fill="#ffab32" d="M80 34 89 53 72 50Z"/>
      <path fill="#f9420b" d="M72 50 89 53 82 70Z"/>
      <path fill="#e63513" d="M82 70 93 69 86 88Z"/>
      <path fill="#b51f1a" d="M82 70 86 88 70 101 51 106Z"/>
      <path fill="#ed3c0d" d="M72 50 82 70 70 94 62 69Z"/>
      <path fill={'url(#' + id + '-core)'} d="M54 30 61 49 60 60 66 67 72 54 79 72 73 89 63 99 51 106 35 98 24 85 20 67 29 55 29 69 44 47Z"/>
      <path fill="#ffcb2e" d="M54 30 44 47 50 62Z"/>
      <path fill="#ff8a05" d="M61 49 60 60 66 67 62 80 50 62Z"/>
      <path fill="#ffdf50" d="M20 67 29 55 29 69 35 87Z"/>
      <path fill="#ff9006" d="M20 67 35 87 35 98 24 85Z"/>
      <path fill="#ff9c06" d="M72 54 79 72 65 86Z"/>
      <path fill="#ffce1e" d="M79 72 73 89 63 99 65 86Z"/>
      <path fill="#fff27e" d="M51 106 38 96 33 82 45 68 49 56 57 71 58 81 65 74 67 88 62 98Z"/>
      <path fill="#fffce1" d="M51 106 42 94 45 85 53 76 58 90 56 100Z"/>
      <path fill="#ffcf30" d="M49 56 45 68 33 82 45 78Z"/>
      <path fill="#ffe04e" d="M58 81 65 74 67 88 56 100Z"/>
    </svg>
    <dl><dt>Day streak</dt>{@render count(active.dailyStreak)}</dl>
  </div>
  <div class="calendar">
    <ol class="week" aria-label="This week" aria-hidden={loading}>
      {#each active.week as day, i (day.date)}
        {@const current = !loading && day.date === active.today}
        {@const credited = !loading && day.credited}
        {@const qualified = credited || (!loading && day.practised)}
        {@const bonus = !loading && day.solved >= bonusTarget}
        {@const label = `${dateFormat.format(new Date(day.date + 'T12:00:00Z'))}${current ? ', today' : ''}, ${day.solved} solved${credited ? ', streak credited' : qualified ? ', streak day' : ''}${bonus ? ', bonus XP' : ''}`}
        <li class:current class:qualified class:credited class:bonus title={loading ? undefined : label}
          aria-current={current ? 'date' : undefined}>
          {#if !loading}<span class="sr">{label}</span>{/if}
          <span class="day" aria-hidden="true">{current ? 'Today' : weekdays[i]}</span>
          <span class="stamp" aria-hidden="true">
            {#if !loading}
              {#if credited}<ShieldCheck size={18} strokeWidth={2.35} />
              {:else if bonus}<Star size={16} fill="currentColor" />
              {:else if qualified}<Check size={17} strokeWidth={3.1} />
              {:else}{Number(day.date.slice(-2))}{/if}
            {/if}
          </span>
        </li>
      {/each}
    </ol>
    <div class="goal">
      {#if loading}<span class="skeleton" aria-hidden="true"></span>{:else}<span>{goal}</span>{/if}
      <button type="button" aria-label="How XP and streaks work" aria-expanded={explain} aria-controls={id}
        onclick={() => explain = !explain}><Info size={16} aria-hidden="true" /></button>
    </div>
  </div>
  <dl class="stats">
    <div><dt>Week streak</dt>{@render count(active.weeklyStreak)}</div>
    <div><dt>Total XP</dt>{@render count(active.points)}</div>
  </dl>
  <p {id} hidden={!explain}>
    Each new coding problem you solve earns 1 XP. Your third new solve each day earns a star and 1 extra XP.
    Solve one new problem a day to keep your daily streak. One streak day per week, Monday to Sunday, keeps your weekly streak going.
    A shield marks a restored day.
  </p>
</section>

<style>
  .activity {
    --warm: light-dark(#a93c0d, #ffb56c);
    --glow: light-dark(#ffb84240, #ff841a32);
    --heat: light-dark(#ff912b14, #f2903d10);
    --origin: 6% 52%;
    --stamp: 2.1rem;
    min-width: 0;
    display: grid;
    grid-template-columns: 1fr 1.67fr 1fr;
    align-items: center;
    gap: 0 clamp(.6rem, 1.5vw, 1.2rem);
    padding: .72rem clamp(.55rem, 2vw, 1.45rem);
    background: radial-gradient(ellipse 10rem 8rem at var(--origin), var(--glow), transparent),
      linear-gradient(105deg, var(--heat), transparent 55%), var(--panel);
    border: 1px solid var(--line);
    border-radius: .8rem;
    font-variant-numeric: tabular-nums;
  }
  .daily { display: flex; align-items: center; gap: clamp(.45rem, 1.6vw, 1.15rem); color: var(--warm); }
  .fire { width: clamp(4.9rem, 8.8vw, 6.1rem); height: 7rem; flex: none; }
  dl, dd { margin: 0; }
  .daily dl, .stats div { display: flex; flex-direction: column-reverse; align-items: center; }
  dt { font-weight: 590; font-size: clamp(.84rem, 1.4vw, .985rem); white-space: nowrap; color: var(--muted); line-height: 1.25; }
  dd { font: 620 clamp(1.95rem, 3.15vw, 2.6rem)/1 var(--display); letter-spacing: -.04em; height: 1em; display: grid; place-items: center; translate: 0 .13em; }
  .daily dd { font-size: clamp(3.25rem, 5.3vw, 4.15rem); }
  .daily dt { font-size: clamp(.96rem, 1.55vw, 1.16rem); color: inherit; font-weight: 680; }
  .stats { display: grid; grid-template-columns: 1fr 1fr; }
  .stats div { padding-inline: .45rem; border-inline-start: 1px solid var(--line); }
  .stats div:last-child { padding-inline-end: 0; }
  .week { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); padding: 0; margin: 0; list-style: none; }
  .week li { position: relative; display: grid; justify-items: center; gap: .52rem; font-size: .84rem; font-weight: 560; color: var(--muted); line-height: 1.25; }
  .qualified + .qualified::before {
    content: ''; position: absolute; width: 100%; height: .4rem; right: 50%;
    bottom: calc((var(--stamp) - .4rem) / 2); background: color-mix(in srgb, var(--warm) 21%, transparent);
  }
  .current .day { color: var(--warm); font-weight: 760; }
  .stamp {
    position: relative; z-index: 1; display: grid; place-items: center; width: var(--stamp); height: var(--stamp); font-weight: 590;
    border-radius: 50%; background: var(--soft); color: var(--muted);
  }
  .qualified .stamp { color: var(--panel); background: var(--warm); }
  .bonus .stamp { color: #643002; background: linear-gradient(#ffe080,#ffac2e); box-shadow: inset 0 0 0 1px #a253034a; }
  .credited .stamp { background: var(--blue-soft); color: var(--blue); }
  .current .stamp { outline: 2px solid var(--warm); outline-offset: 2px; }
  .goal { display: flex; justify-content: center; align-items: center; gap: .3rem; margin-top: .68rem; font-size: .92rem; line-height: 1.35; font-weight: 560; text-align: center; }
  button { display: grid; position: relative; place-items: center; color: var(--muted); border: 0; background: none; padding: .12rem; cursor: pointer; }
  button::after { content: ''; position: absolute; width: 44px; height: 44px; }
  button:hover, button[aria-expanded='true'] { color: var(--link); }
  p { grid-column: 1/-1; margin: .5rem 0 .2rem; padding-top: .8rem; border-top: 1px solid var(--line); line-height: 1.5; color: var(--muted); font-size: .91rem; }
  .skeleton { display: inline-block; width: .75em; height: .7em; background: var(--progress-track); border-radius: .12em; }
  .goal .skeleton { width: min(11rem,75%); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  @media (max-width: 52rem) {
    .activity { --origin: 13% 2.3rem; --stamp: 1.85rem; grid-template-columns: 1fr 1fr; gap: .35rem 0; padding: .52rem clamp(.45rem, 2.8vw, 1.25rem) .75rem; }
    .calendar { grid-column: 1/-1; grid-row: 2; }
    .daily { justify-content: center; gap: .7rem; }
    .daily dd { font-size: 3rem; }
    .daily dt { font-size: .94rem; }
    .fire { height: 4.5rem; width: 4rem; }
    .week li { font-size: .78rem; gap: .4rem; }
    .goal { font-size: .86rem; margin-top: .48rem; }
  }
  @media (max-width: 29rem) {
    .activity { --stamp: 1.72rem; grid-template-columns: 48% 52%; }
    .daily { gap: .25rem; justify-content: start; }
    .fire { width: clamp(3.15rem,16vw,4rem); height: 4.3rem; }
    .stats { grid-template-columns: 1.3fr 1fr; }
    .stats div { padding-inline: .25rem; }
    .daily dd { font-size: 2.35rem; }
    dd { font-size: 1.7rem; }
    .daily dt { font-size: .825rem; }
    dt, .week li { font-size: .74rem; }
    .goal { font-size: clamp(.76rem, 3.55vw, .86rem); }
  }
</style>
