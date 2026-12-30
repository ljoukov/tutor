<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { skillById } from '#lib/curriculum/skills.js';
  import { syllabusTactics } from '#lib/curriculum/skill-evidence.js';
  import { courseLessons, type Lesson } from '#lib/curriculum/topics.js';
  import { bioTracks } from '#lib/curriculum/units.js';
  import { paperSourceLinks } from '#lib/papers/navigation.js';

  const tracks = bioTracks.map((track) => ({
    ...track, topics: courseLessons.filter(({ id }) => skillById(id)?.track === track.number)
  }));
  const mixed = courseLessons.filter(({ stage }) => stage === 'exam');
</script>

{#snippet topicLinks(topics: Lesson[])}
  <ul>
    {#each topics as topic (topic.id)}
      <li>
        <a href={'/curriculum?topic=' + topic.id}>
          <span>{skillById(topic.id)?.title ?? topic.title.replace(/^Mixed practice · /, '')}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

<nav class="jump" aria-label="Jump to question type">
  {#each tracks as { number } (number)}<a href={'#topics-q' + number}>Q{number}</a>{/each}
</nav>

<div class="tracks">
  {#each tracks as { number, title, topics } (number)}
    <section id={'topics-q' + number} data-track={number} aria-labelledby={'topic-heading-q' + number}>
      <h2 id={'topic-heading-q' + number}><span>Q{number}</span> {title}</h2>
      {@render topicLinks(topics)}
    </section>
  {/each}
</div>

<section class="mixed" aria-labelledby="mixed-topic-heading">
  <h2 id="mixed-topic-heading">Mixed practice</h2>
  {@render topicLinks(mixed)}
</section>

<details class="evidence">
  <summary>Past-paper references</summary>
  <div class="references">
    {#each syllabusTactics as tactic (tactic.id)}
      <div>
        <h3>{tactic.title}</h3>
        <p>{tactic.practiceFocus}</p>
        <ul>
          {#each tactic.sourceRefs.flatMap(paperSourceLinks) as reference (reference.href)}
            <li><a href={reference.href} title={reference.title}>{reference.label}</a></li>
          {/each}
        </ul>
      </div>
    {/each}
  </div>
</details>

<style>
  .tracks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: clamp(.75rem, 2.25vw, 1.7rem); }
  section { min-width: 0; scroll-margin-top: 7rem; }
  section[data-track='1'] { --track-tone: var(--blue); --track-fill: var(--blue-soft); }
  section[data-track='2'] { --track-tone: var(--sage); --track-fill: var(--sage-soft); }
  section[data-track='3'] { --track-tone: var(--amber); --track-fill: var(--amber-soft); }
  .tracks section { border: 1px solid var(--line); border-block-start: 3px solid var(--track-tone); border-radius: .56rem; background: var(--panel); }
  h2 { font-size: clamp(1.3rem, 1.13rem + .67vw, 1.65rem); }
  .tracks h2 { min-height: 3.8rem; display: flex; align-items: center; gap: .65rem; padding: .7rem .85rem; line-height: 1.05; }
  .tracks h2 span { flex: none; border-radius: .28rem; padding: .36rem .42rem; background: var(--track-fill); color: var(--track-tone); font: 550 .81rem/1.4 var(--mono); }
  section ul { list-style: none; padding: 0; margin: 0; border-top: 1px solid var(--line); }
  section li { border-bottom: 1px solid var(--line); }
  .tracks li:last-child { border: 0; }
  .tracks li:last-child a { border-radius: 0 0 .56rem .56rem; }
  section a { display: flex; justify-content: space-between; align-items: center; gap: .65rem; min-height: 48px; padding: .45rem .85rem; text-decoration: none; font-size: .94rem; font-weight: 580; line-height: 1.35; }
  section a:hover { background: var(--hover); }
  section a :global(svg) { color: var(--link); flex: none; }
  .mixed { margin-top: clamp(1.4rem, 3vw, 2.1rem); }
  .mixed h2 { margin-bottom: .55rem; }
  .mixed ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 clamp(1.2rem, 3vw, 2.65rem); }
  .mixed a { padding-inline: .3rem; }
  .jump { display: none; }
  .evidence { margin-top: 1.5rem; color: var(--muted); font-size: .88rem; }
  .evidence summary { display: list-item; min-height: 44px; width: fit-content; padding-block: .7rem; cursor: pointer; }
  .references { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem 1.3rem; padding-top: .4rem; }
  .references h3 { color: var(--ink); font-size: .92rem; }
  .references p { line-height: 1.4; margin-top: .2rem; }
  .references ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 0 .7rem; }
  .references a { display: inline-flex; align-items: center; min-height: 44px; color: var(--link); text-underline-offset: .16em; }
  @media (max-width: 770px) {
    .tracks, .mixed ul { grid-template-columns: minmax(0, 1fr); }
    .jump { display: flex; gap: .4rem; margin: -.5rem 0 .8rem; }
    .jump a { display: inline-grid; place-items: center; min-inline-size: 44px; min-block-size: 44px; border-radius: .34rem; border: 1px solid var(--line); background: var(--panel); font: 550 .83rem var(--mono); text-decoration: none; }
    .jump a:hover { background: var(--hover); }
  }
</style>
