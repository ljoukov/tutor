<script lang="ts">
  import Award from '@lucide/svelte/icons/award';
  import Check from '@lucide/svelte/icons/check';
  import ChevronsRight from '@lucide/svelte/icons/chevrons-right';
  import CodeXml from '@lucide/svelte/icons/code-xml';
  import Flag from '@lucide/svelte/icons/flag';
  import LockKeyhole from '@lucide/svelte/icons/lock-keyhole';
  import type { AchievementId, ProgressAchievement } from '#lib/progress/overview.js';

  let { achievements, loading }: { achievements: ProgressAchievement[]; loading: boolean } = $props();
  const id = $props.id();
  const awards = {
    'first-solve': { title: 'First solve', criterion: 'Submit your first correct program.', completed: 'Submitted your first correct program.', icon: CodeXml },
    solo: { title: 'Solo solve', criterion: 'Pass a quick check without help.', completed: 'Passed a quick check without help.', icon: Check },
    transfer: { title: 'New context', criterion: 'After a solo check, solve a problem in a new context at least 24 hours later, without help.', completed: 'Solved a later mixed check without help.', icon: ChevronsRight },
    'full-track': { title: 'Full track', criterion: 'Solve a problem in every topic of Q1, Q2 or Q3.', completed: 'Practised every topic in one question type.', icon: Flag },
    'all-topics': { title: 'All topics', criterion: 'Solve a problem in every topic.', completed: 'Practised every topic.', icon: Award }
  } satisfies Record<AchievementId, { title: string; criterion: string; completed: string; icon: typeof Award }>;
  const earned = $derived(achievements.filter((achievement) => achievement.earned).length);
  let selectedId = $state<AchievementId>();
  const next = $derived(achievements.find((achievement) => !achievement.earned));
  const selected = $derived(loading ? undefined : achievements.find(({ id }) => id === selectedId) ?? next ?? achievements.at(-1));
</script>

<section class="achievements" aria-labelledby={id + '-heading'}>
  <header>
    <h2 id={id + '-heading'}>Achievements</h2>
    {#if !loading && earned}<p>{earned} earned</p>{/if}
  </header>
  <div class="case">
    <ul aria-label="Achievements">
      {#each achievements as achievement (achievement.id)}
        {@const award = awards[achievement.id]}
        {@const Emblem = award.icon}
        <li data-award={achievement.id}>
          <button type="button" class:earned={!loading && achievement.earned} disabled={loading}
            aria-label={loading ? award.title : award.title + (achievement.earned ? ', earned' : ', locked')}
            aria-pressed={selected?.id === achievement.id} aria-controls={id + '-detail'}
            onclick={() => selectedId = achievement.id}>
            <span class="medal" aria-hidden="true">
              <span class="rim"><Emblem size={25} strokeWidth={1.8} /></span>
              {#if !loading && achievement.earned}<span class="stamp"><Check size={11} strokeWidth={3} /></span>{/if}
            </span>
            <span>{award.title}</span>
          </button>
        </li>
      {/each}
    </ul>
    <p class="criterion" id={id + '-detail'} aria-live="polite">
      {#if selected}
        {#if selected.earned}<Check size={15} aria-hidden="true" />
        {:else}<LockKeyhole size={14} aria-hidden="true" />{/if}
        {selected.previous ? 'Earned on the previous course.' : selected.earned ? awards[selected.id].completed : awards[selected.id].criterion}
      {:else}<span class="skeleton" aria-hidden="true"></span>{/if}
    </p>
  </div>
</section>

<style>
  .achievements { min-inline-size: 0; container: achievement-shelf / inline-size; }
  header { display: flex; align-items: baseline; justify-content: space-between; gap: .6rem; margin-block-end: .55rem; }
  header p { color: var(--muted); font-size: .83rem; }
  .case { overflow: hidden; border: 1px solid var(--line); border-radius: .72rem; background: var(--panel); }
  ul {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    list-style: none;
    margin: 0;
    padding: .65rem;
    gap: .28rem;
    background: linear-gradient(174deg, var(--hero-panel), var(--panel) 82%);
  }
  li { min-inline-size: 0; --medal-metal: var(--accent); --medal-ink: var(--link); --medal-enamel: var(--hero-panel); }
  li[data-award='solo'] { --medal-metal: #8cbaca; --medal-ink: var(--blue); --medal-enamel: var(--blue-soft); }
  li[data-award='transfer'] { --medal-metal: #9cbd94; --medal-ink: var(--sage); --medal-enamel: var(--sage-soft); }
  li[data-award='full-track'] { --medal-metal: #d9a067; --medal-ink: var(--amber); --medal-enamel: var(--amber-soft); }
  li[data-award='all-topics'] { --medal-metal: #e4bd71; --medal-ink: var(--amber); --medal-enamel: var(--amber-soft); }
  button {
    --finish: var(--line);
    --bevel: var(--soft);
    --face: var(--panel);
    --octagon: polygon(29% 2%, 71% 2%, 98% 29%, 98% 71%, 71% 98%, 29% 98%, 2% 71%, 2% 29%);
    display: grid;
    grid-template-rows: auto minmax(2.5em, 1fr);
    justify-items: center;
    align-items: center;
    gap: .25rem;
    width: 100%;
    height: 100%;
    padding: .65rem .2rem .31rem;
    border: 1px solid transparent;
    border-radius: .45rem;
    background: transparent;
    color: var(--muted);
    text-align: center;
    font-size: .83rem;
    line-height: 1.2;
    font-weight: 640;
  }
  button:not(:disabled):hover, button:focus-visible { background: var(--panel); color: var(--ink); }
  button:disabled { cursor: default; }
  button:focus-visible { outline-offset: 1px; }
  button[aria-pressed='true'] { border-color: var(--line); background: var(--panel); color: var(--ink); }
  button.earned { --finish: var(--medal-metal); --bevel: color-mix(in srgb, var(--medal-metal), #32241b 44%); --face: var(--medal-enamel); color: var(--ink); }
  .medal {
    position: relative;
    display: grid;
    place-items: center;
    isolation: isolate;
    inline-size: clamp(3rem, 9.2cqi, 4.6rem);
    aspect-ratio: 1;
  }
  .earned .medal::before {
    content: '';
    position: absolute;
    inset: -20%;
    z-index: -1;
    background: radial-gradient(closest-side, color-mix(in srgb, var(--medal-metal) 52%, transparent), transparent);
  }
  .rim {
    position: absolute;
    inset: 0;
    isolation: isolate;
    clip-path: var(--octagon);
    display: grid;
    place-items: center;
    background: conic-gradient(from 22.5deg, var(--finish) 12.5%, var(--bevel) 12.5% 25%, var(--finish) 25% 50%, var(--bevel) 50% 62.5%, var(--finish) 62.5% 75%, var(--bevel) 75% 87.5%, var(--finish) 87.5%);
  }
  .rim::before, .rim::after { content: ''; position: absolute; z-index: -1; clip-path: var(--octagon); }
  .rim::before { inset: 3px; background: linear-gradient(143deg, var(--bevel), var(--finish)); }
  .rim::after { inset: 5px; background: var(--face); }
  .earned .rim {
    color: var(--medal-ink);
    background: conic-gradient(from 22.5deg, var(--finish) 12.5%, var(--bevel) 12.5% 37.5%, var(--finish) 37.5% 62.5%, var(--bevel) 62.5% 75%, var(--finish) 75% 87.5%, #fff1d6 87.5%);
  }
  .earned .rim::after {
    background: linear-gradient(129deg, transparent 32%, light-dark(#fff9, #fff2) 46%, transparent 60%) 100% / 205% 100% no-repeat, var(--face);
    transition: background-position .52s ease-out;
  }
  .earned:hover .rim::after, .earned:focus-visible .rim::after { background-position: 0%; }
  .stamp {
    position: absolute;
    right: 0;
    bottom: .03rem;
    display: grid;
    place-items: center;
    width: 1.15rem;
    height: 1.15rem;
    border: 2px solid var(--panel);
    border-radius: 50%;
    background: var(--sage);
    color: var(--panel);
  }
  .criterion {
    display: flex;
    align-items: flex-start;
    gap: .45rem;
    min-block-size: 3.15rem;
    padding: .72rem 1rem;
    border-block-start: 1px solid var(--line);
    color: var(--muted);
    font-size: .88rem;
    line-height: 1.4;
  }
  .criterion :global(svg) { flex: none; margin-block-start: .12rem; }
  .skeleton { inline-size: min(10rem, 100%); block-size: .7rem; margin-block-start: .28rem; border-radius: .2rem; background: var(--soft); }
  @container achievement-shelf (max-width: 28rem) {
    ul { grid-template-columns: repeat(6, minmax(0, 1fr)); padding: .45rem; }
    li { grid-column: span 2; }
    li:nth-child(4) { grid-column: 2 / span 2; }
    button { padding-block-start: .4rem; font-size: .76rem; }
    .medal :global(.rim svg) { width: 20px; height: 20px; }
  }
  @media (prefers-reduced-motion: reduce) { .earned .rim::after { transition: none; } }
</style>
