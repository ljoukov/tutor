<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { curriculumTopicHref } from '#lib/curriculum/navigation.js';
  import { roundTopics } from '#lib/curriculum/round-one/index.js';
  import { bioTracks } from '#lib/curriculum/units.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import { roundProgress } from '#lib/progress/round-one.js';

  import type { WrittenResult } from '#lib/progress/text-completion.js';
  let { writing }: { writing: WrittenResult[] } = $props();
  const practice = getProgress();
  const unavailable = $derived(practice.activityStatus === 'unavailable');
  const known = $derived(practice.progressReady && !unavailable);
  const topics = $derived(roundProgress(practice.progress, practice.now, [], writing).topics);
  const tracks = bioTracks.map(track => ({
    ...track, topics: roundTopics.filter(topic => topic.track === track.number)
  }));
</script>

<p class="key" role="status">{known ? 'Techniques practised in each topic' : unavailable ? 'Progress unavailable' : 'Loading progress…'}</p>
<nav class="jump" aria-label="Jump to question type">
  {#each tracks as { number } (number)}<a href={'#topics-q' + number}>Q{number}</a>{/each}
</nav>

<div class="tracks">
  {#each tracks as { number, title, topics: list } (number)}
    <section id={'topics-q' + number} data-track={number} aria-labelledby={'topic-heading-q' + number}>
      <h2 id={'topic-heading-q' + number}><span>Q{number}</span> {title}</h2>
      <ul>
        {#each list as topic (topic.id)}
          {@const practised = topics.find(({ id }) => id === topic.id)?.practised ?? 0}
          <li>
            <a href={curriculumTopicHref(topic.id)}>
              <span>{topic.title}</span>
              <span class="tally" class:started={known && practised > 0}>
                {#if known}
                  <span class="assistive">Techniques practised </span>{practised}/{topic.techniques.length}
                {:else}–{/if}
              </span>
              <ChevronRight size={15} aria-hidden="true" />
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>

<style>
  .key { margin:0 0 .8rem; color:var(--muted); font-size:.9rem; }
  .tracks { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); align-items:start; gap:clamp(.85rem,2.25vw,1.7rem); }
  section { min-width:0; scroll-margin-top:7rem; border-block-start:3px solid var(--tone); }
  section[data-track='1'] { --tone:var(--blue); }
  section[data-track='2'] { --tone:var(--sage); }
  section[data-track='3'] { --tone:var(--amber); }
  h2 { min-height:4.6rem; display:flex; align-items:center; gap:.6rem; padding:.7rem .2rem; font-size:clamp(1.28rem,1.05rem + .6vw,1.6rem); line-height:1.1; text-wrap:balance; }
  h2 span { flex:none; color:var(--tone); font:550 .93rem var(--mono); }
  ul { list-style:none; padding:0; margin:0; border-top:1px solid var(--line); }
  li { border-bottom:1px solid var(--line); }
  section a { display:grid; grid-template-columns:minmax(0,1fr) 2.2rem auto; align-items:center; gap:.4rem; min-height:50px; padding:.62rem .2rem; text-decoration:none; font-size:.95rem; font-weight:560; line-height:1.3; }
  section a:hover { background:var(--hover); }
  section a :global(svg) { color:var(--link); }
  .tally { color:var(--muted); text-align:end; font:450 .79rem var(--mono); }
  .started { color:var(--tone); font-weight:650; }
  .assistive { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  .jump { display:none; }
  @media (max-width:800px) {
    .tracks { grid-template-columns:minmax(0,1fr); gap:2rem; }
    .jump { display:flex; gap:.4rem; margin-bottom:.8rem; }
    .jump a { display:inline-grid; place-items:center; min-inline-size:44px; min-block-size:44px; border-radius:.34rem; border:1px solid var(--line); background:var(--panel); font:550 .83rem var(--mono); text-decoration:none; }
    .jump a:hover { background:var(--hover); }
    h2 { min-height:3.5rem; }
  }
</style>
