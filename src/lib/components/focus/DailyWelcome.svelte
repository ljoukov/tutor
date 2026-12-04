<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { localDay } from '#lib/progress/activity.js';
  import { readPreference, writePreference } from '#lib/focus/absence.js';
  let { fallback = '', goal = '' }: { fallback?: string; goal?: string } = $props();
  let greeting = $state('');
  let ready = $state(false);
  onMount(() => {
    const key = encodeURIComponent(page.data.user?.id ?? 'guest') + ':welcome';
    let lastDay = '';
    function visit() {
      if (document.visibilityState !== 'visible') return;
      const now = new Date();
      const day = localDay(now);
      if (lastDay === day) return;
      lastDay = day;
      ready = true;
      if (readPreference(key) === day) { greeting = ''; return; }
      writePreference(key, day);
      const hour = now.getHours();
      const name = page.data.user?.name.trim().split(/\s+/)[0];
      greeting = (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '') + '.';
    }
    visit();
    document.addEventListener('visibilitychange', visit);
    return () => document.removeEventListener('visibilitychange', visit);
  });
</script>

{#if greeting}<span>{goal ? `${greeting} ${goal}` : greeting}</span>{:else if ready && fallback}{fallback}{/if}
