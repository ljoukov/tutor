<script lang="ts">
  import StreakFlame from './StreakFlame.svelte';
  import { getProgress } from '#lib/progress/context.svelte.ts';

  let { studying }: { studying: boolean } = $props();
  const progress = getProgress();
  const status = $derived(progress.activityStatus);
  const activity = $derived(status === 'ready' ? progress.activity : null);
  const missing = $derived(status === 'unavailable' ? '—' : '');
  const streakLabel = $derived(activity ? `${activity.dailyStreak} ${activity.dailyStreak === 1 ? 'day' : 'days'}` : missing);
  const label = $derived(activity
    ? `${activity.points} XP, ${activity.dailyStreak}-day streak. View progress`
    : `View progress. Stats ${status === 'loading' ? 'loading' : 'unavailable'}`);
</script>

<a class="header-progress" class:loading={status === 'loading'} href="/progress" aria-label={label} title={label}>
  <span><span class="count xp">{activity?.points ?? missing}</span><small>XP</small></span>
  <span class="streak">
    <StreakFlame compact lit={!studying && !!activity?.dailyStreak} />
    <span class="streak-label">{streakLabel}</span>
    <span class="streak-compact count">{activity?.dailyStreak ?? missing}</span>
  </span>
</a>

<style>
  a, a > span, .streak { display: inline-flex; align-items: center; }
  a { gap: .6rem; min-height: 44px; color: var(--ink); text-decoration: none; white-space: nowrap; font-size: .92rem; font-weight: 620; font-variant-numeric: tabular-nums; }
  a:hover { color: var(--link); }
  a > span { gap: .23rem; }
  .count { min-inline-size: 1.65rem; text-align: end; }
  small { inline-size: 1.125rem; color: var(--muted); font-size: .75rem; letter-spacing: .025em; }
  .streak { gap: .2rem; color: var(--muted); font-weight: 545; }
  .streak .count { text-align: start; }
  .streak-label { min-inline-size: 3.75rem; }
  .streak-compact { display: none; }
  .loading :is(.count, .streak-label) { position: relative; min-block-size: 1em; }
  .loading :is(.count, .streak-label)::before { content: ''; position: absolute; inset-block-start: 50%; inset-inline-start: 0; translate: 0 -50%; inline-size: .95em; block-size: .4em; border-radius: .18em; background: var(--line); }
  .loading .xp::before { inset-inline-start: auto; inset-inline-end: 0; }
  .loading .streak-label::before { inline-size: 2.45em; }
  @media (max-width: 980px) {
    .streak-label { display: none; }
    .streak-compact { display: inline; }
  }
  @media (max-width: 540px) {
    a { gap: .22rem; font-size: .78rem; } small { inline-size: .94rem; font-size: .64rem; }
    a > span { gap: .11rem; }
    /* Reserve three digits even before the variable font is available. */
    .count { min-inline-size: 0; inline-size: 1.56rem; }
  }
</style>
