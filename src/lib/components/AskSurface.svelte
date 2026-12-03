<script lang="ts">
  import { afterNavigate, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount, untrack } from 'svelte';
  import { MediaQuery, SvelteMap } from 'svelte/reactivity';
  import { MessageCircle, X } from '@lucide/svelte';
  import { Conversation, getAsk, type RunContext } from '#lib/tutor/context.svelte.ts';
  import type { SitePage, TutorPracticeRequest } from '#lib/tutor/protocol.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import TutorPanel from './workbench/TutorPanel.svelte';

  const ask = getAsk();
  const practice = getProgress();
  const dock = new MediaQuery('(min-width: 1180px)');
  const conversations = new SvelteMap<string, Conversation>();
  const pageLabels: Record<SitePage, string> = { practice: 'Practice', curriculum: 'Curriculum', papers: 'Past papers', progress: 'Progress' };
  const choices: Record<SitePage, string> = {
    practice: 'Which exercise should I try next?', curriculum: 'What should I focus on in this topic?',
    papers: 'How do I use the mark schemes?', progress: 'How do streaks and XP work?'
  };
  let dialog = $state<HTMLDialogElement>();
  let heading = $state<HTMLHeadingElement>();
  let mounted = $state(false);
  const questionId = $derived(page.params.id && page.url.pathname.startsWith('/practice/') ? page.params.id : undefined);
  const sitePage: SitePage = $derived(({ '/curriculum': 'curriculum', '/papers': 'papers', '/progress': 'progress' } as const)[page.url.pathname as '/curriculum' | '/papers' | '/progress'] ?? 'practice');
  const topic = $derived(sitePage === 'curriculum' ? page.url.searchParams.get('topic') ?? undefined : undefined);
  const paperYear = $derived(sitePage === 'papers' && /^#paper-\d{4}$/.test(page.url.hash) ? Number(page.url.hash.slice(7)) : undefined);
  const key = $derived(questionId ? `exercise/${questionId}` : [sitePage, topic, paperYear].filter(Boolean).join('/'));
  const exercise = $derived(ask.exercise?.());
  const title = $derived(questionId && exercise?.questionId === questionId ? exercise.title : paperYear ? `Round One · ${paperYear}` : pageLabels[sitePage]);
  const conversation = $derived(conversations.get(key));

  function snapshot(): Partial<TutorPracticeRequest> {
    if (questionId) {
      return { questionId, code: (ask.run?.code ?? exercise?.code ?? '').slice(0,12_000), runOutput: (ask.run?.runOutput ?? exercise?.runOutput ?? '').slice(0,5000) };
    }
    const solved = Object.entries(practice.progress).filter(([,item]) => item.solved).map(([id]) => id);
    const { todaySolved, dailyStreak, weeklyStreak, points, bonusPoints } = practice.activity;
    return { page: sitePage, topic, year: paperYear, solved: solved.slice(0,200), activity: { todaySolved, dailyStreak, weeklyStreak, points, bonusPoints } };
  }

  // Transfer only the case explicitly requested by the guest, once, to the same tab after Google sign-in.
  const storageKey = 'bio:ask:pending-run';
  let handoff = $state('');
  const signInHref = $derived.by(() => {
    const url = new URL(page.url.href);
    url.searchParams.set('panel','ask');
    if (handoff && questionId && ask.run) url.searchParams.set('askRun',handoff);
    return '/auth/start?' + new URLSearchParams({ returnTo: url.pathname + url.search + url.hash });
  });

  function prepareSignIn() {
    if (!ask.run || !questionId || !handoff) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify({ id: handoff, questionId, run: ask.run, at: Date.now() })); } catch {}
  }

  afterNavigate(() => {
    const url = new URL(page.url.href);
    if (!['ask','tutor'].includes(url.searchParams.get('panel') ?? '')) return;
    ask.show();
    const id = url.searchParams.get('askRun');
    if (id && page.data.user && questionId) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as { id: string; questionId: string; at: number; run: RunContext } | null;
        sessionStorage.removeItem(storageKey);
        if (saved?.id === id && saved.questionId === questionId && Date.now() - saved.at < 15 * 60_000) {
          if (typeof saved.run?.label === 'string' && typeof saved.run.code === 'string' && typeof saved.run.runOutput === 'string') ask.aboutRun(saved.run);
        }
      } catch {}
    }
    url.searchParams.delete('panel'); url.searchParams.delete('askRun');
    replaceState(url, page.state);
  });

  onMount(() => {
    mounted = true;
    handoff = crypto.randomUUID();
  });

  $effect(() => {
    const contextKey = key;
    untrack(() => {
      if (!conversations.has(contextKey)) {
        if (conversations.size >= 24) conversations.delete(conversations.keys().next().value!);
        conversations.set(contextKey, new Conversation());
      }
    });
    return () => { ask.run = null; };
  });

  $effect(() => {
    if (!mounted || !dialog) return;
    const el = dialog;
    const visible = ask.open;
    const desktop = dock.current;
    if (!visible) {
      if (el.open) { el.close(); ask.trigger?.focus({preventScroll: true}); }
      return;
    }
    if (el.open && el.matches(':modal') !== !desktop) el.close();
    if (!el.open) {
      if (desktop) el.show(); else el.showModal();
      heading?.focus({ preventScroll: true });
    }
  });

  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape' && ask.open) { event.preventDefault(); ask.hide(); }
  }
  function backdrop(event: MouseEvent) {
    if (event.target !== dialog || !dialog || dock.current) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientY < rect.top || event.clientY >= rect.bottom || event.clientX < rect.left || event.clientX >= rect.right) ask.hide();
  }
</script>

<svelte:window onkeydown={escape} />
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
<dialog id="bio-ask" bind:this={dialog} aria-labelledby="bio-ask-title" oncancel={(e) => { e.preventDefault(); ask.hide(); }} onclick={backdrop}>
  <div class="heading">
    <span class="symbol"><MessageCircle size={18} aria-hidden="true" /></span>
    <h2 id="bio-ask-title" tabindex="-1" bind:this={heading}>Ask</h2>
    <button type="button" aria-label="Close Ask" onclick={() => ask.hide()}><X size={19} aria-hidden="true" /></button>
  </div>
  <div class="subject">{title}</div>
  {#key key}
    {#if mounted && conversation}
      <TutorPanel active={ask.open} thread={conversation} {snapshot} run={ask.run} isExercise={!!questionId}
        suggestion={questionId ? 'Where should I start?' : choices[sitePage]} {signInHref} {prepareSignIn} />
    {/if}
  {/key}
</dialog>

<style>
  dialog { position: fixed; inset: auto 0 0; margin: 0; width: 100%; max-width: none; max-height: calc(100dvh - 1rem); height: min(34rem, 75dvh); border: 1px solid var(--line); border-bottom: 0; border-radius: .85rem .85rem 0 0; padding: 0 0 env(safe-area-inset-bottom, 0px); background: var(--panel); color: var(--ink); box-shadow: 0 -.4rem 1.5rem #0002; z-index: 7; overflow: hidden; }
  dialog[open] { display: flex; flex-direction: column; }
  :global(body:has(#bio-ask:modal)) { overflow: hidden; }
  dialog::backdrop { background: #0e141a60; }
  .heading { display: flex; align-items: center; gap: .52rem; padding: .4rem .5rem .25rem .95rem; }
  h2 { flex: 1; font: 670 1.12rem/1.2 'Instrument Sans Variable',sans-serif; letter-spacing: -.025em; }
  h2:focus { outline: none; }
  .symbol { color: var(--sage); display: grid; }
  .heading button { display: grid; place-content: center; width: 40px; height: 40px; background: transparent; color: var(--muted); border: 0; border-radius: .35rem; }
  .heading button:hover { background: var(--hover); color: var(--ink); }
  .subject { border-bottom: 1px solid var(--line); color: var(--muted); padding: 0 .95rem .65rem; font-size: .85rem; }
  @media (min-width: 1180px) {
    dialog { inset: var(--app-header-height) 0 0 auto; width: var(--ask-width); height: calc(100dvh - var(--app-header-height)); max-height: none; border: 0; border-left: 1px solid var(--line); border-radius: 0; box-shadow: none; }
  }
  @media (any-pointer: coarse) { .heading button { width: 44px; height: 44px; } }
</style>
