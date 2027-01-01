<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import QualityLink from './QualityLink.svelte';
  import type { ReplayContent, ReplayEvent, ReplayPage, ReviewProblem } from '#lib/supervisor/replay.js';

  let { replay, uid, problem, date }: { replay: ReplayPage; uid: string; problem: ReviewProblem; date: string | null } = $props();
  let position = $state<number>();
  const current = $derived(position ?? replay.selection);
  const event = $derived(replay.events[current]);
  const work = $derived(!event?.thread ? event : replay.events.findLast((item, index) =>
    index < current && !item.thread && (item.snapshot || item.deferred || item.kind === 'submit')));
  const threads = $derived([...new Map(replay.events.flatMap(({ thread }) => thread ? [[thread.id, thread] as const] : [])).values()]);
  const closest = $derived(replay.events.findLast((entry, index) => index <= current && entry.thread));
  const displayedThread = $derived(closest?.thread?.id ?? threads[0]?.id);
  const messages = $derived(displayedThread ? replay.events.filter((item) => item.thread?.id === displayedThread) : []);
  let conversation = $state<HTMLOListElement>();
  $effect(() => {
    if (!conversation || !messages.length) return;
    const selected = conversation.children[Math.max(0, messages.findIndex(item => item.id === closest?.id))];
    if (selected) {
      const box = conversation.getBoundingClientRect();
      const entry = selected.getBoundingClientRect();
      conversation.scrollTop += entry.top - box.top - Math.max(0, (box.height - entry.height) / 2);
    }
  });

  // Only snapshots and attachments outside the initial payload need a read.
  // This cache is local to one learner's mounted replay.
  const details = new SvelteMap<string, ReplayContent | 'loading' | 'error'>();
  async function loadDetail(item: ReplayEvent) {
    if (!item.deferred || (details.has(item.id) && details.get(item.id) !== 'error')) return;
    details.set(item.id, 'loading');
    const query = new URLSearchParams({ event: item.id });
    if (item.thread) query.set('thread', item.thread.id);
    try {
      const response = await fetch('/student/' + encodeURIComponent(uid) + '/history/' + encodeURIComponent(problem.id) + '?' + query,
        { redirect: 'error', signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error();
      const content: ReplayContent = await response.json();
      if (item.thread ? !content.attachment : typeof content.snapshot?.text !== 'string') throw new Error();
      details.set(item.id, content);
    } catch { details.set(item.id, 'error'); }
  }
  const checkpoint = $derived(work?.deferred ? details.get(work.id) : work);
  $effect(() => {
    const selected = work;
    if (!selected?.deferred) return;
    const timer = setTimeout(() => void loadDetail(selected), 100);
    return () => clearTimeout(timer);
  });
  const workLabel = $derived(problem.kind === 'coding' ? 'Code' : 'Written answer');
  const time = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' });
  function move(next: number) { position = next; }
</script>

<section class="history" aria-labelledby="history-title">
  <header class="history-head">
    <h2 id="history-title">{problem.kind === 'ask' ? 'Conversation history' : 'Problem history'}</h2>
    {#if replay.events.length}<span>{replay.events.length} recorded {replay.events.length === 1 ? 'event' : 'events'}</span>{/if}
  </header>
  {#if event}
    <div class="scrubber">
      <label for="replay-position">Timeline</label>
      <div class="track">
        <button type="button" aria-label="Previous event" disabled={current === 0} onclick={() => move(current - 1)}><ChevronLeft size={17}/></button>
        <input id="replay-position" type="range" min="0" max={replay.events.length - 1} value={current}
          disabled={replay.events.length === 1} aria-valuetext={event.label + ', ' + time.format(event.at) + ' UTC'}
          oninput={(change) => move(change.currentTarget.valueAsNumber)} />
        <button type="button" aria-label="Next event" disabled={current === replay.events.length - 1} onclick={() => move(current + 1)}><ChevronRight size={17}/></button>
      </div>
      <div class="ends"><span>{time.format(replay.events[0].at)}</span><span>{time.format(replay.events[replay.events.length - 1].at)} UTC</span></div>
      <label class="jump">Jump to an event
        <select value={current} onchange={(change) => move(Number(change.currentTarget.value))}>
          {#each replay.events as entry, index (entry.id)}
            <option value={index}>{time.format(entry.at)} · {entry.label}{entry.result ? ' · ' + entry.result : ''}</option>
          {/each}
        </select>
      </label>
    </div>
    <div class="selected" aria-live="polite">
      <div><strong>{event.label}</strong><time datetime={new Date(event.at).toISOString()}>{time.format(event.at)} UTC{event.replyTiming ? ' · approximate' : ''}</time></div>
      {#if event.result}<p>{event.result}</p>{/if}
      {#if event.feedback}<p>{event.feedback}</p>{/if}
      {#if replay.firstAcceptedId && problem.kind === 'coding'}
        <QualityLink {uid} problemId={problem.id} {date} attemptId={event.acceptedAttemptId ?? replay.firstAcceptedId}
          label={event.acceptedAttemptId ? 'View code review' : 'Review first accepted solution'} />
      {/if}
    </div>
    {#if problem.kind !== 'ask'}<section class="artifact" aria-labelledby="work-title">
      <h3 id="work-title">{workLabel}{work && work.id !== event.id ? ' at last checkpoint' : ''}</h3>
      {#if work && checkpoint === 'error'}
        <p role="alert">Could not load this checkpoint. <button class="retry" type="button" onclick={() => loadDetail(work!)}>Try again</button></p>
      {:else if work && (!checkpoint || checkpoint === 'loading')}
        <LoadingStatus label="Loading checkpoint" compact />
      {:else if checkpoint && typeof checkpoint !== 'string' && checkpoint.snapshot}
        {#if checkpoint.snapshot.truncated}<p class="quiet">The recorded snapshot shows the beginning of this version.</p>{/if}
        {#if checkpoint.snapshot.text}<pre><code>{checkpoint.snapshot.text}</code></pre>
        {:else}<p class="quiet">The editor was empty at this point.</p>{/if}
      {:else}<p class="quiet">No {workLabel.toLowerCase()} snapshot was saved for this point.</p>{/if}
    </section>{/if}
    <section class="artifact" aria-labelledby="ask-title">
      <div class="ask-head">
        <h3 id="ask-title">Ask conversations</h3>
        {#if threads.length > 1}
          <select aria-label="Ask conversation" value={displayedThread} onchange={(change) => move(replay.events.findLastIndex(item => item.thread?.id === change.currentTarget.value))}>
            {#each threads as option (option.id)}<option value={option.id}>Conversation {option.number}</option>{/each}
          </select>
        {/if}
      </div>
      {#if messages.length}
        <ol class="messages" bind:this={conversation}>
          {#each messages as item (item.id)}
            <li class:reply={item.kind === 'reply'} aria-current={item.id === event.id ? 'true' : undefined}>
              <div class="message-heading">
                <strong>{item.kind === 'reply' ? 'Ask' : 'Student'}</strong>
                <button type="button" class="jump-message" onclick={() => move(replay.events.indexOf(item))} title="Show this event on the timeline">
                  <time datetime={new Date(item.at).toISOString()}>{time.format(item.at)} UTC{item.replyTiming ? ' · approximate' : ''}</time>
                </button>
              </div>
              {#if item.message && item.kind === 'reply'}
                <div class="message-body"><ProblemProse text={item.message} mode="reply" /></div>
              {:else}<p>{item.message}</p>{/if}
              {#if item.attachment || item.deferred}
                {@const detail = item.deferred ? details.get(item.id) : item}
                {@const attachment = typeof detail === 'object' ? detail.attachment : undefined}
                {@const review = attachment?.review}
                {@const change = review?.selection}
                <details class="attachment" ontoggle={(e) => { if (e.currentTarget.open) void loadDetail(item); }}>
                  <summary>
                    {review ? 'Code review attached to this message' : 'Work attached to this message'}
                    {#if change}{' · ' + (change.from === change.to ? 'Line ' + change.from : 'Lines ' + change.from + '–' + change.to)}{/if}
                  </summary>
                  {#if detail === 'error'}
                    <p role="alert">Could not load the attachment. <button class="retry" type="button" onclick={() => loadDetail(item)}>Try again</button></p>
                  {:else if !detail || detail === 'loading'}
                    <LoadingStatus label="Loading attachment" compact />
                  {/if}
                  {#if review?.note}<p>{review.note}</p>{/if}
                  {#if change}
                    <p>{change.explanation}</p>
                    <h4>Selected lines</h4><pre><code>{change.before}</code></pre>
                    {#if change.replacement !== undefined}
                      <h4>Suggested change</h4>
                      {#if change.replacement}<pre><code>{change.replacement}</code></pre>{:else}<p>Remove these lines.</p>{/if}
                    {/if}
                  {/if}
                  {#if attachment?.code}<h4>Python code</h4><pre><code>{attachment.code}</code></pre>{/if}
                  {#if attachment?.writtenAnswer}<h4>Written answer</h4><pre>{attachment.writtenAnswer}</pre>{/if}
                  {#if attachment?.runOutput}<h4>Run result</h4><pre>{attachment.runOutput}</pre>{/if}
                </details>
              {/if}
            </li>
          {/each}
        </ol>
      {:else}<p class="quiet">No Ask messages recorded.</p>{/if}
    </section>
  {:else}
    <p class="quiet empty">{problem.kind === 'ask' ? 'No general Ask conversations have been recorded.' : 'No work or Ask conversations have been recorded for this problem.'}</p>
  {/if}
</section>

<style>
  .history { border-top: 2px solid var(--line); padding-top: 1rem; min-block-size: 27rem; min-width: 0; }
  .history-head, .ask-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .5rem; }
  h2 { font-size: 1.85rem; }
  h3 { font: inherit; font-size: 1rem; font-weight: 650; }
  .history-head span, .quiet, time { color: var(--muted); font-size: .84rem; }
  .scrubber { background: var(--hero); border: 1px solid var(--hero-line); border-radius: .5rem .5rem 0 0; padding: .85rem; margin-top: .85rem; }
  .scrubber > label { font-size: .85rem; font-weight: 620; }
  .track { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: .7rem; margin-top: .25rem; }
  .track input { width: 100%; min-width: 0; min-height: 36px; margin: 0; accent-color: var(--accent); }
  .track button { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--line); border-radius: .3rem; color: var(--ink); background: var(--panel); }
  .track button:disabled { opacity: .4; }
  .ends { display: flex; gap: .55rem; justify-content: space-between; color: var(--muted); font-size: .76rem; }
  .jump { display: grid; gap: .3rem; margin-top: .65rem; }
  select { width: 100%; padding: .38rem; min-height: 38px; border: 1px solid var(--line); border-radius: .3rem; color: var(--ink); background: var(--panel); font: inherit; text-overflow: ellipsis; }
  .ask-head select { width: auto; max-width: 100%; font-size: .85rem; }
  .selected { border: 1px solid var(--line); border-top: 0; padding: .8rem .85rem; min-height: 5.3rem; background: var(--panel); }
  .selected > div, .message-heading { display: flex; gap: .35rem .75rem; flex-wrap: wrap; align-items: baseline; }
  .selected p { margin: .3rem 0 0; overflow-wrap: anywhere; }
  .artifact { margin-top: 1rem; border-top: 1px solid var(--line); padding-top: .65rem; }
  pre { margin: .55rem 0 0; overflow: auto; max-block-size: 26rem; padding: .75rem; border: 1px solid var(--line); border-radius: .35rem; background: var(--panel); font: .84rem/1.55 var(--mono); }
  .quiet { margin-top: .5rem; }
  .jump-message, .retry { background: none; border: 0; color: var(--link); padding: .25rem 0; text-decoration: underline; text-underline-offset: .18em; }
  .jump-message time { color: inherit; }
  .messages li[aria-current] { outline: 2px solid var(--link); outline-offset: -2px; }
  .messages { display: grid; max-block-size: 65vh; overflow: auto; gap: .5rem; list-style: none; padding: 0; margin: .55rem 0 0; }
  .messages li { padding: .65rem .8rem; border-left: 2px solid var(--line); background: var(--panel); min-width: 0; }
  .messages .reply { border-left-color: var(--sage); }
  .messages p { margin: .25rem 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .message-body { margin-top: .25rem; }
  .attachment h4 { margin: .55rem 0 0; font: inherit; font-size: .85rem; font-weight: 650; }
  .attachment pre { margin-top: .25rem; }
  summary { cursor: pointer; color: var(--link); margin-top: .4rem; font-size: .85rem; }
</style>
