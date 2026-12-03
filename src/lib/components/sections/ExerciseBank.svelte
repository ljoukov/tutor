<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Search from '@lucide/svelte/icons/search';
  import ProblemRow from '#lib/components/ProblemRow.svelte';
  import CourseWrittenExercises from './CourseWrittenExercises.svelte';
  import { difficulties, type Difficulty } from '#lib/curriculum/difficulty.js';
  import { questionTrack } from '#lib/curriculum/index.js';
  import { codingLibrary, searchLibrary } from '#lib/curriculum/exercise-library.js';
  import { skills } from '#lib/curriculum/skills.js';
  import { getProgress } from '#lib/progress/context.svelte.js';

  let { textRows }: { textRows: { id: string; title: string; prompt: string; detail?: string; difficulty?: Difficulty }[] } = $props();
  const practice = getProgress();
  const pageSize = 12;
  const kinds = [['coding', 'Coding problems'], ['written', 'Text problems']] as const;
  const skillNames = new Map(skills.map((skill) => [skill.id, skill.title]));
  const activeKind = $derived(page.url.searchParams.get('kind') === 'written' ? 'written' : 'coding');
  const activeSkill = $derived(skills.find(({ id }) => id === page.url.searchParams.get('skill'))?.id ?? '');
  const activeDifficulty = $derived(difficulties.find((value) => value === page.url.searchParams.get('difficulty')) ?? '');
  let ready = $state(false);
  let filter = $state('');
  let pageLimit = $state(pageSize);
  onMount(() => { ready = true; });

  const codings = $derived(searchLibrary(
    codingLibrary.filter(({ skillId, difficulty }) =>
      (!activeSkill || skillId === activeSkill) &&
      (!activeDifficulty || activeDifficulty === difficulty)
    ), filter
  ));
  const query = $derived(filter.trim().toLowerCase());
  const written = $derived(textRows.filter(({ title, prompt, detail, difficulty }) =>
    (!activeDifficulty || activeDifficulty === difficulty) &&
    [title, prompt, detail, difficulty].join(' ').toLowerCase().includes(query)
  ));
  const count = $derived(activeKind === 'written' ? written.length : codings.length);

  async function updateFilter(name: 'kind' | 'skill' | 'difficulty', value: string) {
    const url = new URL(page.url.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    pageLimit = pageSize;
    await goto(url, { replaceState: true, reset: false });
  }
</script>

<section class="library" id="exercises" aria-labelledby="bank-heading">
  <header class="library-head">
    <h2 id="bank-heading">Problem bank</h2>
    <label class="search">
      <Search size={16} aria-hidden="true" />
      <input type="search" disabled={!ready} aria-label="Search problems" placeholder="Search problems"
        bind:value={filter} oninput={() => pageLimit = pageSize} />
    </label>
  </header>

  <div class="bank-controls">
    <div class="library-types" aria-label="Problem type" role="group">
      {#each kinds as [value, label] (value)}
        <button type="button" disabled={!ready} aria-pressed={activeKind === value}
          onclick={() => updateFilter('kind', value === 'coding' ? '' : value)}>{label}</button>
      {/each}
    </div>
    <div class="filters">
      {#if activeKind === 'coding'}
        <select class="skill-filter" aria-label="Skill" disabled={!ready} value={activeSkill}
          onchange={(event) => updateFilter('skill', event.currentTarget.value)}>
          <option value="">All skills</option>
          {#each skills as { id, title } (id)}<option value={id}>{title}</option>{/each}
        </select>
      {/if}
      <select aria-label="Difficulty" disabled={!ready} value={activeDifficulty}
        onchange={(event) => updateFilter('difficulty', event.currentTarget.value)}>
        <option value="">Any difficulty</option>
        {#each difficulties as difficulty (difficulty)}<option value={difficulty}>{difficulty}</option>{/each}
      </select>
    </div>
  </div>

  {#if !count}<p class="empty">No problems match your search.</p>{/if}
  {#if activeKind === 'written'}
    <CourseWrittenExercises exercises={written.slice(0, pageLimit)} />
  {:else}
    <div class="problem-list">
      {#each codings.slice(0, pageLimit) as { question, source, skillId, difficulty } (question.id)}
        <div class="library-result">
          <ProblemRow title={question.title} description={activeSkill ? question.skill : skillNames.get(skillId ?? '') ?? question.skill}
            {difficulty} track={questionTrack(question)} href={'/practice/' + question.id} solved={practice.progress[question.id]?.solved} />
          {#if source}
            <a class="original" href={source.url} target="_blank" rel="noreferrer"
              aria-label={'Source for ' + question.title + ' on ' + source.platform + ' (opens in a new tab)'}>
              {source.platform} {source.id}<ArrowUpRight size={13} aria-hidden="true" />
            </a>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
  {#if count > pageLimit}
    <button class="button more" onclick={() => pageLimit += pageSize}>Show more</button>
  {/if}
</section>

<style>
  .library { border-top: 1px solid var(--line); margin-top: clamp(2.25rem, 5vw, 3.5rem); padding-top: 1.25rem; scroll-margin-top: 4.5rem; }
  .library-head { display: flex; justify-content: space-between; align-items: end; gap: 1rem; }
  .search { position: relative; width: min(100%, 18rem); display: block; }
  .search :global(svg) { position: absolute; top: 50%; left: .65rem; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
  input, select, .library-types button { min-height: 44px; border: 1px solid var(--line); border-radius: .35rem; background: var(--panel); color: var(--ink); }
  input { width: 100%; padding: .45rem .65rem .45rem 2rem; }
  select { min-width: 0; padding: .4rem .6rem; }
  .bank-controls, .library-types, .filters { display: flex; flex-wrap: wrap; gap: .4rem; }
  .bank-controls { justify-content: space-between; gap: .6rem 1rem; margin: .8rem 0 1rem; }
  .library-types button { color: var(--muted); font-size: .88rem; font-weight: 620; padding: .45rem .65rem; }
  .library-types button[aria-pressed='true'] { color: var(--ink); border-color: var(--link); background: var(--hover); }
  .library-types button:hover { border-color: var(--link); }
  .problem-list { border-top: 1px solid var(--line); }
  .library-result { display: grid; grid-template-columns: minmax(0, 1fr) auto; border-bottom: 1px solid var(--line); align-items: center; }
  .library-result :global(.problem) { border: 0; }
  .original { display: inline-flex; align-items: center; gap: .2rem; min-height: 44px; padding-inline: .65rem; color: var(--muted); font-size: .79rem; white-space: nowrap; text-decoration: none; }
  .original:hover { color: var(--link); text-decoration: underline; }
  .more { margin-top: .8rem; }
  .empty { color: var(--muted); margin-block: .7rem; font-size: .88rem; line-height: 1.5; }
  @media (max-width: 1000px) { .library { scroll-margin-top: 6.5rem; } }
  @media (max-width: 520px) {
    .library-head { align-items: start; flex-direction: column; gap: .7rem; }
    .search { width: 100%; }
    .library-result { grid-template-columns: minmax(0, 1fr); }
    .original { justify-self: start; margin-inline-start: .3rem; }
    .filters { flex-wrap: nowrap; width: 100%; }
    .skill-filter { flex: 1; }
  }
  @media (any-pointer: coarse) { input, select { font-size: 1rem; } }
</style>
