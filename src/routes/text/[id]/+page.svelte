<script lang="ts">
  import { page } from '$app/state';
  import TextWorkspace from '#lib/components/text/TextWorkspace.svelte';
  import { writtenDraftKey } from '#lib/tutor/written-location.js';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
  const key = $derived(writtenDraftKey(page.data.user?.id, data.writtenSubject.id));
</script>

<svelte:head><title>{data.writtenSubject.title} · BIO</title></svelte:head>
{#key key}<TextWorkspace {data} storageKey={key} />{/key}
