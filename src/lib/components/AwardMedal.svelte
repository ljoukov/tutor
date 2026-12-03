<script module lang="ts">
  import solve from '#lib/assets/medals/solve.webp';
  import streak from '#lib/assets/medals/streak.webp';
  import bonus from '#lib/assets/medals/bonus.webp';
  import type { SolveCelebration } from '#lib/progress/activity.ts';

  export const medalArtwork = { solve, streak, bonus } satisfies Record<SolveCelebration['milestone'], string>;
</script>

<script lang="ts">
  let { milestone, size = 190 }: { milestone: SolveCelebration['milestone']; size?: number } = $props();
</script>

<div class="medal" aria-hidden="true" style:--medal-size={`${size}px`}
  style:--silhouette={`url("${medalArtwork[milestone]}")`}>
  <div class="metal" data-metal={milestone}>
    {#each [1, 2, 3, 4] as depth (depth)}
      <i style:--depth={-depth}></i>
    {/each}
    <img src={medalArtwork[milestone]} alt="" draggable="false" width="512" height="512" />
  </div>
</div>

<style>
  .medal {
    inline-size: min(100%, var(--medal-size));
    aspect-ratio: 1;
    user-select: none;
    perspective: 560px;
    filter: drop-shadow(0 .34rem .45rem rgb(25 18 12 / 20%));
  }
  .metal, img { display: block; width: 100%; height: 100%; }
  .metal { position: relative; transform-style: preserve-3d; }
  i { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .metal { animation: arrive .68s cubic-bezier(.2,.75,.25,1) both; }
    i {
      display: block;
      position: absolute;
      inset: 0;
      transform: translateZ(calc(var(--depth) * var(--medal-size) * .008));
      background: linear-gradient(145deg, #e8bd91, #8d5732 36%, #60412c 66%, #ac774b);
      mask: var(--silhouette) center / contain no-repeat;
    }
    [data-metal='bonus'] i { background: linear-gradient(145deg, #fae5a1, #b98c39 42%, #76501e 69%, #cfab61); }
    @keyframes arrive {
      from { transform: rotateY(-31deg) rotateX(10deg) rotateZ(-4deg); }
      76% { transform: rotateY(4deg) rotateX(-1deg) rotateZ(.75deg); }
      to { transform: none; }
    }
  }
</style>
