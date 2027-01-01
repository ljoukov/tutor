<script lang="ts">
  import { afterNavigate, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount, tick, untrack } from 'svelte';
  import { guardReload } from '#lib/release.js';
  import { MediaQuery } from 'svelte/reactivity';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import History from '@lucide/svelte/icons/history';
  import Maximize2 from '@lucide/svelte/icons/maximize-2';
  import MessageCircle from '@lucide/svelte/icons/message-circle';
  import Minimize2 from '@lucide/svelte/icons/minimize-2';
  import SquarePen from '@lucide/svelte/icons/square-pen';
  import X from '@lucide/svelte/icons/x';
  import { getAsk, type RunContext } from '#lib/tutor/context.svelte.ts';
  import { askCodeLimit, qualityAskPrompt, reviewContextLimit, type SitePage, type TutorAction, type TutorPracticeRequest } from '#lib/tutor/protocol.ts';
  import { browserValue, SubjectChat } from '#lib/tutor/chat-client.svelte.ts';
  import { writtenDraftKey } from '#lib/tutor/written-location.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { roundTopics } from '#lib/curriculum/round-one/index.js';
  import { roundSelection } from '#lib/curriculum/round-one/selection.js';
  import TutorPanel from './workbench/TutorPanel.svelte';

  let { workspace, docked }: { workspace: boolean; docked: boolean } = $props();
  const ask = getAsk();
  const practice = getProgress();
  const dock = new MediaQuery('(min-width: 1180px)');
  const pageLabels: Record<SitePage, string> = { practice: 'Practice', curriculum: 'Explore', papers: 'Paper practice', progress: 'Progress' };
  let nextModule = $state.raw<typeof import('#lib/curriculum/next-exercise.js')>();
  const choices: Record<SitePage, string> = {
    practice: 'Which exercise should I try next?', curriculum: 'What should I focus on in this topic?',
    papers: 'Where can I practise these techniques?', progress: 'What should I revisit?'
  };
  let dialog = $state<HTMLDialogElement>();
  let heading = $state<HTMLHeadingElement>();
  let historyHeading = $state<HTMLHeadingElement>();
  let historyButton = $state<HTMLButtonElement>();
  let historyOpen = $state(false);
  let expanded = $state(false);
  let mounted = $state(false);
  const account = $derived(page.data.user?.id ?? null);
  const questionId = $derived(page.params.id && page.url.pathname.startsWith('/practice/') ? page.params.id : undefined);
  const siteRoutes: Partial<Record<string, SitePage>> = { '/curriculum':'curriculum', '/curriculum/papers':'papers', '/progress':'progress', '/progress/history':'progress' };
  const sitePage = $derived(page.url.pathname.startsWith('/curriculum/papers/') ? 'papers' : siteRoutes[page.url.pathname] ?? 'practice');
  const selection = $derived(sitePage === 'curriculum' ? roundSelection(page.shallow?.url ?? page.url) : undefined);
  const yearParam = $derived(sitePage === 'papers' ? page.params.year ?? page.url.hash.match(/^#paper-(\d{4})$/)?.[1] : undefined);
  const paperYear = $derived(yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : undefined);
  const written = $derived(page.data.writtenSubject);
  const scope = $derived(questionId ? 'exercise/' + questionId : written ? 'written/' + written.id : 'general');
  const exercise = $derived.by(() => {
    const current = questionId ? ask.exercise?.() : undefined;
    return current?.questionId === questionId ? current : undefined;
  });
  const title = $derived(written?.title ?? exercise?.title ?? (questionId ? page.data.question?.title : undefined) ?? 'BIO practice');
  const context = $derived(scope === 'general' && sitePage !== 'practice' ? selection?.technique?.title ?? selection?.topic?.title ?? (paperYear ? 'Round One · ' + paperYear : pageLabels[sitePage]) : undefined);
  const hasCode = $derived(!!exercise?.code.trim());
  const reviewContext = $derived(exercise?.reviewContext?.slice(0, reviewContextLimit));
  const canReviewQuality = $derived(hasCode && !reviewContext);
  const solved = $derived(!!questionId && (exercise?.result === 'accepted' || practice.progress[questionId]?.solved === true));
  const fullReview = $derived.by(() => {
    if (!account || !questionId || !exercise || reviewContext || page.route.id !== '/practice/[id]') return;
    const record = practice.savedProgress[questionId];
    if (!record?.solved) return;
    const accepted = [record.latest, record.firstSolved, record.best, record.lastIndependent, record.firstIndependent]
      .map(attempt => attempt?.passed && attempt.questionId === questionId ? attempt.attemptId : undefined);
    const attemptId = accepted[0] ?? record.bestQuality?.attemptId ?? accepted.find(Boolean);
    if (!attemptId) return;
    // Only the current editor knows which source was accepted. Older conversations
    // can still link to saved work, but must distinguish it from the draft.
    const saved = exercise.accepted;
    const exact = saved && (saved.attemptId === record.bestQuality?.attemptId || accepted.includes(saved.attemptId)) ? saved : undefined;
    return { questionId, attemptId, exact, current: exact?.code === exercise.code };
  });
  const suggested = $derived.by(() => {
    if (sitePage === 'curriculum' && !selection?.topic) return 'Which topic should I try next?';
    if (selection?.technique) return 'Can you show me another example?';
    if (!questionId) return written ? 'How should I approach this question?' : choices[sitePage];
    if (exercise?.reviewSuggestion) return exercise.reviewSuggestion;
    if (!hasCode) return solved ? 'How could I revisit this problem?' : 'Where should I start?';
    if (exercise?.result === 'failed') return 'Help me debug this result';
    if (solved) return 'Quick review';
    return exercise?.result === 'passed' ? 'What else should I test?' : 'What should I check in my code?';
  });
  const suggestedAction = $derived<TutorAction>(questionId && canReviewQuality && solved && exercise?.result !== 'failed' ? 'quality' : 'ask');
  const chat = $derived(new SubjectChat(account, scope, contextForTurn));
  onMount(() => guardReload({
    blocked: () => chat.writing || chat.switching ? 'Wait for Ask to finish saving.'
      : chat.thread.turns.some(turn => turn.unsaved) ? 'Retry the unsent message in Ask first.' : undefined,
    save: () => chat.canRestoreDraft()
  }));
  $effect(() => {
    // Closing Ask stops its reader. A saved reply can still be pending until
    // the student next opens the thread, even after generation has finished.
    ask.unfinished = chat.writing || chat.switching || !!chat.thread.draft || chat.thread.turns.some(turn => turn.unsaved);
    return () => { ask.unfinished = false; };
  });
  const panelKey = $derived('bio:ask:open:' + encodeURIComponent(account ?? 'guest'));

  function contextForTurn(request: TutorPracticeRequest) {
    if (request.page === 'curriculum') {
      const topic = roundTopics.find((item) => item.id === request.topic);
      return topic?.techniques.find((item) => item.id === request.technique)?.title ?? topic?.title ?? pageLabels.curriculum;
    }
    if (request.page === 'papers') return request.year ? 'Round One · ' + request.year : pageLabels.papers;
    return request.page === 'progress' ? pageLabels.progress : undefined;
  }

  function snapshot(run?: RunContext): Partial<TutorPracticeRequest> {
    const utcOffsetMinutes = -new Date().getTimezoneOffset();
    const problemSnapshot = exercise?.problemSnapshot ?? (page.data as { problemSnapshot?: string }).problemSnapshot;
    if (questionId) {
      // The selected edit can refer to any line of the saved submission, including lines beyond the editor excerpt.
      if (!run && reviewContext && exercise) {
        return { questionId, utcOffsetMinutes, problemSnapshot, code: exercise.code, reviewContext };
      }
      return { questionId, utcOffsetMinutes, problemSnapshot, code: (run?.code ?? exercise?.code ?? '').slice(0, askCodeLimit), runOutput: (run?.runOutput ?? exercise?.runOutput ?? '').slice(0,5000) };
    }
    if (written) {
      const live = ask.written?.();
      const answer = live && live.writtenId === written.id ? live.answer : browserValue('localStorage', writtenDraftKey(account, written.id));
      return { writtenId:written.id, utcOffsetMinutes, problemSnapshot, writtenAnswer:answer.slice(0,6000), ...(run && { code:run.code, runOutput:run.runOutput }) };
    }
    const location = { page: sitePage, topic: selection?.topic?.id, technique: selection?.technique?.id, year: paperYear, utcOffsetMinutes };
    if (practice.activityStatus !== 'ready') return location;
    const solved = Object.entries(practice.progress).filter(([, item]) => item.solved).map(([id]) => id);
    const { todaySolved, dailyStreak, weeklyStreak, points, bonusPoints } = practice.activity;
    const next = nextModule?.resumeDraft(practice.progress, practice.recentDraft, practice.now, practice.recommendation?.basedOnTextAt)
      ?? nextModule?.stepReturn(account, practice.progress, new Date(), undefined, practice.recommendation?.basedOnTextAt)
      ?? nextModule?.chooseNextExercise(practice.progress, practice.recommendation, undefined, practice.now);
    return { ...location, nextQuestionId: next?.question.id, solved:solved.slice(0,200), activity:{ todaySolved, dailyStreak, weeklyStreak, points, bonusPoints } };
  }

  function send(action: TutorAction, text?: string, fromComposer = false) {
    if (chat.thread.closed) return;
    if (questionId && exercise?.questionId === questionId && !solved) exercise.onHelp?.();
    chat.send({ ...snapshot(), action, text: action === 'quality' ? qualityAskPrompt : text }, fromComposer);
  }

  // Transfer only an explicitly selected attachment across the Google redirect in this tab.
  const handoffKey = 'bio:ask:pending-run';
  let handoff = $state('');
  const signInHref = $derived.by(() => {
    const url = new URL(page.url.href);
    url.searchParams.set('panel','ask');
    if (handoff && scope !== 'general' && ask.run) url.searchParams.set('askRun',handoff);
    return '/welcome?' + new URLSearchParams({ returnTo: url.pathname + url.search + url.hash });
  });

  function prepareSignIn() {
    if (!ask.run || scope === 'general' || !handoff) return;
    browserValue('sessionStorage', handoffKey, JSON.stringify({ id:handoff, account, scope, run:ask.run, at:Date.now() }));
  }

  let openedFromLink = false;
  afterNavigate(() => {
    const url = new URL(page.url.href);
    if (!['ask','tutor'].includes(url.searchParams.get('panel') ?? '')) return;
    openedFromLink = true;
    ask.show();
    const id = url.searchParams.get('askRun');
    if (id && account && scope !== 'general') {
      try {
        const saved = JSON.parse(browserValue('sessionStorage', handoffKey) || 'null') as { id:string; account?:string|null; scope?:string; questionId?:string; at:number; run:RunContext } | null;
        browserValue('sessionStorage', handoffKey, '');
        if (saved?.id === id && (!saved.account || saved.account === account) && (saved.scope ?? 'exercise/' + saved.questionId) === scope && Date.now() - saved.at < 15 * 60_000) {
          if (typeof saved.run?.label === 'string' && typeof saved.run.code === 'string' && typeof saved.run.runOutput === 'string') ask.aboutRun(saved.run);
        }
      } catch { /* An expired sign-in handoff opens a normal conversation. */ }
    }
    url.searchParams.delete('panel'); url.searchParams.delete('askRun');
    replaceState(url, page.state);
  });

  onMount(() => {
    handoff = crypto.randomUUID();
    if (!openedFromLink && !page.url.searchParams.has('panel')) ask.open = browserValue('sessionStorage', panelKey) === '1';
    mounted = true;
  });

  $effect(() => {
    const current = chat;
    current.listen();
    historyOpen = false;
    return () => { current.dispose(); ask.run = null; };
  });

  $effect(() => {
    if (!mounted) return;
    const current = chat;
    browserValue('sessionStorage', panelKey, ask.open ? '1' : '');
    if (ask.open) {
      untrack(() => { void current.connect(); });
    } else {
      historyOpen = false;
      expanded = false;
      untrack(() => current.pause());
    }
  });
  $effect(() => { if (workspace) expanded = false; });
  $effect(() => {
    if (ask.open && !solved && questionId && exercise?.questionId === questionId &&
      chat.thread.turns.some((turn) => turn.status === 'answered' && !turn.notice)) exercise.onHelp?.();
  });
  $effect(() => {
    if (!mounted || !ask.open || !questionId || ask.qualityRequest !== questionId || !canReviewQuality
      || chat.availability !== 'ready' || chat.generationUnavailable || chat.busy) return;
    const current = chat;
    untrack(() => {
      const input = snapshot();
      ask.qualityRequest = null;
      historyOpen = false;
      void current.choose('new').then((selected) => {
        if (selected && chat === current && ask.open && !reviewContext) current.send({ ...input, action: 'quality', text: qualityAskPrompt }, false);
      });
    });
  });

  // General Ask uses the same recommendation as Home. Load the exercise bank only when relevant.
  $effect(() => {
    if (mounted && ask.open && scope === 'general' && !nextModule) {
      void import('#lib/curriculum/next-exercise.js').then((m) => { nextModule = m; }).catch(() => {});
    }
  });

  $effect(() => {
    const selected = ask.run;
    if (!mounted || !ask.open || !selected || scope === 'general' || chat.availability !== 'ready' || chat.generationUnavailable || chat.thread.closed) return;
    const last = chat.thread.turns.at(-1);
    if (chat.busy && !last?.interrupted) return;
    untrack(() => {
      historyOpen = false;
      const attachment = snapshot(selected);
      const text = written ? 'How can I check my reasoning with this code?' : 'Help me debug this run (' + selected.label + ').';
      if (last?.caseLabel === selected.label && last.request.code === attachment.code &&
        last.request.runOutput === attachment.runOutput && last.request.writtenAnswer === attachment.writtenAnswer) {
        // An explicit second tap should reconnect the same turn, never start a duplicate.
        if (last.status === 'failed' || last.interrupted) chat.retry(last.id);
      } else if (!chat.busy) {
        chat.send({ ...attachment, action:'ask', text }, false, selected.label);
      } else return;
      ask.run = null;
    });
  });

  $effect(() => {
    if (!mounted || !dialog) return;
    const el = dialog;
    const visible = ask.open;
    if (!visible) {
      if (el.open) { el.close(); ask.trigger?.focus({preventScroll:true}); }
      return;
    }
    const modal = !dock.current || expanded;
    const active = document.activeElement;
    const focus = active instanceof HTMLElement && el.contains(active) ? active : heading;
    if (el.open && el.matches(':modal') !== modal) el.close();
    if (!el.open) {
      if (modal) el.showModal(); else el.show();
      focus?.focus({ preventScroll:true });
    }
  });

  async function showHistory() {
    historyOpen = true;
    void chat.refresh();
    await tick();
    historyHeading?.focus({preventScroll:true});
  }

  async function hideHistory() {
    historyOpen = false;
    await tick();
    historyButton?.focus({preventScroll:true});
  }

  async function choose(action: 'select' | 'new', id?: string) {
    if (!await chat.choose(action, id)) return;
    historyOpen = false;
    await tick();
    dialog?.querySelector<HTMLTextAreaElement>('textarea')?.focus({preventScroll:true});
  }

  function dismiss(event: Event) {
    if (!ask.open) return;
    event.preventDefault();
    if (historyOpen) void hideHistory();
    else if (expanded) expanded = false;
    else ask.hide();
  }
  function backdrop(event: MouseEvent) {
    if (event.target !== dialog || !dialog?.matches(':modal')) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientY < rect.top || event.clientY >= rect.bottom || event.clientX < rect.left || event.clientX >= rect.right) {
      if (expanded) expanded = false; else ask.hide();
    }
  }

  function historyDate(timestamp: number) {
    const date = new Date(timestamp), today = new Date();
    if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString(undefined, { hour:'numeric', minute:'2-digit' });
    return date.toLocaleDateString(undefined, { month:'short', day:'numeric', year:date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined });
  }
</script>

<svelte:window onkeydown={(event) => {
  if (event.key === 'Escape' && dialog?.open && !document.querySelector('dialog:modal')) dismiss(event);
}} onfocus={() => { if (ask.open && mounted) void chat.refresh(); }} />
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
<dialog id="bio-ask" class:overlay={!workspace} class:docked class:expanded bind:this={dialog} aria-label="Ask" oncancel={dismiss} onclick={backdrop}>
  <div class="heading">
    <span class="symbol"><MessageCircle size={18} aria-hidden="true" /></span>
    <h2 tabindex="-1" bind:this={heading}>{title}</h2>
    {#if !workspace}
      <button type="button" aria-label={expanded ? 'Restore Ask size' : 'Expand Ask'} title={expanded ? 'Restore Ask size' : 'Expand Ask'} onclick={(event) => {
        expanded = !expanded;
        event.currentTarget.focus({ preventScroll: true });
      }}>
        {#if expanded}<Minimize2 size={18} aria-hidden="true" />{:else}<Maximize2 size={18} aria-hidden="true" />{/if}
      </button>
    {/if}
    <button type="button" aria-label="Close Ask" onclick={() => ask.hide()}><X size={19} aria-hidden="true" /></button>
  </div>
  {#if mounted && chat.availability === 'ready'}
    <div class="toolbar">
      {#if historyOpen}
        <button type="button" onclick={hideHistory}><ArrowLeft size={15} aria-hidden="true" /> Conversation</button>
      {:else}
        <button type="button" aria-label="History" onclick={showHistory} bind:this={historyButton}><History size={15} aria-hidden="true" /> History</button>
      {/if}
      <button type="button" aria-label="New conversation" onclick={() => choose('new')} disabled={chat.switching || chat.writing || !chat.thread.turns.length}><SquarePen size={15} aria-hidden="true" /> New conversation</button>
    </div>
  {/if}
  {#if historyOpen && chat.availability === 'ready'}
    <section class="history" aria-label="Conversation history">
      <h3 tabindex="-1" bind:this={historyHeading}>History</h3>
      {#if chat.summaries.length}
        <ul>
          {#each chat.summaries as item (item.id)}
            <li><button type="button" aria-current={item.id === chat.thread.id ? 'true' : undefined} disabled={chat.switching || chat.writing} onclick={() => choose('select',item.id)}>
              <span>{item.title}</span><time datetime={new Date(item.updatedAt).toISOString()}>{historyDate(item.updatedAt)}</time>{#if item.id === chat.thread.id}<Check size={15} aria-hidden="true" />{/if}
            </button></li>
          {/each}
        </ul>
        {#if chat.beforeThread}<button class="more" type="button" disabled={chat.loadingHistory} onclick={() => chat.moreHistory()}>Older conversations</button>{/if}
      {:else}<p>No previous conversations.</p>{/if}
      {#if chat.error}<p role="status">{chat.error}</p><button class="more" type="button" onclick={() => chat.refresh()}>Try again</button>{/if}
    </section>
  {:else if mounted}
    {#if exercise?.reviewLabel || context}<div class="subject">{exercise?.reviewLabel ?? context}</div>{/if}
    <TutorPanel active={ask.open} availability={chat.availability} errorMessage={chat.error || (chat.generationUnavailable ? 'Replies are unavailable right now.' : '')} thread={chat.thread} busy={chat.busy || chat.generationUnavailable} retryDisabled={chat.switching || chat.writing || chat.generationUnavailable} isExercise={!!questionId} {canReviewQuality} reviewing={!!reviewContext}
      {fullReview} onOpenReview={() => ask.hide()}
      canHint={!!questionId && (!solved || exercise?.result === 'failed')} suggestion={suggested} suggestionAction={suggestedAction}
      run={ask.run} {signInHref} {prepareSignIn} onSend={send} onRetry={(id) => chat.retry(id)}
      onReconnect={() => chat.connect()} onDraft={(value) => chat.draft(value)} hasEarlier={chat.beforeTurn !== null}
      loadingEarlier={chat.loadingEarlier} onEarlier={() => chat.earlier()} />
  {/if}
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
  .heading button { display: grid; place-content: center; flex: none; width: 40px; height: 40px; background: transparent; color: var(--muted); border: 0; border-radius: .35rem; }
  .heading button:hover { background: var(--hover); color: var(--ink); }
  .heading button:focus-visible { outline-offset: -2px; }
  .toolbar { display:flex; align-items:center; justify-content:space-between; gap:.5rem; padding:0 .6rem .15rem; border-bottom:1px solid var(--line); }
  .toolbar button,.more { display:inline-flex; gap:.36rem; align-items:center; min-height:36px; padding:.35rem; background:transparent; color:var(--muted); border:0; border-radius:.35rem; font:inherit; font-size:.82rem; font-weight:560; cursor:pointer; }
  .toolbar button:hover:not(:disabled),.more:hover { color:var(--ink); background:var(--hover); }
  .toolbar button:disabled { opacity:.45; cursor:default; }
  .history { flex:1; min-height:0; overflow:auto; padding:.9rem; padding-inline:var(--ask-content-gutter, .9rem); }
  .history h3 { font-size:.98rem; margin:0 0 .55rem; }
  .history p { font-size:.88rem; color:var(--muted); }
  .history ul { padding:0; margin:0; list-style:none; }
  .history li { border-top:1px solid var(--line); }
  .history li button { display:grid; grid-template-columns:minmax(0,1fr) auto auto; align-items:center; gap:.45rem; width:100%; min-height:48px; padding:.5rem .25rem; border:0; background:transparent; color:var(--ink); font:inherit; font-size:.9rem; text-align:start; cursor:pointer; }
  .history li button:hover,.history li button:focus-visible { background:var(--hover); }
  .history li span { overflow-wrap:anywhere; }
  .history time { font-size:.74rem; color:var(--muted); }
  .history :global(svg) { color:var(--sage); }
  .heading h2 { overflow-wrap:anywhere; }
  .subject { border-bottom: 1px solid var(--line); color: var(--muted); padding: .4rem .95rem; font-size: .85rem; }
  @media (min-width: 1180px) {
    dialog { inset: var(--app-header-height) 0 0 auto; width: var(--ask-width); height: calc(100dvh - var(--app-header-height)); max-height: none; border: 0; border-left: 1px solid var(--line); border-radius: 0; box-shadow: none; }
    dialog.overlay { box-shadow: -.55rem 0 1.5rem #0002; }
    dialog.docked {
      position: static; width: 100%; height: auto; min-width: 0; min-height: 0; z-index: auto;
      margin-block: var(--workspace-inset) max(var(--workspace-inset), env(safe-area-inset-bottom));
      padding: 0; border: 1px solid var(--editor-line); border-radius: .47rem;
    }
  }
  dialog.expanded {
    --ask-modal-inset: clamp(.65rem, 3vmin, 2rem);
    --ask-content-gutter: max(.95rem, calc((100% - 49rem) / 2));
    inset: 0; margin: auto;
    width: min(82rem, calc(100% - 2 * var(--ask-modal-inset)));
    height: calc(100dvh - 2 * var(--ask-modal-inset)); max-height: none;
    border: 1px solid var(--line); border-radius: .85rem;
    box-shadow: 0 .75rem 2.5rem #0003;
  }
  @media (any-pointer: coarse) { .heading button { width: 44px; height: 44px; } .toolbar button,.more { min-height:44px; } }
</style>
