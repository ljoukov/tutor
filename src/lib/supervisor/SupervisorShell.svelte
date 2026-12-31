<script lang="ts">
  import ChartNoAxesColumn from '@lucide/svelte/icons/chart-no-axes-column';
  import AccountMenu from '#lib/components/AccountMenu.svelte';
  import NewYear from '#lib/components/NewYear.svelte';
  import type { Learner } from '#lib/auth/types.js';
  import type { Snippet } from 'svelte';
  let { user, children }: { user: Learner | null; children: Snippet } = $props();
</script>

<svelte:head><meta name="robots" content="noindex,nofollow" /></svelte:head>
<a class="skip-link button" href="#report">Skip to report</a>
<header>
  <div class="shell">
    <a class="brand" href="/" aria-label="BIO supervisor home" data-sveltekit-preload-data="tap"><span class="mark"><ChartNoAxesColumn size={20}/><NewYear /></span><strong>BIO</strong><span>Supervisor</span></a>
    <div class="controls">
      {#if user}
        <a class="feedback-link" href="/feedback">Feedback</a>
        <AccountMenu {user} />
      {/if}
    </div>
  </div>
</header>
<main id="report" tabindex="-1" data-sveltekit-preload-data="tap">{@render children()}</main>

<style>
  header{border-bottom:1px solid var(--line);background:var(--panel)}
  .shell{min-height:66px;width:min(1224px,calc(100% - clamp(2rem,8vw,7rem)));margin:auto;display:flex;align-items:center;justify-content:space-between;gap:1rem}
  .brand,.controls,.mark{display:inline-flex;align-items:center}
  .brand{color:var(--ink);text-decoration:none;gap:.55rem}
  .brand strong{font-size:1.11rem;letter-spacing:-.05em}
  .brand>span:last-child{color:var(--muted);border-left:1px solid var(--line);padding-left:.65rem;font-size:.9rem}
  .mark{position:relative;background:var(--accent);color:var(--on-accent);padding:.4rem;border-radius:.35rem}
  .controls{gap:clamp(.45rem,2.5vw,1rem)}
  .feedback-link{display:inline-flex;align-items:center;min-height:44px;color:var(--link);font-weight:620;font-size:.89rem}
  @media(max-width:440px){.shell{min-height:59px}}
</style>
