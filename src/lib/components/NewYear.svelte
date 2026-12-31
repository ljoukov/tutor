<script lang="ts">
  import { onMount } from 'svelte';

  let visible = $state(false);
  onMount(() => {
    let timer: number;
    function stop() {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    }
    function refresh() {
      // Local midnights, including after the browser has been asleep or a time zone change.
      const now = Date.now();
      const start = new Date(2026, 11, 31).getTime();
      const end = new Date(2027, 0, 4).getTime();
      visible = now >= start && now < end;
      if (now >= end) return stop();
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, Math.min((visible ? end : start) - now, 86_400_000));
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
    return stop;
  });
</script>

{#if visible}
  <svg viewBox="0 0 30 30" aria-hidden="true" focusable="false" class="new-year">
    <g fill="none" stroke-linecap="round">
      <path stroke="var(--gold)" stroke-width="1.35" d="M21.5 1.5 25 2m-2.8-6.2 4.5 3.6m4-5.7L30-2.4m6.5-.9-3.4 2.6m4.8 2.8-4.2.1m2.6 5.9-3.9-3.6M29.5 9l-.2-3m-5 1.4 2-2.2"/>
      <path stroke="var(--rose)" stroke-width="1.3" d="m26.4-5.5.9 2m6.5-1.9-.8 1.5m1.8 7.8 1.7.7M22 5.2l1.7-.8"/>
      <path stroke="var(--sea)" stroke-width="1.2" d="m7.4-3.1 2 1.1m7.7.2 1.5-2M30 30l2.5 1.5M4.5 30l-3.3 3M0 27l-3 .8"/>
    </g>
    <path class="flash" fill="#fff7c5" stroke="#ac5909" stroke-width=".65" d="m29.4-2.2 1.2 3 2.9 1.1L30.6 3l-1.2 3.2L28.3 3l-3-1.1 3-1.1Z"/>
    <path fill="var(--gold)" d="M5 22q.6 4.4 5.5 5-4.9.6-5.5 5-.6-4.4-5.5-5Q4.4 26.4 5 22"/>
    <circle fill="var(--rose)" cx="13" cy="32" r="1.2"/>
    <circle fill="var(--gold)" cx="13.5" cy="-4.5" r="1.3"/>
    <g class="comet">
      <path fill="var(--gold)" d="M34 30Q50 35 66 28Q52 37.5 34 30"/>
      <path fill="var(--rose)" d="M48 35Q58 34.6 64 30Q60 35 48 35"/>
      <path fill="var(--gold)" d="M67 22q.3 4.3 5 5-4.7.7-5 5-.5-4.3-5-5 4.5-.7 5-5"/>
      <circle fill="var(--sea)" cx="43" cy="28" r="1"/>
    </g>
  </svg>
{/if}

<style>
  .new-year {
    --gold: light-dark(#bb6b08, #ffd675);
    --sea: light-dark(#167981, #81e1d2);
    --rose: light-dark(#cf4b36, #ff8c7e);
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }
  @media (max-width: 540px) {
    .comet { display: none; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .flash { transform-box: fill-box; transform-origin: center; animation: glint 1.1s ease-out; }
    @keyframes glint {
      0% { transform: scale(.55) rotate(-30deg); }
      40% { transform: scale(1.4) rotate(10deg); }
      100% { transform: none; }
    }
  }
</style>
