<script lang="ts">
  import { goto, invalidate } from '$app/navigation';
  import { page } from '$app/state';
  import { tick } from 'svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { codingDifficultyRating, writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { findQuestion } from '#lib/curriculum/index.js';
  import { curriculumBankHref, curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import { roundTopics, type RoundTopic } from '#lib/curriculum/round-one/index.js';
  import { exampleTopics } from '#lib/curriculum/round-one/examples.js';
  import { topicProblemHref } from '#lib/curriculum/topic-practice.js';
  import { bioTracks } from '#lib/curriculum/units.js';
  import { walkthroughs } from '#lib/curriculum/walkthroughs.js';
  import type { TextIndexRow } from '#lib/curriculum/text-index.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import { roundProgress } from '#lib/progress/round-one.js';
  import { writtenLocation } from '#lib/tutor/written-location.js';
  import DifficultyLabel from '../DifficultyLabel.svelte';
  import LoadingStatus from '../LoadingStatus.svelte';
  import CourseWrittenExercises from './CourseWrittenExercises.svelte';
  import WorkedExample from './WorkedExample.svelte';
  import { materialFor } from '#lib/curriculum/round-one/material.js';

  import type { WrittenResult } from '#lib/progress/text-completion.js';
  let { writing, topic, ready, reserved, text, textUnavailable = false }: {
    writing: WrittenResult[];
    topic: RoundTopic;
    ready: boolean;
    reserved: Set<number>;
    text?: TextIndexRow[];
    textUnavailable?: boolean;
  } = $props();
  const practice = getProgress();
  const unavailable = $derived(practice.activityStatus === 'unavailable');
  const known = $derived(practice.progressReady && !unavailable);
  const paper = getPaperLock();
  const url = $derived(page.shallow?.url ?? page.url);
  const track = $derived(bioTracks.find(({ number }) => number === topic.track));
  const siblings = $derived(roundTopics.filter(t => t.track === topic.track));
  const previous = $derived(siblings[siblings.indexOf(topic) - 1]);
  const next = $derived(siblings[siblings.indexOf(topic) + 1]);
  const prerequisites = $derived(roundTopics.filter(t => topic.prerequisites.includes(t.id)));
  const exampleId = $derived(Object.keys(exampleTopics).find(key => exampleTopics[key] === topic.id));
  const example = $derived(exampleId ? walkthroughs[exampleId] : undefined);
  const progress = $derived(roundProgress(practice.progress, practice.now, paper.openedYears, writing).topics.find(t => t.id === topic.id));
  const items = $derived(topic.techniques.map(item => ({ item, ...materialFor(item, reserved) })));
  const exercises = $derived([...new Set(items.flatMap(item => item.practice))]);
  const smaller = $derived([...new Set(items.flatMap(item => item.steps))].filter(id => !exercises.includes(id)));
  const choices = $derived([...exercises, ...smaller]);
  const correct = $derived(new Set(writing.filter(row => row.verdict === 'correct').map(row => row.id)));
  const labels = { unstarted: '', practised: 'Practised', solo: 'On my own', transfer: 'Used again' };

  // Keep the active technique in the URL for reload, back navigation and progress links.
  const anchor = $derived(url.hash);
  $effect(() => {
    if (!paper.allowsAssistance || !anchor) return;
    const id = anchor.slice(1);
    let current = true;
    void tick().then(() => {
      if (current) document.getElementById(id)?.scrollIntoView({ block: 'start' });
    });
    return () => { current = false; };
  });

  function toggle(event: MouseEvent, id: string) {
    event.preventDefault();
    const hash = '#' + id;
    void goto(url.pathname + url.search + (anchor === hash ? '' : hash), { shallow: true, replace: true, reset: false });
  }
</script>

{#snippet coding(ids: string[])}
  {#each ids as id (id)}
    {@const exercise = findQuestion(id)}
    {#if exercise}
      <div class="problem">
        <a href={topicProblemHref(id, topic.id)}>{exercise.title}</a>
        <DifficultyLabel rating={codingDifficultyRating(id)} compact />
        {#if known && practice.progress[id]?.solved}<span class="solved">Solved</span>{/if}
      </div>
    {/if}
  {/each}
{/snippet}

<section class="lesson" aria-labelledby="lesson-heading">
  <header>
    <a class="back" href={'/curriculum#topics-q' + topic.track}>
      <ArrowLeft size={15} aria-hidden="true" /> Q{topic.track} · {track?.title}
    </a>
    <h2 id="lesson-heading">{topic.title}</h2>
    <p>{topic.aim}</p>
  </header>

  {#if paper.active}
    <p role="status">Technique guides reopen after your timed paper.</p>
  {:else if paper.status === 'unavailable'}
    <p role="status">Couldn’t check your paper status. <button onclick={() => invalidate('bio:paper-status')}>Retry</button></p>
  {:else if !paper.allowsAssistance}
    <LoadingStatus label="Checking practice availability" compact />
  {:else}
    {#if example}
      <details class="walkthrough" open={anchor === '#worked-example'}>
        <summary inert={!ready}>Worked example · {example.title}</summary>
        <WorkedExample {example} />
      </details>
    {/if}

    <div class="section-title">
      <h3>Techniques</h3>
      <span role="status">{#if known}{progress?.practised ?? 0} of {topic.techniques.length} practised{:else}{unavailable ? 'Progress unavailable' : 'Loading progress…'}{/if}</span>
    </div>

    {#each items as { item, practice: direct, steps, parts, guide, contests } (item.id)}
      {@const evidence = progress?.techniques.find(t => t.id === item.id)}
      {@const tasks = text?.filter(row => row.techniqueIds.includes(item.id))}
      {@const standalone = tasks?.filter(row => !parts.some(part => part.id === row.id))}
      {@const id = 'technique-' + item.id}
      {@const expanded = anchor === '#' + id}
      <details class="technique" {id} open={expanded}>
        <summary inert={!ready} onclick={event => toggle(event, id)}>
          <strong>{item.title}</strong>
          <span class="status">
            {#if known && evidence}
              {labels[evidence.stage] || (evidence.evidence.some(row => row.kind === 'step') ? 'Step solved' : evidence.attempted ? 'In progress' : '')}{#if evidence.reviewDue && evidence.nextCheck} · Review due{/if}
            {/if}
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div class="body">
          <div class="explanation">
            <p class="criterion">{item.criterion}</p>
            {#if guide}
              <p>{guide.recognise}</p>
              <p>{guide.method}</p>
              <div class="example"><h4>Worked example</h4><p>{guide.example}</p></div>
              <h4>Check yourself</h4>
              <p>{guide.check}</p>
              <details class="answer"><summary>See the answer</summary><p>{guide.answer}</p></details>
            {/if}
          </div>
          <div class="links">
            {#if standalone?.length}<h4>Written practice</h4>{/if}
            {#each standalone ?? [] as exercise}
              <div class="problem">
                <a href={writtenLocation(url, exercise.id)}>{exercise.title}</a>
                <DifficultyLabel rating={writtenDifficultyRating(exercise.id)} compact />
                {#if correct.has(exercise.id)}<span class="solved">Correct</span>{/if}
              </div>
            {/each}
            {#if !parts.length && !steps.length && !direct.length && !contests.length && tasks && !tasks.length && !textUnavailable}
              <p class="saved">These questions are reserved for timed practice.</p>
            {/if}
            {#if steps.length}<h4>Stepping stones</h4>{@render coding(steps)}{/if}
            {#if direct.length}<h4>Practise in Python</h4>{@render coding(direct)}{/if}
            {#each contests as contest (contest.id)}
              <div class="problem">
                <a href={contest.url} target="_blank" rel="noreferrer">Codeforces {contest.id} · {contest.title} <ArrowUpRight size={13} /></a>
                <DifficultyLabel rating={contest.rating} compact />
              </div>
            {/each}
            {#if parts.length}
              <h4>Past paper references</h4>
              <ul class="references">
                {#each parts as part (part.id)}
                  <li>
                    <span>{part.label}</span>
                    {#if tasks?.some(row => row.id === part.id)}
                      <a href={writtenLocation(url, part.id)} aria-label={'Written practice for ' + part.label}>
                        <span>Written practice</span> <DifficultyLabel rating={writtenDifficultyRating(part.id)} compact />
                      </a>
                      {#if correct.has(part.id)}<span class="solved">Correct</span>{/if}
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        </div>
      </details>
    {/each}

    <div class="section-title">
      <h3>Practice</h3>
      <a href={curriculumBankHref({ skill: topic.id })}>Problem bank <ArrowRight size={15} aria-hidden="true" /></a>
    </div>
    <div class="practice">
      <section>
        <h4>Coding problems</h4>
        {#if choices.length}
          {@render coding(choices.slice(0, 4))}
          {#if choices.length > 4}<a class="more" href={curriculumBankHref({ skill: topic.id })}>All coding problems <ArrowRight size={15} /></a>{/if}
        {:else}<p>Use the written questions for this topic.</p>{/if}
      </section>
      <section>
        <h4>Text problems</h4>
        {#if !text}<LoadingStatus label="Loading text problems" compact />
        {:else}
          {#if textUnavailable}
            <p role="status">Some text problems are unavailable. <button onclick={() => invalidate('bio:paper-status')}>Retry</button></p>
          {:else if !text.length}<p>No separate text problems for this topic.</p>{/if}
          <CourseWrittenExercises exercises={text.slice(0, 3)} />
          {#if text.length > 3}<a class="more" href={curriculumBankHref({ skill: topic.id, kind: 'written' })}>All text problems <ArrowRight size={15} /></a>{/if}
        {/if}
      </section>
    </div>
    {#if prerequisites.length}
      <p class="related">Earlier topics
        {#each prerequisites as related (related.id)}
          <a href={curriculumTopicHref(related.id)}>{related.title}</a>
        {/each}
      </p>
    {/if}
  {/if}
  <nav aria-label="Adjacent topics">
    {#if previous}<a href={curriculumTopicHref(previous.id)}><ArrowLeft size={15} /> {previous.title}</a>{/if}
    {#if next}<a class="next" href={curriculumTopicHref(next.id)}>{next.title} <ArrowRight size={15} /></a>{/if}
  </nav>
</section>

<style>
  .lesson { line-height:1.5; }
  header { margin-bottom:1rem; }
  h2 { text-wrap:balance; }
  header p { margin-top:.5rem; max-width:70ch; color:var(--muted); }
  a, button, summary { color:var(--link); text-underline-offset:.18em; cursor:pointer; }
  button { background:none; border:0; text-decoration:underline; }
  .back, .more, nav a, .section-title a { display:inline-flex; gap:.42rem; min-height:44px; align-items:center; font-size:.9rem; font-weight:600; text-decoration:none; }
  a:hover { text-decoration:underline; }
  .back { margin-top:-.7rem; }
  h3 { font:530 var(--section-title)/1.15 var(--display); }
  h4 { margin:0; font-size:1rem; }
  .section-title { display:flex; align-items:baseline; flex-wrap:wrap; gap:.25rem 1rem; margin:1.6rem 0 .65rem; }
  .section-title span, .related { font-size:.9rem; color:var(--muted); }
  .section-title a { margin-left:auto; }
  .walkthrough > summary, .answer summary { padding-block:.6rem; font-weight:570; font-size:.93rem; }
  .technique { border-top:1px solid var(--line); scroll-margin-top:7rem; }
  .technique:has(+ .section-title) { border-bottom:1px solid var(--line); }
  .technique > summary { display:grid; grid-template-columns:minmax(0,1fr) 10.5rem auto; align-items:center; padding:.85rem .5rem; gap:.7rem; color:var(--ink); }
  .technique > summary::-webkit-details-marker { display:none; }
  .technique > summary:hover { background:var(--hover); }
  summary strong { font-weight:600; line-height:1.35; }
  summary :global(svg) { color:var(--link); }
  /* The server cannot see URL fragments. Paint the deep-linked body from the first frame. */
  .technique:target::details-content { content-visibility:visible; }
  .technique[open], .technique:target { background:var(--panel); }
  .technique[open] > summary :global(svg) { transform:rotate(180deg); }
  .status, .solved { color:var(--sage); text-align:end; font-weight:600; font-size:.86rem; }
  .body { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr); gap:clamp(1rem,4vw,3rem); padding:.25rem 1.2rem 1.4rem; overflow-wrap:anywhere; }
  .explanation p { max-width:68ch; margin:.2rem 0 .9rem; }
  .criterion { font-weight:570; }
  .example { background:var(--hero); padding:.95rem 1.1rem; margin-block:1rem; border-radius:.36rem; }
  .example p, .answer p { margin-bottom:0; }
  .saved { margin:0; color:var(--muted); font-size:.94rem; }
  .links h4:not(:first-child) { margin-top:1.1rem; }
  .problem { display:flex; align-items:center; flex-wrap:wrap; gap:.3rem .5rem; min-height:44px; padding-block:.4rem; border-bottom:1px solid var(--line); font-size:.94rem; }
  .references { list-style:none; padding:0; margin:.4rem 0 0; color:var(--muted); font-size:.9rem; }
  .references li { display:flex; align-items:center; flex-wrap:wrap; gap:0 .75rem; min-height:1.8rem; }
  .references li > span:first-child { min-width:5.5rem; }
  .references .solved { margin-inline-start:auto; }
  .references a { display:inline-flex; align-items:center; gap:.5rem; min-height:44px; text-decoration:none; }
  .references a > span { text-decoration:underline; text-underline-offset:.18em; }
  .practice { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.5rem 3rem; }
  .practice section { min-height:12rem; }
  .practice h4 { margin-bottom:.6rem; }
  .related, nav { display:flex; flex-wrap:wrap; align-items:center; gap:.15rem 1rem; margin-top:1.4rem; }
  nav { padding-top:.35rem; border-top:1px solid var(--line); }
  nav a :global(svg) { flex:none; }
  .next { margin-left:auto; }
  @media(max-width:760px) {
    .technique > summary { grid-template-columns:minmax(0,1fr) auto; gap:.12rem .6rem; padding:.7rem .3rem; }
    .status { grid-column:1; text-align:start; min-height:1.28rem; font-size:.8rem; }
    summary :global(svg) { grid-column:2; grid-row:1/3; }
    .body, .practice { grid-template-columns:minmax(0,1fr); }
    .body { padding:.25rem .7rem 1rem; }
  }
</style>
