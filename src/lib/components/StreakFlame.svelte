<script lang="ts">
  let { lit, compact = false }: { lit: boolean; compact?: boolean } = $props();
  const id = $props.id();
</script>

<svg class="fire" class:lit class:compact viewBox="0 0 102 118" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id={id + '-ember'} x1="32%" y1="0" x2="67%" y2="100%">
      <stop stop-color="#ffb336"/><stop offset=".45" stop-color="#ff6524"/><stop offset="1" stop-color="#ce2419"/>
    </linearGradient>
    <linearGradient id={id + '-core'} x1="50%" y1="0" x2="44%" y2="100%">
      <stop stop-color="#fff188"/><stop offset=".6" stop-color="#ffb013"/><stop offset="1" stop-color="#ff6813"/>
    </linearGradient>
    {#if !compact}
      <radialGradient id={id + '-halo'}>
        <stop stop-color="#ffad19" stop-opacity=".65"/><stop offset="1" stop-color="#ff6900" stop-opacity="0"/>
      </radialGradient>
    {/if}
  </defs>
  {#if !compact}
    {#if lit}<ellipse class="halo" cx="51" cy="67" rx="64" ry="58" fill={'url(#' + id + '-halo)'} />{/if}
    <ellipse cx="51" cy="108" rx="29" ry="3" fill="#b74611" opacity=".22" style="filter:blur(2px)"/>
    <path class="spark" fill="#ffab23" d="m16 25 5-12 3 8-6 8Z"/>
    <path class="spark" fill="#fa5b23" d="m69 6 5 5-1 6-5-6Z"/>
    <path class="spark" fill="#ffab23" d="M3 55l4-8 1 6-3 6Z"/>
    <path class="spark" fill="#fa5b23" d="M93 47l3-8 3 5-2 8Z"/>
    <path class="star" fill="#ffab23" d="M82 16l2 5 6 2-6 2-2 5-2-5-5-2 5-2Z"/>
  {/if}
  <g class="outer">
    <path fill={'url(#' + id + '-ember)'} d="M42 3 60 16 71 34 72 50 80 34 89 53 93 69 86 88 70 101 51 106 32 103 17 92 9 75 11 57 26 33 25 48 29 55 36 38 45 23Z"/>
    {#if !compact}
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
    {/if}
  </g>
  <g class="middle">
    <path fill={'url(#' + id + '-core)'} d="M54 30 61 49 60 60 66 67 72 54 79 72 73 89 63 99 51 106 35 98 24 85 20 67 29 55 29 69 44 47Z"/>
    {#if !compact}
      <path fill="#ffcb2e" d="M54 30 44 47 50 62Z"/>
      <path fill="#ff8a05" d="M61 49 60 60 66 67 62 80 50 62Z"/>
      <path fill="#ffdf50" d="M20 67 29 55 29 69 35 87Z"/>
      <path fill="#ff9006" d="M20 67 35 87 35 98 24 85Z"/>
      <path fill="#ff9c06" d="M72 54 79 72 65 86Z"/>
      <path fill="#ffce1e" d="M79 72 73 89 63 99 65 86Z"/>
    {/if}
  </g>
  <g class="inner">
    <path fill="#fff27e" d="M51 106 38 96 33 82 45 68 49 56 57 71 58 81 65 74 67 88 62 98Z"/>
    <path fill="#fffce1" d="M51 106 42 94 45 85 53 76 58 90 56 100Z"/>
    {#if !compact}
      <path fill="#ffcf30" d="M49 56 45 68 33 82 45 78Z"/>
      <path fill="#ffe04e" d="M58 81 65 74 67 88 56 100Z"/>
    {/if}
  </g>
</svg>

<style>
  .fire { width: clamp(4.9rem, 8.8vw, 6.1rem); height: 7rem; flex: none; overflow: visible; pointer-events: none; }
  .halo { opacity: .55; }
  @media (max-width: 52rem) { .fire { height: 4.5rem; width: 4rem; } }
  @media (max-width: 29rem) { .fire { width: clamp(3.15rem,16vw,4rem); height: 4.3rem; } }
  .compact { width: 16px; height: 16px; }
  @media (max-width: 540px) { .compact { width: 12px; } }

  @media (prefers-reduced-motion: no-preference) {
    /* All three flames meet at the same point on the base. */
    .lit g { transform-origin: 51px 106px; }
    .lit .outer { animation: sway 2.35s ease-in-out infinite; }
    .lit .middle { animation: sway 1.49s ease-in-out -.4s infinite reverse; }
    .lit .inner { animation: flicker 1.18s ease-in-out infinite; }
    .lit .halo { animation: radiate 1.49s ease-in-out -.4s infinite alternate; }
    .lit .spark, .lit .star { transform-box: fill-box; transform-origin: center; }
    .lit .spark { animation: rise 2.3s ease-out -.5s infinite; }
    .lit .spark:nth-of-type(2) { animation-duration: 1.85s; animation-delay: -1.35s; }
    .lit .spark:nth-of-type(3) { animation-duration: 1.57s; animation-delay: -.1s; }
    .lit .spark:nth-of-type(4) { animation-duration: 2.06s; animation-delay: -1.1s; }
    .lit .star { animation: glint 2.7s ease-in-out infinite; }
    @keyframes sway {
      0%, 100% { transform: skewX(-2deg) scaleY(.97); }
      21% { transform: skewX(3.5deg) scaleY(1.015); }
      43% { transform: skewX(1deg) scaleY(.93); }
      66% { transform: skewX(-4deg) scaleY(1.02); }
      84% { transform: skewX(.6deg) scaleY(.96); }
    }
    @keyframes flicker {
      0%, 100% { transform: skewX(-5deg) scale(.97, 1.1); }
      31% { transform: skewX(4deg) scale(1.06, .83); }
      62% { transform: skewX(7deg) scale(.92, 1.17); }
      81% { transform: skewX(-2deg) scale(1, .94); }
    }
    @keyframes radiate { from { opacity: .25; } to { opacity: .95; } }
    @keyframes rise {
      0% { transform: translate(2px, 21px) scale(.35); opacity: 0; }
      36% { transform: translate(-2px, 6px) scale(1); opacity: 1; }
      68% { opacity: .9; }
      100% { transform: translate(4px, -14px) scale(.1); opacity: 0; }
    }
    @keyframes glint {
      0%, 68%, 100% { transform: scale(.64); opacity: .65; }
      84% { transform: scale(1.12); opacity: 1; }
    }
  }
</style>
