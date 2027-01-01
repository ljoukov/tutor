<script lang="ts">
  import Pause from '@lucide/svelte/icons/pause';
  import Timer from '@lucide/svelte/icons/timer';
  import { untrack } from 'svelte';
  import { createProblemTime } from '#lib/activity/problem-clock.svelte.js';

  let { account, resource, evaluating = false, paused = false, firstSolvedAt }: {
    account: string | null;
    resource: string;
    evaluating?: boolean;
    paused?: boolean;
    firstSolvedAt?: number;
  } = $props();
  const descriptionId = $props.id();
  const clock = createProblemTime();
  let disclosure = $state<HTMLDetailsElement>();
  const label = $derived(paused ? 'Timer paused' : evaluating ? 'Timer paused during evaluation' : 'Time on this problem');

  $effect(() => {
    void account;
    void resource;
    if (disclosure) disclosure.open = false;
  });

  $effect(() => {
    const owner = account, id = resource, finish = firstSolvedAt;
    return untrack(() => clock.watch(owner, id, finish));
  });

  function duration(seconds: number, compact = false) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const secs = seconds % 60;
    if (compact) {
      const prefix = hours ? `${hours}:${String(minutes).padStart(2, '0')}` : String(minutes);
      return `${prefix}:${String(secs).padStart(2, '0')}`;
    }
    return `${hours ? hours + 'h ' : ''}${hours || minutes ? minutes + 'm ' : ''}${secs}s`;
  }

  const interruptionSummary = $derived(clock.summary.interruptions > 0
    ? `${clock.summary.interruptions} · ${duration(clock.summary.interruptionSeconds)}` : '0');

  function dismiss(event: MouseEvent | KeyboardEvent) {
    if (!disclosure?.open) return;
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return;
      disclosure.open = false;
      disclosure.querySelector('summary')?.focus();
    } else if (event.target instanceof Node && !disclosure.contains(event.target)) disclosure.open = false;
  }
</script>

<svelte:window onclick={dismiss} onkeydown={dismiss} />
<details class="problem-time" bind:this={disclosure}>
  <summary aria-label="Time on this problem" aria-describedby={descriptionId} title={label}>
    {#if evaluating || paused}<Pause size={16} aria-hidden="true" />
    {:else}<Timer size={16} aria-hidden="true" />{/if}
    <span>{clock.ready ? duration(clock.summary.engagedSeconds, true) : '–:––'}</span>
  </summary>
  <span id={descriptionId} hidden>{clock.ready ? `${duration(clock.summary.engagedSeconds)} active. ` : ''}{label}</span>
  <div class="time-detail">
    <strong>Time on this problem</strong>
    <dl>
      <div><dt>Active time</dt><dd>{clock.ready ? duration(clock.summary.engagedSeconds) : '–'}</dd></div>
      {#if clock.ready && clock.firstSolveSeconds !== undefined}
        <div><dt>To first solve</dt><dd>{duration(clock.firstSolveSeconds)}</dd></div>
        <div><dt>After first solve</dt><dd>{duration(clock.summary.engagedSeconds - clock.firstSolveSeconds)}</dd></div>
      {/if}
      {#if clock.summary.sessions > 1}
        <div><dt>Sessions</dt><dd>{clock.summary.sessions}</dd></div>
      {/if}
      <div><dt>Interruptions</dt><dd>{clock.ready ? interruptionSummary : '–'}</dd></div>
    </dl>
  </div>
</details>

<style>
  .problem-time { flex: none; position: relative; color: var(--clock-ink, var(--ink)); }
  summary { display: grid; grid-template-columns: 16px 1fr; align-items: center; align-content: center; gap: .26rem; min-height: 36px; inline-size: 5.35rem; padding: 0 .18rem;
    border-radius: .36rem; cursor: pointer; list-style: none; white-space: nowrap; font-size: .84rem; font-weight: 600; font-variant-numeric: tabular-nums; }
  summary::-webkit-details-marker { display: none; }
  summary :global(svg) { flex: none; color: var(--clock-muted, var(--muted)); }
  summary:hover, details[open] summary { background: var(--clock-hover, var(--hover)); }
  .time-detail { position: absolute; inset-block-start: calc(100% + .2rem); inset-inline-end: var(--clock-detail-offset, 0); z-index: 10; width: max-content; min-width: 13.3rem;
    padding: .7rem .8rem; border: 1px solid var(--clock-line, var(--line)); border-radius: .45rem; background: var(--clock-panel, var(--panel)); box-shadow: var(--shadow); font-size: .85rem; }
  strong { font-size: .91rem; }
  dl { display: grid; gap: .36rem; margin: .5rem 0 0; }
  dl div { display: flex; align-items: baseline; gap: 1.4rem; justify-content: space-between; }
  dt { color: var(--clock-muted, var(--muted)); }
  dd { margin: 0; font-variant-numeric: tabular-nums; }
  @media (any-pointer: coarse) { summary { min-height: 44px; } }
  @media (max-width: 500px) {
    summary { grid-template-columns: 14px 1fr; inline-size: 4.8rem; gap: .12rem; padding-inline: .08rem; font-size: .76rem; }
    summary :global(svg) { width: 14px; }
  }
  @media (max-width: 360px) {
    summary { grid-template-columns: 1fr; inline-size: 45px; text-align: center; gap: 0; padding-inline: 0; font-size: .67rem; }
    summary :global(svg) { justify-self: center; width: 12px; height: 12px; }
  }
</style>
