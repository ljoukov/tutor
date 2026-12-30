<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import { problemUrl } from './format.js';
  import QualityLink from './QualityLink.svelte';
  import type { ReplayPage, ReviewProblem } from '#lib/supervisor/replay.js';

  let { replay, uid, problem, date }: { replay: ReplayPage; uid: string; problem: ReviewProblem; date: string | null } = $props();
  let position = $state<number>();
  const current = $derived(position ?? replay.selection);
  const event = $derived(replay.events[current]);
  const prior = $derived(replay.events.slice(0, current + 1));
  const work = $derived.by(() => {
    if (!event) return undefined;
    if (event.kind === 'submit' || event.kind === 'run' || event.kind === 'edit') return event;
    return prior.findLast((item) => item.snapshot || item.kind === 'submit') ?? replay.baseline;
  });
  const threads = $derived([...new Map(prior.flatMap(({ thread }) => thread ? [[thread.id, thread] as const] : [])).values()]);
  let selectedThread = $state<string>();
  const thread = $derived(event?.thread?.id ?? (threads.some(({ id }) => id === selectedThread) ? selectedThread : threads.at(-1)?.id));
  let visibleThread = $state<string>();
  const displayedThread = $derived(visibleThread && threads.some(({ id }) => id === visibleThread) ? visibleThread : thread);
  const messages = $derived(displayedThread
    ? prior.filter((item) => (item.kind === 'ask' || item.kind === 'reply') && item.thread?.id === displayedThread)
    : []);
  const workLabel = $derived(problem.kind === 'coding' ? 'Code' : 'Written answer');
  const time = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' });
  function move(next: number) { position = next; visibleThread = undefined; }
</script>

<section class="history" aria-labelledby="history-title">
  <header class="history-head">
    <h2 id="history-title">{problem.kind === 'ask' ? 'Conversation history' : 'Problem history'}</h2>
    {#if replay.total}<span>{replay.total} recorded {replay.total === 1 ? 'event' : 'events'}</span>{/if}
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
      {#if replay.pages > 1}
        <nav class="pages" aria-label="History pages">
          {#if replay.page + 1 < replay.pages}<a href={problemUrl(uid, problem.id, undefined, date, replay.page + 1)}>Earlier events</a>{/if}
          {#if replay.page > 0}<a href={problemUrl(uid, problem.id, undefined, date, replay.page - 1)}>Later events</a>{/if}
        </nav>
      {/if}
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
      {#if work?.snapshot}
        {#if work.snapshot.truncated}<p class="quiet">The recorded snapshot shows the beginning of this version.</p>{/if}
        {#if work.snapshot.text}<pre><code>{work.snapshot.text}</code></pre>
        {:else}<p class="quiet">The editor was empty at this point.</p>{/if}
      {:else}<p class="quiet">No {workLabel.toLowerCase()} snapshot was saved for this point.</p>{/if}
    </section>{/if}
    <section class="artifact" aria-labelledby="ask-title">
      <div class="ask-head">
        <h3 id="ask-title">Ask conversations</h3>
        {#if threads.length > 1}
          <select aria-label="Ask conversation" value={displayedThread} onchange={(change) => { visibleThread = change.currentTarget.value; selectedThread = visibleThread; }}>
            {#each threads as option (option.id)}<option value={option.id}>Conversation {option.number}</option>{/each}
          </select>
        {/if}
      </div>
      {#if messages.length}
        <ol class="messages">
          {#each messages as item (item.id)}
            <li class:reply={item.kind === 'reply'}>
              <div class="message-heading"><strong>{item.kind === 'reply' ? 'Ask' : 'Student'}</strong><time datetime={new Date(item.at).toISOString()}>{time.format(item.at)}{item.replyTiming ? ' · approximate' : ''}</time></div>
              {#if item.message && item.kind === 'reply'}
                <div class="message-body"><ProblemProse text={item.message} mode="reply" /></div>
              {:else}<p>{item.message}</p>{/if}
              {#if item.attachment}
                {@const review = item.attachment.review}
                {@const change = review?.selection}
                <details class="attachment">
                  <summary>
                    {review ? 'Code review attached to this message' : 'Work attached to this message'}
                    {#if change}{' · ' + (change.from === change.to ? 'Line ' + change.from : 'Lines ' + change.from + '–' + change.to)}{/if}
                  </summary>
                  {#if review?.note}<p>{review.note}</p>{/if}
                  {#if change}
                    <p>{change.explanation}</p>
                    <h4>Selected lines</h4><pre><code>{change.before}</code></pre>
                    {#if change.replacement !== undefined}
                      <h4>Suggested change</h4>
                      {#if change.replacement}<pre><code>{change.replacement}</code></pre>{:else}<p>Remove these lines.</p>{/if}
                    {/if}
                  {/if}
                  {#if item.attachment.code}<h4>Python code</h4><pre><code>{item.attachment.code}</code></pre>{/if}
                  {#if item.attachment.writtenAnswer}<h4>Written answer</h4><pre>{item.attachment.writtenAnswer}</pre>{/if}
                  {#if item.attachment.runOutput}<h4>Run result</h4><pre>{item.attachment.runOutput}</pre>{/if}
                </details>
              {/if}
            </li>
          {/each}
        </ol>
      {:else}<p class="quiet">No Ask messages in this part of the timeline.</p>{/if}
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
  .ends, .pages { display: flex; gap: .55rem; justify-content: space-between; color: var(--muted); font-size: .76rem; }
  .jump { display: grid; gap: .3rem; margin-top: .65rem; }
  select { width: 100%; padding: .38rem; min-height: 38px; border: 1px solid var(--line); border-radius: .3rem; color: var(--ink); background: var(--panel); font: inherit; text-overflow: ellipsis; }
  .ask-head select { width: auto; max-width: 100%; font-size: .85rem; }
  .pages { margin-top: .6rem; }
  .selected { border: 1px solid var(--line); border-top: 0; padding: .8rem .85rem; min-height: 5.3rem; background: var(--panel); }
  .selected > div, .message-heading { display: flex; gap: .35rem .75rem; flex-wrap: wrap; align-items: baseline; }
  .selected p { margin: .3rem 0 0; overflow-wrap: anywhere; }
  .artifact { margin-top: 1rem; border-top: 1px solid var(--line); padding-top: .65rem; }
  pre { margin: .55rem 0 0; overflow: auto; max-block-size: 26rem; padding: .75rem; border: 1px solid var(--line); border-radius: .35rem; background: var(--panel); font: .84rem/1.55 var(--mono); }
  .quiet { margin-top: .5rem; }
  .messages { display: grid; gap: .5rem; list-style: none; padding: 0; margin: .55rem 0 0; }
  .messages li { padding: .65rem .8rem; border-left: 2px solid var(--line); background: var(--panel); min-width: 0; }
  .messages .reply { border-left-color: var(--sage); }
  .messages p { margin: .25rem 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .message-body { margin-top: .25rem; }
  .attachment h4 { margin: .55rem 0 0; font: inherit; font-size: .85rem; font-weight: 650; }
  .attachment pre { margin-top: .25rem; }
  summary { cursor: pointer; color: var(--link); margin-top: .4rem; font-size: .85rem; }
</style>
