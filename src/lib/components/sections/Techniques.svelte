<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { papers } from '#lib/curriculum/papers.js';
  import { findQuestion } from '#lib/curriculum/index.js';
  import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import { roundTopics } from '#lib/curriculum/round-one/index.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import { materialFor } from '#lib/curriculum/round-one/material.js';
  import LoadingStatus from '../LoadingStatus.svelte';

  let { reserved }: { reserved: Set<number> } = $props();
  const paper = getPaperLock();
  const practice = getProgress();
  const url = $derived(page.shallow?.url ?? page.url);
  const filters = $derived(url.searchParams);
  const track = $derived(filters.get('question') ?? '');
  const year = $derived(filters.get('year') ?? '');
  const focus = $derived(filters.get('focus') ?? '');
  const terms = $derived(normalise(filters.get('find') ?? '').split(/\s+/));
  const remaining = $derived(filters.get('remaining') === '1');
  const keywords: Record<string, string> = {
    '3.02': 'BFS breadth-first graph search', '3.03': 'BFS shortest paths',
    '3.05': 'DP dynamic programming memoisation', '3.07': 'digit DP dynamic programming',
    '3.06': 'lexicographic order ranking unranking', '2.11': 'cycle detection',
    '2.06': 'grid board flood fill', '2.12': 'parsing recursion stack', '3.09': 'enumeration backtracking'
  };

  function normalise(value: string) {
    return value.toLowerCase().replace(/q([1-3])\(([a-f])\)/g, 'q$1$2').trim();
  }

  const items = $derived(roundTopics.flatMap(topic => topic.techniques.map(item => {
    const { practice, steps, parts, guide, contests } = materialFor(item, reserved);
    const ids = [...practice, ...steps];
    const search = normalise([topic.title, keywords[topic.id], item.title, item.criterion,
      guide?.title, guide?.recognise, guide?.method, guide?.example, ...ids.map(id => findQuestion(id)?.title),
      ...parts.map(part => part.label), ...contests.map(link => 'Codeforces CF' + link.id + ' ' + link.title)
    ].join(' '));
    return { topic, item, parts, ids, search };
  })));
  const matches = $derived(items.filter(({ topic, parts, search, ids }) =>
    (!track || topic.track === Number(track)) && (!focus || topic.id === focus) &&
    (!year || parts.some(part => part.year === Number(year))) && terms.every(word => search.includes(word)) &&
    (!remaining || ids.some(id => !practice.progress[id]?.solved))
  ));

  function change(key: string, value: string) {
    const params = new URLSearchParams(url.search);
    if (value) params.set(key, value);
    else params.delete(key);
    if (key === 'question' && value && !focus.startsWith(value + '.')) params.delete('focus');
    void goto('/curriculum?' + params, { shallow: true, replace: true, reset: false });
  }
</script>

<section aria-labelledby="methods-title">
  <h2 id="methods-title">Round One techniques</h2>
  <div class="filters">
    <input type="search" aria-label="Search techniques" placeholder="Search techniques or problems" value={filters.get('find') ?? ''}
      oninput={event => change('find', event.currentTarget.value)} />
    <select aria-label="Question" value={track} onchange={event => change('question', event.currentTarget.value)}>
      <option value="">All questions</option>
      {#each [1, 2, 3] as n}<option value={String(n)}>Q{n}</option>{/each}
    </select>
    <select aria-label="Paper year" value={year} onchange={event => change('year', event.currentTarget.value)}>
      <option value="">All years</option>
      {#each [...papers].reverse().filter(entry => !reserved.has(entry.year)) as entry}<option value={String(entry.year)}>{entry.year}</option>{/each}
    </select>
    <select aria-label="Topic" value={focus} onchange={event => change('focus', event.currentTarget.value)}>
      <option value="">All topics</option>
      {#each roundTopics.filter(topic => !track || topic.track === Number(track)) as topic}<option value={topic.id}>{topic.title}</option>{/each}
    </select>
  </div>
  <div class="tools">
    <label><input type="checkbox" checked={remaining} disabled={(!practice.progressReady || practice.activityStatus === 'unavailable') && !remaining}
      onchange={e => change('remaining', e.currentTarget.checked ? '1' : '')} /> Unsolved practice</label>
    {#if track || year || focus || filters.get('find') || remaining}<a href="/curriculum?view=techniques">Reset filters</a>{/if}
  </div>
  {#if paper.active}
    <p role="status">Technique guides reopen after your timed paper.</p>
  {:else if paper.status === 'unavailable' || (remaining && practice.activityStatus === 'unavailable')}
    <p role="status">Couldn’t check your {paper.status === 'unavailable' ? 'paper status' : 'progress'}. <a data-sveltekit-reload href={url.href}>Try again</a></p>
  {:else if !paper.allowsAssistance || (remaining && !practice.progressReady)}
    <LoadingStatus label="Checking practice availability" compact />
  {:else}
    <p class="count" role="status">{matches.length} {matches.length === 1 ? 'technique' : 'techniques'}</p>
    {#each matches as { topic, item, parts } (item.id)}
      <a class="result" href={curriculumTopicHref(topic.id) + '#technique-' + item.id}>
        <span class="source" data-track={topic.track}>{year ? parts.find(part => part.year === Number(year))?.label : 'Q' + topic.track}</span>
        <span>{item.title}</span>
        <span class="topic">{topic.title}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </a>
    {:else}
      <p>No techniques match these filters. <a href="/curriculum?view=techniques">Show all techniques</a></p>
    {/each}
  {/if}
</section>

<style>
  section { min-height:65vh; line-height:1.45; }
  .filters { display:grid; grid-template-columns:2fr 1fr .85fr 1.6fr; gap:.65rem; margin-top:1.2rem; }
  .filters > * { font:inherit; min-width:0; width:100%; min-height:44px; border:1px solid var(--line); border-radius:.38rem; padding:.45rem .6rem; color:var(--ink); background:var(--panel); }
  input::placeholder { color:var(--muted); opacity:1; }
  .tools, label { display:flex; gap:.6rem; align-items:center; flex-wrap:wrap; min-height:44px; }
  .tools { justify-content:space-between; font-size:.91rem; }
  input[type=checkbox] { width:1.05rem; height:1.05rem; accent-color:var(--sage); }
  .count { margin:.8rem 0 .5rem; font-size:.86rem; font-weight:620; }
  .count, .topic { color:var(--muted); }
  a { color:var(--link); text-underline-offset:.18em; }
  .result { display:grid; align-items:center; grid-template-columns:auto minmax(0,1fr) 30% auto; gap:1rem; padding:.85rem .35rem; border-top:1px solid var(--line); text-decoration:none; font-weight:580; color:var(--ink); }
  .result:hover { background:var(--hover); }
  .source { font:550 .82rem var(--mono); }
  .source[data-track='1'] { color:var(--blue); }
  .source[data-track='2'] { color:var(--sage); }
  .source[data-track='3'] { color:var(--amber); }
  .topic { font-size:.88rem; font-weight:480; }
  .result :global(svg) { color:var(--link); }
  @media (max-width:820px) {
    .filters { grid-template-columns:1fr 1fr; }
    .filters input, .filters select:last-child { grid-column:1/-1; }
    .result { grid-template-columns:auto minmax(0,1fr) auto; gap:.25rem .5rem; }
    .result > span:nth-child(2) { grid-row:2; grid-column:1/3; }
    .result :global(svg) { grid-column:3; grid-row:1/3; }
  }
</style>
