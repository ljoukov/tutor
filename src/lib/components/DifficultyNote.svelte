<script lang="ts">
  let { reason }: { reason?: string } = $props();
</script>

{#if reason}
  <p class="difficulty-note">{reason}</p>
{/if}

<style>
  .difficulty-note {
    max-inline-size: 63ch;
    margin: .35rem 0 0;
    color: var(--difficulty-note-ink, var(--muted));
    font-size: .875rem;
    line-height: 1.45;
  }
</style>
