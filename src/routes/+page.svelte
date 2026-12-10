<script lang="ts">
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

{#if data.home === 'supervisor'}
  <data.SupervisorRoster students={data.students} />
{:else}
  <data.LearnerHome />
{/if}
