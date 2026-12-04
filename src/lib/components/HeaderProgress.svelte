<script lang="ts">
  import Flame from '@lucide/svelte/icons/flame';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  const progress = getProgress();
  const activity = $derived(progress.activityKnown ? progress.activity : null);
  const streakLabel = $derived(activity ? `${activity.dailyStreak} ${activity.dailyStreak === 1 ? 'day' : 'days'}` : '');
  const label = $derived(activity ? `${activity.points} XP, ${activity.dailyStreak}-day streak. View progress` : 'View progress');
</script>

<a class="header-progress" class:unknown={!activity} href="/progress" aria-label={label} title={label}>
  <span><span class="count xp">{activity?.points}</span><small>XP</small></span>
  <span class="streak">
    <Flame size={16} aria-hidden="true" />
    <span class="streak-label">{streakLabel}</span>
    <span class="streak-compact count">{activity?.dailyStreak}</span>
  </span>
</a>

<style>
  a, a > span, .streak { display: inline-flex; align-items: center; }
  a { gap: .6rem; min-height: 44px; color: var(--ink); text-decoration: none; white-space: nowrap; font-size: .92rem; font-weight: 620; font-variant-numeric: tabular-nums; }
  a:hover { color: var(--link); }
  a > span { gap: .23rem; }
  .count { min-inline-size: 1.65rem; text-align: end; }
  small { color: var(--muted); font-size: .75rem; letter-spacing: .025em; }
  .streak { gap: .2rem; color: var(--muted); font-weight: 545; }
  .streak :global(svg) { color: var(--link); }
  .streak .count { text-align: start; }
  .streak-label { min-inline-size: 3.75rem; }
  .streak-compact { display: none; }
  .unknown :is(.count, .streak-label) { position: relative; min-block-size: 1em; }
  .unknown :is(.count, .streak-label)::before { content: ''; position: absolute; inset-block-start: 50%; inset-inline-start: 0; translate: 0 -50%; inline-size: .95em; block-size: .4em; border-radius: .18em; background: var(--line); }
  .unknown .xp::before { inset-inline-start: auto; inset-inline-end: 0; }
  .unknown .streak-label::before { inline-size: 2.45em; }
  @media (max-width: 980px) {
    .streak-label { display: none; }
    .streak-compact { display: inline; }
  }
  @media (max-width: 500px) {
    a { gap: .35rem; font-size: .84rem; } small { font-size: .7rem; }
    a > span { gap: .12rem; } .streak :global(svg) { width: 14px; }
    .count { min-inline-size: 1.5rem; }
  }
</style>
