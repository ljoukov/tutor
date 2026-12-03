<script lang="ts">
  import BadgeCheck from '@lucide/svelte/icons/badge-check';
  import Flame from '@lucide/svelte/icons/flame';
  import PartyPopper from '@lucide/svelte/icons/party-popper';
  import X from '@lucide/svelte/icons/x';
  import { page } from '$app/state';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import AwardMedal from '#lib/components/AwardMedal.svelte';

  const practice = getProgress();
  const event = $derived(practice.celebration?.questionId === page.params.id ? practice.celebration : null);
  const weekEarned = $derived(event?.milestone === 'streak' && practice.activity.week.filter((day) => day.solved >= 2).length === 1);
  const title = $derived(event?.milestone === 'bonus' ? 'Daily bonus earned' : event?.milestone === 'streak' ? `${event.dailyStreak}-day streak!` : 'Problem solved!');
  const detail = $derived(!event ? '' : event.milestone === 'bonus' ? 'Third solve today · 1 bonus XP'
    : event.milestone === 'streak' ? `Two new solves today${weekEarned ? ` · ${event.weeklyStreak}-week streak` : ''}`
    : event.todaySolved === 1 ? 'One more for a streak day' : `${event.todaySolved} solved today`);
  const points = $derived(event?.milestone === 'bonus' ? '+2 XP' : '+1 XP');
  let showing = $state(false);
  let previousFocus: HTMLElement | null = null;

  const confetti = Array.from({ length: 66 }, (_, index) => {
    const side = index % 2 ? -1 : 1;
    const reach = side * (17 + (index * 31) % 69);
    const top = 53 + (index * 19) % 39;
    return `--x:${side > 0 ? '-1vw' : '101vw'};--y:${top}dvh;--peak-x:${reach * .6}vw;--peak-y:-${24 + (index * 7) % 53}dvh;--end-x:${reach}vw;--end-y:${109 - top}dvh;--spin:${side * (100 + (index * 79) % 410)}deg;--delay:${(index * 29) % 285}ms;--time:${1450 + (index * 47) % 750}ms`;
  });

  // Mount outside the scrollable editor and its pane clipping boundaries.
  function coverViewport(node: HTMLDivElement) {
    document.body.appendChild(node);
    return { destroy: () => node.remove() };
  }

  function dismiss() {
    if (document.activeElement?.closest('.dismiss-award') && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    showing = false;
  }

  $effect(() => {
    const id = event?.id;
    if (!id) return;
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    showing = true;
    return () => practice.dismissCelebration(id);
  });

  $effect(() => {
    if (!showing || !event) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }
    }
    function onPointer(event: PointerEvent) {
      if (!(event.target instanceof Element && event.target.closest('.dismiss-award'))) dismiss();
    }
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey, true);
    const timer = window.setTimeout(dismiss, event.milestone === 'solve' ? 2800 : 3700);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey, true);
    };
  });
</script>

<div role="status" aria-atomic="true">
  {#if event}
    <div class="award" class:milestone={event.milestone !== 'solve'}>
      <div class="award-icon" aria-hidden="true">
        {#if event.milestone === 'bonus'}<PartyPopper size={19} />{:else if event.milestone === 'streak'}<Flame size={19} />{:else}<BadgeCheck size={19} />{/if}
      </div>
      <div class="copy"><strong>{title}</strong><span>{detail}</span></div>
      <b>{points}</b>
    </div>
  {/if}
</div>

{#if showing && event}
  <div class="award-overlay" use:coverViewport data-milestone={event.milestone}>
    {#if event.milestone !== 'solve'}
      <div class="confetti" aria-hidden="true">
        {#each confetti as style, index (index)}<i {style}></i>{/each}
      </div>
    {/if}
    <div class="award-card">
      <button type="button" class="dismiss-award" aria-label="Dismiss award" onclick={dismiss}><X size={17} aria-hidden="true" /></button>
      <div class="medal-stage"><AwardMedal milestone={event.milestone} size={event.milestone === 'solve' ? 154 : 185} /></div>
      <strong>{title}</strong>
      <span class="earned">{points}</span>
    </div>
  </div>
{/if}

<style>
  .award { display: flex; align-items: center; gap: .65rem; padding: .65rem .9rem; color: var(--editor-ink); background: var(--editor-student); border-bottom: 1px solid var(--editor-line); }
  .award-icon { flex: none; display: grid; place-items: center; height: 2rem; width: 2rem; border: 1px solid var(--editor-pass); border-radius: 50%; color: var(--editor-pass); }
  .milestone .award-icon { color: var(--amber); border-color: var(--amber); }
  .copy { display: grid; gap: .12rem; min-width: 0; }
  .copy strong { font-size: .98rem; }
  .copy span { font-size: .86rem; color: var(--editor-muted); }
  .award b { font-size: .9rem; color: var(--editor-pass); margin-inline-start: auto; white-space: nowrap; }
  .award-overlay { --aura: var(--blue); position: fixed; z-index: 35; inset: 0; display: grid; place-items: center; pointer-events: none; isolation: isolate; }
  .award-overlay[data-milestone='streak'] { --aura: var(--sage); }
  .award-overlay[data-milestone='bonus'] { --aura: var(--accent); }
  .award-overlay::before { content: ''; position: absolute; inline-size: min(94vw, 33rem); aspect-ratio: 1; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--aura) 32%, transparent), transparent 95%); }
  .award-card { position: relative; z-index: 1; display: flex; align-items: center; flex-direction: column; width: min(17rem, calc(100% - 2rem)); max-height: 90dvh; overflow: auto; padding: 1.05rem 1rem 1.2rem; border: 1px solid color-mix(in srgb, var(--aura) 50%, var(--line)); border-radius: 1rem; color: var(--ink); background: radial-gradient(ellipse at 50% 34%, color-mix(in srgb, var(--aura) 19%, var(--panel)), var(--panel) 77%); box-shadow: 0 22px 55px -10px #1817134d, 0 3px 9px #18171320; pointer-events: none; }
  .medal-stage { display: grid; place-items: center; inline-size: 100%; }
  .award-card strong { margin-top: .37rem; font: 550 clamp(1.75rem, 4vw, 2.05rem)/1.12 var(--display); letter-spacing: -.025em; }
  .earned { margin-top: .36rem; color: var(--sage); font-size: 1.04rem; font-weight: 650; }
  .dismiss-award { position: absolute; inset-inline-end: .2rem; top: .2rem; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 0; background: transparent; color: var(--muted); pointer-events: auto; }
  .dismiss-award:hover { color: var(--ink); background: var(--soft); }
  .dismiss-award:focus-visible { outline: 2px solid var(--editor-focus); }
  .confetti { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .award-card { animation: arrive .28s cubic-bezier(.22,.7,.3,1) both; }
    .confetti { display: block; position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
    .confetti i { position: absolute; left: var(--x); top: var(--y); width: .35rem; height: .65rem; border-radius: 1px; background: var(--accent); animation: burst var(--time) var(--delay) both; }
    .confetti i:nth-child(3n) { background: var(--sage); }
    .confetti i:nth-child(3n + 1) { background: var(--blue); }
    .confetti i:nth-child(2n) { height: .35rem; border-radius: 50%; }
    @keyframes arrive { from { opacity: 0; transform: translateY(.6rem) scale(.96); } to { opacity: 1; transform: none; } }
    @keyframes burst {
      0% { opacity: 0; transform: translate(0, 0) rotate(0deg); animation-timing-function: ease-out; }
      5% { opacity: .88; }
      48% { opacity: .94; transform: translate(var(--peak-x), var(--peak-y)) rotate(var(--spin)); animation-timing-function: ease-in; }
      100% { opacity: 0; transform: translate(var(--end-x), var(--end-y)) rotate(calc(var(--spin) * 1.8)); }
    }
  }
</style>
