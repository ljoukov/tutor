<script lang="ts">
  import { formatRunDuration, type PythonRunTiming } from './python/run-timing';

  let { timing }: { timing?: PythonRunTiming } = $props();
  const network = $derived(formatRunDuration(timing?.networkMs));
  const startup = $derived(formatRunDuration(timing?.startupMs));
  const run = $derived(formatRunDuration(timing?.runMs));
</script>

{#if startup || run || network}
  <dl aria-label="Python timings">
    {#if startup}<div><dt>Startup</dt><dd>{startup}</dd></div>{/if}
    {#if run}<div><dt>Run</dt><dd>{run}</dd></div>{/if}
    {#if network}<div><dt>Network</dt><dd>{network}</dd></div>{/if}
  </dl>
{/if}

<style>
  dl { display: flex; flex-wrap: wrap; gap: .25rem 1rem; margin: var(--run-timing-margin, .65rem 0 0); font-size: .8rem; color: var(--editor-muted); }
  div { display: flex; align-items: baseline; gap: .35rem; }
  dd { margin: 0; color: var(--editor-ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
