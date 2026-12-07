<script lang="ts">
  import ReviewWorkspace from '#lib/supervisor/report/ReviewWorkspace.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<ReviewWorkspace {data} />
