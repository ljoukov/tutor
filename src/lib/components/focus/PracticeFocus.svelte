<script lang="ts">
  import { page } from '$app/state';
  import { afterNavigate } from '$app/navigation';
  import { untrack } from 'svelte';
  import Coffee from '@lucide/svelte/icons/coffee';
  import X from '@lucide/svelte/icons/x';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { chooseNextExercise } from '#lib/curriculum/next-exercise.js';
  import { getFocus, type ReturnReason } from '#lib/focus/context.svelte.ts';
  import { readPreference, writePreference } from '#lib/focus/absence.ts';
  import DailyWelcome from './DailyWelcome.svelte';
  let { height = $bindable(0) }: { height?: number } = $props();
  const focus = getFocus();
  const paper = getPaperLock();
  const practice = getProgress();
  const account = $derived(page.data.user?.id ?? null);
  const subject = $derived(page.url.pathname.startsWith('/practice/') ? page.params.id : page.data.writtenSubject?.id);
  const goal = $derived.by(() => {
    if (page.data.writtenSubject) return 'Try writing your reasoning in one sentence.';
    if (subject) {
      const previous = practice.progress[subject]?.latest;
      return previous && !previous.passed ? 'Try tracing the input from your last attempt.' : 'Try the first example by hand.';
    }
    const next = chooseNextExercise(practice.progress, practice.recommendation);
    return next ? 'Your next problem is ' + next.question.title + '.' : 'Choose a technique to revisit.';
  });
  let showNotice = $state(false);
  let settings = $state<HTMLDialogElement>();
  const noticeKey = $derived(encodeURIComponent(account ?? 'guest') + ':disclosed');
  const reasons: [ReturnReason, string][] = [['reference','Paper or docs'], ['thinking','Thinking on paper'], ['break','A break'], ['other','Something else']];

  $effect(() => {
    const owner = account;
    return untrack(() => focus.bind(owner));
  });
  $effect(() => {
    const id = subject;
    const active = !!id && !paper.active && !page.url.pathname.startsWith('/curriculum/papers/sit/');
    untrack(() => focus.enter(active));
  });
  afterNavigate(() => {
    const key = noticeKey;
    showNotice = !!account && readPreference(key) !== '1';
    if (showNotice) writePreference(key,'1');
  });
  $effect(() => {
    if (!settings) return;
    if (focus.settings && !settings.open) settings.showModal();
    if (!focus.settings && settings.open) settings.close();
  });

  function hideNotice() { writePreference(noticeKey,'1'); showNotice = false; }
</script>

<div class="strip" bind:clientHeight={height}>
  <span class="sr-only" role="status" aria-live="polite">
    {#if focus.active && !paper.active && focus.prompt === 'return'}An optional practice check-in is available.
    {:else if focus.active && !paper.active && focus.prompt === 'resume'}Welcome back. You can resume practice.{/if}
  </span>
  {#if !paper.active && focus.active && (focus.paused || focus.prompt)}
    <aside class="return" aria-label="Practice check-in">
      {#if focus.paused}
        <Coffee size={16} aria-hidden="true" /><strong>On a break</strong>
        <button type="button" onclick={() => focus.takeBreak(false)}>Resume practice</button>
      {:else if focus.reasons || focus.prompt === 'return'}
        <strong>What took you away?</strong>
        <div class="reasons">
          {#each reasons as [value,label]}<button type="button" onclick={() => focus.dismiss(value)}>{label}</button>{/each}
        </div>
        <select aria-label="Reason for time away" onchange={(e) => { const selected = e.currentTarget.value; const choice = reasons.find(([value]) => value === selected); if (choice) focus.dismiss(choice[0]); }}>
          <option value="">Choose (optional)</option>
          {#each reasons as [value,label]}<option value={value}>{label}</option>{/each}
        </select>
        <button type="button" class="quiet" onclick={() => focus.dismiss()}>Skip</button>
      {:else if focus.prompt}
        <strong>Ready to pick this up again?</strong>
        <button type="button" onclick={() => focus.dismiss()}>Resume practice</button>
        <button type="button" class="quiet" onclick={() => focus.reasons = true}>Optional note</button>
      {/if}
    </aside>
  {/if}
  {#if page.url.pathname !== '/' && !paper.active && !page.url.pathname.startsWith('/curriculum/papers/sit/')}
    <div class="greeting">{#key account + page.url.pathname}<DailyWelcome {goal}/>{/key}</div>
  {/if}
  {#if showNotice}
    <aside class="disclosure" aria-label="Practice activity">
      <span>The two BIO supervisors can see your practice time, editing activity, results and time away. <a href="/progress#activity-privacy">Details</a></span>
      <button type="button" aria-label="Dismiss activity notice" onclick={hideNotice}><X size={15} aria-hidden="true"/></button>
    </aside>
  {/if}
</div>

<dialog bind:this={settings} aria-labelledby="focus-title" onclose={() => focus.settings = false}>
  <div class="dialog-head"><h2 id="focus-title">Practice reminders</h2><button type="button" class="icon" aria-label="Close reminders" onclick={() => focus.settings = false}><X size={18} aria-hidden="true" /></button></div>
  <p>A quiet reminder after three minutes away from an open problem. Taking a break pauses reminders.</p>
  {#if focus.support === 'home-screen'}
    <p class="hint">On iPhone or iPad, add BIO to your Home Screen and open it there to enable reminders.</p>
  {:else if focus.support !== 'available'}
    <p class="hint">This browser does not support notifications.</p>
  {:else if focus.permission === 'denied' && !focus.enabled}
    <p class="hint">Notifications are blocked. You can allow them in this site's browser settings.</p>
  {:else}
    <button type="button" class="choice" disabled={focus.requesting} onclick={() => focus.toggleReminder()}>
      {focus.enabled ? 'Turn reminders off' : 'Enable reminders'}
    </button>
  {/if}
  {#if focus.settingError}<p role="status">{focus.settingError}</p>{/if}
  {#if focus.active}
    <button type="button" class="secondary" onclick={() => { focus.takeBreak(!focus.paused); focus.settings = false; }}>{focus.paused ? 'Resume practice' : 'Take a break'}</button>
  {/if}
</dialog>

<style>
  .strip { color:var(--ink); background:var(--panel); }
  .sr-only { position:absolute; inline-size:1px; block-size:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  .return,.disclosure,.greeting:not(:empty) { display:flex; gap:.7rem; align-items:center; flex-wrap:wrap; padding:.3rem clamp(.65rem,3vw,2.2rem); border-bottom:1px solid var(--line); line-height:1.4; font-size:.85rem; }
  .return { background:var(--sage-soft); }
  .reasons { display:flex; gap:.4rem; }
  .return select { display:none; }
  .return button,.return select { min-height:34px; border:1px solid var(--line); border-radius:.36rem; color:var(--ink); background:var(--panel); padding:.3rem .6rem; font:inherit; }
  .return .quiet { border-color:transparent; background:transparent; color:var(--muted); text-decoration:underline; }
  .greeting:empty { display:none; }
  .greeting:not(:empty) { color:var(--muted); }
  .disclosure { flex-wrap:nowrap; justify-content:space-between; color:var(--muted); font-size:.78rem; }
  a { color:var(--link); text-underline-offset:.14em; }
  .disclosure button,.icon { flex:none; color:var(--muted); background:transparent; border:0; display:grid; place-items:center; min-width:35px; min-height:35px; }
  button { font:inherit; cursor:pointer; }
  dialog { width:min(24rem,calc(100vw - 2rem)); padding:1.2rem; margin:auto; color:var(--ink); background:var(--panel); border:1px solid var(--line); border-radius:.75rem; }
  dialog::backdrop { background:#10171d66; }
  .dialog-head { display:flex; align-items:center; justify-content:space-between; }
  h2 { font:550 1.8rem/1.1 var(--display); }
  p { font-size:.93rem; line-height:1.5; margin:.7rem 0; }
  .hint { color:var(--muted); }
  .choice,.secondary { color:var(--ink); border:1px solid var(--line); border-radius:.4rem; padding:.45rem .75rem; min-height:42px; background:var(--sage-soft); margin:.35rem .3rem 0 0; }
  .secondary { background:transparent; }
  @media (max-width:760px) { .reasons { display:none; } .return select { display:block; max-width:47vw; } }
  @media (any-pointer:coarse) { .return button,.return select,.icon,.disclosure button,.choice,.secondary { min-height:44px; min-width:44px; } }
</style>
