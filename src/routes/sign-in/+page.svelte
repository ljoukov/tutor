<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>
<svelte:head><title>Sign in · BIO Supervisor</title></svelte:head>
<section class="page login">
  <h1>Student activity</h1>
  {#if data.denied}<p role="alert">This Google account doesn’t have supervisor access.</p>{/if}
  <a class="button primary" href={data.signIn} data-sveltekit-reload data-sveltekit-preload-data="false">Sign in with Google <ArrowRight size={17}/></a>
</section>
<style>.login{padding-block:clamp(4rem,13vw,10rem)}.login h1{max-width:12ch}.login p{color:var(--muted);margin-top:1rem}.login a{margin-top:1.7rem}</style>
