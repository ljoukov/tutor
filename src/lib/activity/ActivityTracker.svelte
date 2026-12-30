<script lang="ts">
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { getStudyScreen } from '#lib/focus/study-screen.svelte.js';
  import { startActivity } from './tracker';

  let { account }: { account: string | null } = $props();
  const resource = $derived.by(() => {
    // Obtain subject IDs from loaded, validated data. Never capture the URL, query, or referrer.
    const data = page.data as {question?:{id:string}; writtenSubject?:{id:string}; year?:number};
    if (data.question) return data.question.id;
    if (data.writtenSubject) return 'written:' + data.writtenSubject.id;
    if (data.year) return 'paper-' + data.year;
    switch (page.route.id) {
      case '/curriculum': return 'curriculum';
      case '/curriculum/papers': return 'papers';
      case '/progress': return 'progress';
      default: return 'home';
    }
  });
  const problemSnapshot = $derived((page.data as { problemSnapshot?: string }).problemSnapshot);
  const screen = getStudyScreen();
  let tracker = $state.raw<ReturnType<typeof startActivity>>();
  $effect(() => {
    const owner = account;
    const current = untrack(() => startActivity(owner, () => resource, () => problemSnapshot, screen));
    tracker = current;
    return () => {current.stop(); tracker = undefined;};
  });
  $effect(() => { tracker?.navigate(); });
</script>
