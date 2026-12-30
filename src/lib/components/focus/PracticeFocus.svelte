<script lang="ts">
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import Coffee from '@lucide/svelte/icons/coffee';
  import X from '@lucide/svelte/icons/x';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import { getProgress } from '#lib/progress/context.svelte.ts';
  import { getFocus, type ReturnReason } from '#lib/focus/context.svelte.ts';
  import DailyWelcome from './DailyWelcome.svelte';
  let { height = $bindable(0) }: { height?: number } = $props();
  const focus = getFocus();
  const paper = getPaperLock();
  const practice = getProgress();
  const account = $derived(page.data.user?.id ?? null);
  const codingId = $derived(page.route.id === '/practice/[id]' ? page.params.id : undefined);
  const subject = $derived(codingId ?? page.data.writtenSubject?.id);
  const canCheckIn = $derived(!!subject && paper.allowsAssistance &&
    (!codingId || (practice.progressReady && !practice.progress[codingId])));
  const goal = $derived.by(() => {
    if (!paper.allowsAssistance) return '';
    if (page.data.writtenSubject) return 'Try writing your reasoning in one sentence.';
    if (subject) {
      if (!practice.progressReady || practice.progress[subject]?.solved) return '';
      const previous = practice.progress[subject]?.latest;
      return previous && !previous.passed ? 'Try tracing the input from your last attempt.' : 'Try the first example by hand.';
    }
    return '';
  });
  let settings = $state<HTMLDialogElement>();
  const reasons: [ReturnReason, string][] = [['reference','Paper or docs'], ['thinking','Thinking on paper'], ['break','A break'], ['other','Something else']];

  $effect(() => {
    const owner = account;
    return untrack(() => focus.bind(owner));
  });
  $effect(() => {
    const id = subject;
    const active = !!id && canCheckIn;
    untrack(() => focus.enter(active));
  });
  $effect(() => {
    if (!settings) return;
    if (!paper.allowsAssistance && focus.settings) focus.settings = false;
    if (focus.settings && !settings.open) settings.showModal();
    if (!focus.settings && settings.open) settings.close();
  });
</script>

<div class="strip" class:explore={page.url.pathname === '/curriculum' || page.url.pathname === '/progress'} bind:clientHeight={height}>
  <span class="sr-only" role="status" aria-live="polite">
    {#if canCheckIn && focus.active && focus.prompt === 'return'}An optional practice check-in is available.
    {:else if canCheckIn && focus.active && focus.prompt === 'resume'}Welcome back. You can resume practice.{/if}
  </span>
  <span class="sr-only" role="status">{focus.settingFeedback}</span>
  {#if canCheckIn && focus.active && (focus.paused || focus.prompt)}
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
  {#if page.url.pathname !== '/' && !page.url.pathname.startsWith('/curriculum/papers/sit/')}
    <div class="greeting">{#key account + page.url.pathname}<DailyWelcome {goal}/>{/key}</div>
  {/if}
</div>

<dialog bind:this={settings} aria-labelledby="focus-title" onclose={(event) => { if (!event.currentTarget.open) focus.settings = false; }}>
  <div class="dialog-head"><h2 id="focus-title">Practice reminders</h2><button type="button" class="icon" aria-label="Close reminders" onclick={() => focus.settings = false}><X size={18} aria-hidden="true" /></button></div>
  <p>A quiet reminder after three minutes away from an open problem. Taking a break pauses reminders.</p>
  {#if focus.support === 'home-screen'}
    <p class="hint">On iPhone or iPad, add BIO to your Home Screen and open it there to enable reminders.</p>
  {:else if focus.support !== 'available'}
    <p class="hint">This browser does not support notifications.</p>
  {:else if focus.permission === 'denied' && !focus.enabled}
    <p class="hint">Notifications are blocked. You can allow them in this site's browser settings.</p>
  {:else}
    <button type="button" class="choice" disabled={!!focus.requesting} onclick={() => focus.toggleReminder()}>
      {focus.enabled ? 'Disable reminders' : focus.requesting === 'enable' ? 'Enabling…' : 'Enable reminders'}
    </button>
  {/if}
  {#if focus.settingError}<p role="status">{focus.settingError}</p>{/if}
  {#if focus.active}
    <button type="button" class="secondary" onclick={() => { focus.takeBreak(!focus.paused); focus.settings = false; }}>{focus.paused ? 'Resume practice' : 'Take a break'}</button>
  {/if}
</dialog>

<style>
  /* Use the page's existing top inset for a first-visit greeting. */
  .explore { position: relative; }
  .explore .greeting:not(:empty) { position: absolute; top: 100%; inset-inline: 0; background: var(--panel); }
  .strip { color:var(--ink); background:var(--panel); }
  .sr-only { position:absolute; inline-size:1px; block-size:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  .return,.greeting:not(:empty) { display:flex; gap:.7rem; align-items:center; flex-wrap:wrap; padding:.3rem clamp(.65rem,3vw,2.2rem); border-bottom:1px solid var(--line); line-height:1.4; font-size:.85rem; }
  .return { background:var(--sage-soft); }
  .reasons { display:flex; gap:.4rem; }
  .return select { display:none; }
  .return button,.return select { min-height:34px; border:1px solid var(--line); border-radius:.36rem; color:var(--ink); background:var(--panel); padding:.3rem .6rem; font:inherit; }
  .return .quiet { border-color:transparent; background:transparent; color:var(--muted); text-decoration:underline; }
  .greeting:empty { display:none; }
  .greeting:not(:empty) { color:var(--muted); }
  .greeting :global(span) { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  .icon { flex:none; color:var(--muted); background:transparent; border:0; display:grid; place-items:center; min-width:35px; min-height:35px; }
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
  @media (any-pointer:coarse) { .return button,.return select,.icon,.choice,.secondary { min-height:44px; min-width:44px; } }
</style>
