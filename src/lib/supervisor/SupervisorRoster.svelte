<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Flame from '@lucide/svelte/icons/flame';
  import UsersRound from '@lucide/svelte/icons/users-round';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import { duration, type RosterStudent } from '#lib/supervisor/report.js';
  import { count, reportUrl } from '#lib/supervisor/report/format.js';
  let { students }: { students: Promise<RosterStudent[] | null> } = $props();
</script>

{#snippet overviewRow(student?: RosterStudent)}
  <span class="identity">
    {#if student}
      <span class="avatar" aria-hidden="true">{student.name.slice(0,1).toUpperCase()}</span>
      <span class="who"><strong>{student.name}</strong>{#if student.email}<small>{student.email}</small>{/if}</span>
    {:else}
      <span class="avatar placeholder"></span><span class="who"><span class="placeholder name"></span></span>
    {/if}
  </span>
  <span class="measure">
    <small>Streak</small>
    {#if student}
      <strong class="streak" aria-label={student.dailyStreak + ' day streak, ' + student.weeklyStreak + ' week streak'}>
        <Flame size={16} aria-hidden="true" /><span>{count(student.dailyStreak)}d <span class="weekly">· {count(student.weeklyStreak)}w</span></span>
      </strong>
    {:else}<span class="placeholder figure"></span>{/if}
  </span>
  <span class="measure">
    <small>Solved</small>
    {#if student}<strong>{count(student.solved)}</strong>{:else}<span class="placeholder figure"></span>{/if}
  </span>
  <span class="measure">
    <small>XP</small>
    {#if student}<strong>{count(student.points)}</strong>{:else}<span class="placeholder figure"></span>{/if}
  </span>
  <span class="measure">
    <small>Active time</small>
    {#if student}
      <strong>{#if student.activeSeconds === null}<span aria-label="No active time recorded">—</span>{:else}{duration(student.activeSeconds)}{/if}</strong>
    {:else}<span class="placeholder figure"></span>{/if}
  </span>
  <span class="tracks" role="group" aria-label="Topics practised">
    <small class="track-heading" aria-hidden="true">Topics practised</small>
    {#each [1, 2, 3] as number, index (number)}
      {@const track = student?.tracks[index]}
      <span class="track" data-track={number} style:--coverage={track && track.total ? (100 * track.covered / track.total) + '%' : '0%'}>
        <span class="track-label">Q{number}{#if track}<strong title={track.covered + ' of ' + track.total + ' topics practised'}>{track.covered}/{track.total}</strong>{/if}</span>
        <span class="bar" aria-hidden="true"></span>
      </span>
    {/each}
  </span>
  <span class="go"><ChevronRight size={19} aria-hidden="true"/></span>
{/snippet}

<svelte:head><title>Students · BIO Supervisor</title></svelte:head>
<section class="page overview">
  <h1>Students</h1>
  <div class="columns" aria-hidden="true"><span>Student</span><span>Streak</span><span>Solved</span><span>XP</span><span>Active time</span><span>Topics practised</span><span></span></div>
  {#await students}
    <div class="roster-pending">
      <div class="roster" aria-hidden="true">
        {#each [0, 1, 2] as row (row)}<div class="row">{@render overviewRow()}</div>{/each}
      </div>
      <div class="loading-message"><LoadingStatus label="Loading students" compact /></div>
    </div>
  {:then students}
    {#if !students}
      <div class="empty"><p role="alert">Could not load students.</p><button class="button" type="button" onclick={() => invalidate('bio:supervisor-roster')}>Try again</button></div>
    {:else if students.length}
      <ul class="roster" aria-label="Students">
        {#each students as student (student.uid)}
          <li><a class="row" href={reportUrl(student.uid, null, 7)}>{@render overviewRow(student)}</a></li>
        {/each}
      </ul>
    {:else}
      <div class="empty"><UsersRound size={22} aria-hidden="true"/><p>No student accounts recorded yet.</p></div>
    {/if}
  {/await}
</section>

<style>
  .overview { max-width: 1100px; }
  h1 { font-size: clamp(2.2rem, 1.78rem + 1.9vw, 3.25rem); margin: 0 0 1.25rem; }
  .row, .columns {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(5.2rem, .32fr) minmax(3rem, .2fr) minmax(3rem, .2fr) minmax(5rem, .32fr) minmax(13.4rem, .85fr) 1.25rem;
    align-items: center; gap: clamp(.45rem, 1.6vw, 1.05rem); padding-inline: .55rem;
  }
  .columns { padding-block: .6rem; color: var(--muted); font-size: .82rem; }
  .roster { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  .row { min-block-size: 4.55rem; padding-block: .8rem; border-bottom: 1px solid var(--line); text-decoration: none; min-width: 0; }
  a.row:hover { background: var(--hover); }
  .identity { display: flex; align-items: center; min-width: 0; gap: .65rem; }
  .avatar { display: grid; place-items: center; flex: none; width: 2.2rem; height: 2.2rem; border-radius: 50%; background: var(--sage-soft); color: var(--sage); font: 550 1.27rem var(--display); }
  .who, .measure { display: grid; gap: .12rem; min-width: 0; }
  .who { overflow-wrap: anywhere; line-height: 1.33; }
  .who small, .measure small { color: var(--muted); font-size: .8rem; }
  .measure strong { font-weight: 620; font-variant-numeric: tabular-nums; }
  .streak { display: inline-flex; gap: .28rem; align-items: center; }
  .streak :global(svg) { color: var(--amber); flex: none; }
  .weekly { color: var(--muted); font-size: .85em; font-weight: 500; white-space: nowrap; }
  .track-heading { display: none; }
  .tracks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
  .track { --tone: var(--blue); display: grid; gap: .32rem; align-content: center; min-width: 0; }
  .track[data-track='2'] { --tone: var(--sage); }
  .track[data-track='3'] { --tone: var(--amber); }
  .track-label { display: flex; justify-content: space-between; align-items: baseline; gap: .15rem; min-width: 0; color: var(--muted); font: 500 .77rem var(--mono); }
  .track-label strong { color: var(--ink); font-weight: 500; }
  .bar { height: .22rem; border-radius: 1rem; background: linear-gradient(to right, var(--tone) var(--coverage), var(--progress-track) 0); }
  .go { display: grid; place-items: center; color: var(--link); }
  .roster-pending { position: relative; }
  .loading-message { position: absolute; inset: 0; display: grid; place-items: center; background: color-mix(in srgb, var(--paper) 68%, transparent); }
  .placeholder { display: block; max-width: 100%; background: var(--progress-track); }
  .name, .figure { width: 3.2rem; height: .75rem; border-radius: .26rem; }
  .name { width: 7.2rem; }
  .empty { display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; color: var(--muted); padding: 1rem 0; }
  .empty p { margin: 0; }
  @media (min-width: 741px) {
    .measure small { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @media (max-width: 740px) {
    .columns { display: none; }
    .row { grid-template-columns: repeat(4, minmax(0, 1fr)) 1.25rem; gap: .68rem .45rem; padding: .85rem .2rem; }
    .identity { grid-area: 1 / 1 / auto / 5; }
    .go { grid-area: 1 / 5; }
    .measure { grid-row: 2; }
    .streak { flex-wrap: wrap; }
    .track-heading { display: block; color: var(--muted); grid-column: 1 / -1; font-size: .8rem; }
    .tracks { grid-row: 3; grid-column: 1 / -1; }
    .avatar { width: 1.9rem; height: 1.9rem; }
  }
</style>
