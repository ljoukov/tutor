<script lang="ts">
  import { ArrowUpRight, Check, Play } from '@lucide/svelte';

  let { title, description, track, href, external = false, solved = false }: {
    title: string; description?: string; track?: number | string; href: string; external?: boolean; solved?: boolean;
  } = $props();
</script>

<a {href} class="problem" target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
  {#if track}<span class="track">Q{track}</span>{/if}
  <div class="details">
    <strong>{title}</strong>
    {#if description}<span>{description}</span>{/if}
  </div>
  <span class="action">
    {#if solved}<Check size={16} aria-hidden="true" /> <span>Solved</span>
    {:else if external}<span>Open paper</span> <ArrowUpRight size={16} aria-hidden="true" />
    {:else}<span>Practise</span> <Play size={14} aria-hidden="true" />{/if}
  </span>
</a>

<style>
  .problem { display: flex; min-height: 72px; gap: 1rem; align-items: center; border-bottom: 1px solid var(--line); padding: .9rem .8rem; text-decoration: none; }
  .problem:hover { background: #edf1e5; }
  .track { min-width: 40px; padding: .4rem; display: grid; place-items: center; border-radius: .28rem; background: #e6eddf; color: var(--forest); font: 500 .8rem var(--mono); }
  .details { display: grid; gap: .19rem; }
  .details span { font-size: .9rem; color: var(--muted); line-height: 1.35; }
  .action { display: flex; align-items: center; gap: .38rem; margin-left: auto; color: var(--leaf); font-size: .86rem; white-space: nowrap; font-weight: 650; }
  @media (max-width: 470px) { .problem { gap: .65rem; padding-inline: .3rem; } .action span { position: absolute; clip-path: inset(50%); } }
</style>
