<script lang="ts">
  import SupervisorLayout from '../supervisor/+layout.svelte';
  import type { LayoutProps } from './$types';
  let { data, children }: LayoutProps = $props();
</script>

<SupervisorLayout {data} {children} params={{}} />
