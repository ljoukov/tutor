<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import AuthEntry from '#lib/components/AuthEntry.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  let fragment = $state('');
  afterNavigate(() => { fragment = location.hash; });
  let signInHref = $derived.by(() => {
    if (!fragment) return data.signInHref;
    const url = new URL(data.signInHref, location.origin);
    const destination = new URL(url.searchParams.get('returnTo') ?? '/', location.origin);
    if (!destination.hash) destination.hash = fragment;
    url.searchParams.set('returnTo', destination.pathname + destination.search + destination.hash);
    return url.pathname + url.search;
  });
</script>

<svelte:head><title>Welcome · BIO</title></svelte:head>
<AuthEntry href={signInHref} available={data.authConfigured} />
