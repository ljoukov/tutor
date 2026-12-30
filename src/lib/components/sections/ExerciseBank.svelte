<script lang="ts">
  import { afterNavigate, beforeNavigate, goto, invalidate } from '$app/navigation';
  import { navigating, page } from '$app/state';
  import { onMount } from 'svelte';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Search from '@lucide/svelte/icons/search';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import CourseWrittenExercises from './CourseWrittenExercises.svelte';
  import { difficulties, writtenDifficultyRating, type Difficulty } from '#lib/curriculum/difficulty.js';
  import { codingLibrary, matchesSearch, searchLibrary, searchTerms } from '#lib/curriculum/exercise-library.js';
  import { curriculumBankHref, curriculumBankReturn } from '#lib/curriculum/navigation.js';
  import { roundTopics as skills } from '#lib/curriculum/round-one/index.js';
  import { reservedExercise } from '#lib/papers/reserve.js';
  import type { TextIndexRow } from '#lib/curriculum/text-index.js';
  import type { Track } from '#lib/curriculum/types.js';
  import { bioTracks } from '#lib/curriculum/units.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import { paperSourceLabels } from '#lib/papers/navigation.js';

  let { reserved, textRows, textUnavailable = false }: { reserved: Set<number>; textRows?: TextIndexRow[]; textUnavailable?: boolean } = $props();
  const practice = getProgress();
  const pageSize = 12;
  const kinds = [['', 'Coding problems'], ['written', 'Text problems']] as const;
  const skillNames = new Map(skills.map((skill) => [skill.id, skill.title]));
  const tracks = new Map(skills.map(skill => [skill.id, skill.track]));
  function inTrack(ids: string[], fallback?: Track) {
    return !activeTrack || (ids.length ? ids.some(id => tracks.get(id) === activeTrack) : activeTrack === fallback);
  }
  const currentUrl = $derived(page.shallow?.url ?? page.url);
  const activeKind = $derived(currentUrl.searchParams.get('kind') === 'written' ? 'written' : '');
  const activeTrack = $derived<Track | ''>(bioTracks.find(({ number }) => String(number) === currentUrl.searchParams.get('track'))?.number ?? '');
  const activeSkill = $derived(skills.find(({ id }) => id === currentUrl.searchParams.get('skill'))?.id ?? '');
  const activeDifficulty = $derived(difficulties.find((value) => value === currentUrl.searchParams.get('difficulty')) ?? '');
  const activeStatus = $derived(activeKind === 'written' ? '' : ['unsolved', 'solved'].find((value) => value === currentUrl.searchParams.get('status')) ?? '');
  const requestedPages = $derived(Number(currentUrl.searchParams.get('pages')));
  const pages = $derived(Number.isSafeInteger(requestedPages) && requestedPages > 0 ? requestedPages : 1);
  let searchDraft = $state<string | null>(null);
  const query = $derived(searchDraft ?? currentUrl.searchParams.get('q') ?? '');
  let queryTimer: ReturnType<typeof setTimeout> | undefined;
  let ready = $state(false);
  const pageLimit = $derived(searchDraft !== null ? pageSize : pages * pageSize);

  const filters = $derived({
    track: activeTrack,
    skill: activeSkill,
    kind: activeKind,
    difficulty: activeDifficulty,
    status: activeStatus,
    q: query,
    pages: searchDraft === null && pages > 1 ? pages : ''
  } as const);
  const filtered = $derived(Boolean(activeTrack || activeSkill || activeDifficulty || activeStatus || query.trim()));
  const bankLocation = $derived(new URL(curriculumBankHref(filters), currentUrl.origin));
  const bankReturn = $derived(curriculumBankReturn(bankLocation));
  const baseCoding = $derived(searchLibrary(
    codingLibrary.filter(({ track, skillIds, difficulty, question }) =>
      !reservedExercise(question.id, reserved) &&
      inTrack(skillIds, track) &&
      (!activeSkill || skillIds.includes(activeSkill)) &&
      (!activeDifficulty || activeDifficulty === difficulty)
    ), query, reserved
  ));
  const codings = $derived(activeStatus ? baseCoding.filter(({ question }) =>
    Boolean(practice.progress[question.id]?.solved) === (activeStatus === 'solved')
  ) : baseCoding);
  const terms = $derived(searchTerms(query));
  const written = $derived((textRows ?? []).filter(({ id, title, prompt, detail, difficulty, track, skillIds }) =>
    inTrack(skillIds, track) &&
    (!activeSkill || skillIds.includes(activeSkill)) &&
    (!activeDifficulty || activeDifficulty === difficulty) &&
    (!terms.length || matchesSearch([title, prompt, detail, difficulty, writtenDifficultyRating(id)?.score, ...skillIds.map((id) => skillNames.get(id))].join(' '), terms))
  ));
  const count = $derived(activeKind === 'written' ? written.length : codings.length);
  const loadingText = $derived(activeKind === 'written' && !textRows);
  const loadingStatus = $derived(!practice.progressReady && practice.activityStatus === 'loading');
  const statusUnavailable = $derived(Boolean(activeStatus) && practice.activityStatus === 'unavailable');
  const allSolved = $derived(!count && activeStatus === 'unsolved' && baseCoding.length > 0);
  const topicChoices = $derived(activeTrack
    ? skills.filter(({ track }) => track === activeTrack)
    : skills);

  function resetTransient() {
    clearTimeout(queryTimer);
    searchDraft = null;
  }

  onMount(() => {
    ready = true;
    window.addEventListener('popstate', resetTransient);
    return () => {
      clearTimeout(queryTimer);
      window.removeEventListener('popstate', resetTransient);
    };
  });

  afterNavigate(({ shallow }) => {
    if (!shallow) resetTransient();
  });

  beforeNavigate(({ shallow }) => {
    if (!shallow) clearTimeout(queryTimer);
  });

  async function applyFilters(overrides: Partial<typeof filters>, replace = false) {
    clearTimeout(queryTimer);
    const previousSearch = searchDraft;
    const next = { ...filters, pages: '', ...overrides };
    if (next.kind === 'written') next.status = '';
    if (overrides.track && next.skill && tracks.get(next.skill) !== overrides.track) next.skill = '';
    const href = curriculumBankHref(next);
    if (href !== currentUrl.pathname + currentUrl.search) await goto(href, { shallow: true, replace, reset: false });
    if (previousSearch === searchDraft) searchDraft = null;
  }

  function search(value: string) {
    clearTimeout(queryTimer);
    searchDraft = value;
    queryTimer = setTimeout(() => {
      if (!navigating.to || navigating.shallow) void applyFilters({ q: value }, true);
    }, 150);
  }

  function codingHref(id: string) {
    return '/practice/' + id + (bankReturn ? '?' + new URLSearchParams({ fromBank: bankReturn }) : '');
  }
</script>

<section class="library" aria-label="Problem bank">
  <div class="bank-controls">
    <div class="bank-tools">
      <div class="library-types" aria-label="Problem type" role="group">
        {#each kinds as [value, label] (value)}
          <button type="button" disabled={!ready} aria-pressed={activeKind === value}
            onclick={() => activeKind !== value && applyFilters({ kind: value })}>{label}</button>
        {/each}
      </div>
      <label class="search">
        <Search size={16} aria-hidden="true" />
        <input type="search" disabled={!ready} aria-label="Search problems" placeholder="Search problems"
          maxlength="120" value={query} oninput={(event) => search(event.currentTarget.value)} />
      </label>
    </div>
    <div class="filters">
      <select class="question-filter" aria-label="BIO question" disabled={!ready} value={activeTrack}
        onchange={(event) => {
          const track = event.currentTarget.value ? Number(event.currentTarget.value) as Track : '';
          void applyFilters({ track });
        }}>
        <option value="">All questions</option>
        {#each bioTracks as { number, title } (number)}<option value={number}>Q{number} · {title}</option>{/each}
      </select>
      <select class="skill-filter" aria-label="Topic" disabled={!ready} value={activeSkill}
        onchange={(event) => applyFilters({ skill: event.currentTarget.value })}>
        <option value="">All topics</option>
        {#if activeTrack}
          {#each topicChoices as { id, title } (id)}<option value={id}>{title}</option>{/each}
        {:else}
          {#each bioTracks as { number } (number)}
            <optgroup label={'Q' + number + ' topics'}>
              {#each topicChoices.filter(({ track }) => track === number) as { id, title } (id)}<option value={id}>{title}</option>{/each}
            </optgroup>
          {/each}
        {/if}
      </select>
      <select class="difficulty-filter" aria-label="Difficulty" disabled={!ready} value={activeDifficulty}
        onchange={(event) => applyFilters({ difficulty: event.currentTarget.value as Difficulty | '' })}>
        <option value="">Any difficulty</option>
        {#each difficulties as difficulty (difficulty)}<option value={difficulty}>{difficulty}</option>{/each}
      </select>
      {#if activeKind !== 'written'}
        <select class="status-filter" aria-label="Status" disabled={!ready} value={activeStatus}
          onchange={(event) => applyFilters({ status: event.currentTarget.value })}>
          <option value="">Any status</option>
          <option value="unsolved">Unsolved</option>
          <option value="solved">Solved</option>
        </select>
      {/if}
    </div>
  </div>

  <div class="results-summary">
    {#if loadingText || loadingStatus}
      <LoadingStatus label={loadingText ? 'Loading text problems…' : 'Loading progress…'} compact />
    {:else if statusUnavailable}
      <span role="status">Couldn’t check which problems you’ve solved.</span>
    {:else}
      <span aria-live="polite">{count} {count === 1 ? 'problem' : 'problems'}</span>
    {/if}
    {#if filtered}
      <button class="quiet" type="button" disabled={!ready}
        onclick={() => applyFilters({ q: '', track: '', skill: '', difficulty: '', status: '' })}>Clear filters</button>
    {/if}
  </div>
  {#if activeKind === 'written' && textUnavailable}
    <div class="notice" role="status">
      <span>Some text problems are temporarily unavailable.</span>
      <button class="quiet" type="button" onclick={() => invalidate('bio:paper-status')}>Retry</button>
    </div>
  {/if}
  <div class="results-body" aria-busy={loadingText || loadingStatus}>
    {#if loadingText || loadingStatus}
      <div class="problem-list" aria-hidden="true">
        {#each [1, 2, 3, 4] as row (row)}
          <div class="placeholder-row"><span></span></div>
        {/each}
      </div>
    {:else if statusUnavailable}
      <button class="button" type="button" onclick={() => applyFilters({ status: '' })}>Show all statuses</button>
    {:else if !count}
      <div class="empty">
        <p>{allSolved ? 'You’ve solved the matching problems.' : 'No problems match your filters.'}</p>
        {#if allSolved}
          <button class="button" type="button" onclick={() => applyFilters({ status: 'solved' })}>Show solved problems</button>
        {/if}
      </div>
    {:else if activeKind === 'written'}
      <CourseWrittenExercises exercises={written.slice(0, pageLimit)} location={bankLocation} showTrack />
    {:else}
      <div class="problem-list">
        {#each codings.slice(0, pageLimit) as { question, source, skillId, skillIds, difficulty, rating, track } (question.id)}
          {@const selected = activeSkill || skillIds.find(id => tracks.get(id) === activeTrack) || skillId}
          {@const references = question.sourceRefs.filter(ref => !ref.year || !reserved.has(ref.year)).flatMap(paperSourceLabels)}
          <div class="library-result">
            <ProblemRow title={question.title} description={skillNames.get(selected) ?? question.skill}
              {difficulty} {rating} track={tracks.get(selected) ?? track} href={codingHref(question.id)} solved={practice.progress[question.id]?.solved} />
            {#if source || references.length}
              <div class="sources">
                {#if source}
                  <a class="original" href={source.url} target="_blank" rel="noreferrer" title={source.description}
                    aria-label={'Source for ' + question.title + ' · ' + source.label + ' (opens in a new tab)'}>
                    {source.label}<ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                {/if}
                {#each references as label}
                  <span class="reference">BIO {label}</span>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
    {#if !loadingText && !loadingStatus && !statusUnavailable && count > pageLimit}
      <button class="button more" type="button" onclick={() => applyFilters({ pages: pageLimit / pageSize + 1 }, true)}>Show more</button>
    {/if}
  </div>
</section>

<style>
  .bank-tools { display: flex; justify-content: space-between; align-items: center; gap: .65rem 1rem; }
  .search { position: relative; width: min(100%, 20rem); display: block; }
  .search :global(svg) { position: absolute; top: 50%; left: .7rem; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
  input, select, .library-types button { min-height: 44px; border: 1px solid var(--line); border-radius: .4rem; background: var(--panel); color: var(--ink); }
  input::placeholder { color:var(--muted); opacity:1; }
  input { width: 100%; padding: .45rem .65rem .45rem 2.1rem; }
  select { min-width: 0; width: 100%; padding: .4rem .6rem; font-size: .9rem; text-overflow: ellipsis; }
  .bank-controls { display: grid; gap: .7rem; margin-bottom: .35rem; }
  .library-types { display: flex; gap: .35rem; }
  .library-types button { color: var(--muted); font-size: .88rem; font-weight: 630; padding: .45rem .65rem; white-space: nowrap; }
  .library-types button[aria-pressed='true'] { color: var(--ink); border-color: var(--link); background: var(--hover); }
  .library-types button:hover { border-color: var(--link); }
  .filters { display: flex; flex-wrap: wrap; gap: .45rem; min-width: 0; }
  .question-filter { flex: 1.1 1 11rem; max-width: 16rem; }
  .skill-filter { flex: 1.2 1 12.5rem; max-width: 19.5rem; }
  .difficulty-filter, .status-filter { flex: 1 1 8.5rem; max-width: 11rem; }
  .results-summary { display: flex; align-items: center; justify-content: space-between; min-height: 44px; gap: .5rem 1rem; color: var(--muted); font-size: .86rem; font-variant-numeric: tabular-nums; }
  .quiet { min-height: 44px; border: 0; padding-inline: .2rem; background: transparent; color: var(--link); font-weight: 630; }
  .quiet:hover { text-decoration: underline; text-underline-offset: .2em; }
  .notice { display: flex; gap: .8rem; align-items: center; justify-content: space-between; padding: 0 .2rem; color: var(--muted); font-size: .88rem; }
  .results-body { min-height: 14rem; }
  .problem-list { border-top: 1px solid var(--line); }
  .placeholder-row { display: grid; align-items: center; min-height: 3.5rem; padding: 0 .45rem; border-bottom: 1px solid var(--line); }
  .placeholder-row span { width: min(44%, 20rem); height: .65rem; border-radius: 4px; background: var(--hover); }
  .library-result { display: grid; grid-template-columns: minmax(0, 1fr) auto; border-bottom: 1px solid var(--line); align-items: center; }
  .library-result :global(.problem) { border: 0; }
  .sources { display: flex; flex-wrap: wrap; align-items:center; max-inline-size: 18rem; justify-content: end; }
  .original { display: inline-flex; align-items: center; gap: .2rem; min-height: 44px; padding-inline: .65rem; color: var(--muted); font-size: .79rem; white-space: nowrap; text-decoration: none; }
  .reference { padding:.2rem .65rem; color:var(--muted); font-size:.8rem; white-space:nowrap; }
  .original:hover { color: var(--link); text-decoration: underline; }
  .more { margin-top: .8rem; min-height: 44px; }
  .empty { display: grid; gap: .7rem; justify-items: start; color: var(--muted); border-top: 1px solid var(--line); padding: 1.25rem 0; font-size: .92rem; line-height: 1.5; }
  @media (max-width: 36rem) {
    .bank-tools { align-items: stretch; flex-direction: column; }
    .search { width: 100%; }
    .library-result { grid-template-columns: minmax(0, 1fr); }
    .sources { justify-content:start; max-inline-size:none; gap:.25rem .75rem; margin-bottom:.7rem; padding-inline-start:calc(40px + 1.8rem); }
    .reference { padding:0; }
    .original { padding-inline:0; white-space:normal; }
    .filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .filters .question-filter, .filters .skill-filter { grid-column: 1 / -1; }
    .filters select { max-width: none; }
    .library-types button { flex: 1; }
  }
  @media (max-width:470px) { .sources { padding-inline-start:calc(40px + .95rem); } }
  @media (any-pointer: coarse) { input, select { font-size: 1rem; } }
</style>
