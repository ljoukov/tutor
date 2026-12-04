<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import UsersRound from '@lucide/svelte/icons/users-round';
  import LoadingStatus from '#lib/components/LoadingStatus.svelte';
  import { duration, type RosterStudent } from '#lib/supervisor/report.js';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
  const label = $derived(data.date ? new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(data.date+'T12:00:00Z')) : 'Today');
  function detail(uid: string) { return '/supervisor/'+encodeURIComponent(uid)+(data.date ? '?date='+data.date : ''); }
  function summarize(students: RosterStudent[]) {
    let active = 0, submissions = 0, solves = 0, tracked = false;
    for (const student of students) {
      active += student.activeSeconds;
      submissions += student.submissions;
      solves += student.solved;
      tracked ||= student.tracked;
    }
    return [tracked ? duration(active) : '—', submissions, solves];
  }
</script>

{#snippet figures(values: (number | string)[] | undefined)}
  {#each ['Active time', 'Submissions', 'First solves'] as label, i (label)}
    <div><dt>{label}</dt><dd>
      {#if values}{values[i]}{:else}<span class="placeholder summary-value" aria-hidden="true"></span>{/if}
    </dd></div>
  {/each}
{/snippet}

<svelte:head><title>Students · BIO Supervisor</title></svelte:head>
<section class="page overview">
  <div class="title"><h1>Students</h1><form method="GET" action="/supervisor"><label for="day">Report date</label><div><input id="day" name="date" type="date" value={data.date ?? ''} required /><button type="submit" aria-label="Show date" title="Show date"><ArrowRight size={17} /></button></div>{#if data.date}<a href="/supervisor">Today</a>{/if}</form></div>
  <section aria-label="Activity across all students" class="summary"><h2>{label}</h2><dl>
    {#await data.students}
      {@render figures(undefined)}
    {:then students}
      {@render figures(students ? summarize(students) : ['—', '—', '—'])}
    {/await}
  </dl></section>
  <div class="columns" aria-hidden="true"><span>Student</span><span>Active time</span><span>Submissions</span><span></span></div>
  {#await data.students}
    <div class="roster-pending">
      <div class="loading-rows" aria-hidden="true">
        {#each [0, 1, 2] as row (row)}
          <div class="loading-row">
            <span class="identity"><span class="avatar placeholder"></span><span class="placeholder loading-name"></span></span>
            <span class="measure placeholder loading-number"></span>
            <span class="measure placeholder loading-number"></span>
          </div>
        {/each}
      </div>
      <div class="loading-message"><LoadingStatus label="Loading students" compact /></div>
    </div>
  {:then students}
    {#if !students}
      <div class="empty"><p role="alert">Could not load students.</p><button class="button" type="button" onclick={() => invalidate('bio:supervisor-roster')}>Try again</button></div>
    {:else if students.length}
      <ul class="roster" aria-label="Students">
        {#each students as student (student.uid)}
          <li><a href={detail(student.uid)}>
            <span class="identity"><span class="avatar" aria-hidden="true">{student.name.slice(0,1).toUpperCase()}</span><span class="who"><strong>{student.name}</strong>{#if student.email}<small>{student.email}</small>{/if}</span></span>
            <span class="measure"><strong>{student.tracked ? duration(student.activeSeconds) : '—'}</strong><small>Active time</small></span>
            <span class="measure"><strong>{student.submissions}</strong><small>Submissions</small></span>
            <span class="go"><ChevronRight size={19}/></span>
          </a></li>
        {/each}
      </ul>
    {:else}<div class="empty"><UsersRound size={22} aria-hidden="true"/><p>No student accounts recorded yet.</p></div>{/if}
  {/await}
</section>
<style>
  .overview{max-width:1100px}.title,.summary,.summary dl,.title form,.title form>div,.identity{display:flex;align-items:center}.title{justify-content:space-between;gap:1rem;flex-wrap:wrap}.title h1{max-width:100%;overflow-wrap:anywhere;font-size:clamp(2.2rem,1.78rem + 1.9vw,3.25rem)}
  .title form{gap:.5rem;flex-wrap:wrap;min-width:0}.title form>div{min-width:0;max-width:100%}.title label,.title form>a{color:var(--muted);font-size:.85rem}.title input,.title button{border:1px solid var(--line);color:var(--ink);background:var(--panel);min-height:42px}.title input{min-width:0;width:10.4rem;border-radius:.35rem 0 0 .35rem;padding-inline:.55rem;max-width:10.4rem}.title button{flex:none;display:grid;place-items:center;min-width:42px;border-left:0;border-radius:0 .35rem .35rem 0}
  .summary{margin:1.65rem 0 1.2rem;background:var(--hero);border:1px solid var(--line);border-radius:.62rem;padding:clamp(1rem,2.5vw,2rem);gap:1.2rem;justify-content:space-between}.summary h2{font-size:clamp(1.65rem,1.4rem + 1.4vw,2.25rem)}.summary dl{min-width:0;flex-wrap:wrap;margin:0;gap:clamp(1.15rem,5vw,4rem)}.summary dl>div{max-width:100%;overflow-wrap:anywhere;display:flex;flex-direction:column-reverse;gap:.3rem}.summary dt,.measure small,.who small{font-size:.85rem;color:var(--muted)}.summary dd{margin:0;font:520 clamp(1.65rem,3vw,2.5rem)/1 var(--display)}
  .roster{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}.roster li{border-bottom:1px solid var(--line)}.roster a{display:grid;grid-template-columns:minmax(0,1fr) minmax(6rem,.23fr) minmax(6rem,.23fr) 1.2rem;align-items:center;gap:.8rem;padding:1rem .45rem;text-decoration:none}.roster a:hover{background:var(--hover)}.identity{min-width:0;gap:.8rem}.avatar{flex-shrink:0;border-radius:50%;width:2.35rem;height:2.35rem;display:grid;place-content:center;background:var(--sage-soft);color:var(--sage);font:550 1.35rem var(--display)}.who,.measure{display:grid;gap:.2rem}.who{overflow-wrap:anywhere}.measure strong{font-weight:560}.go{color:var(--link)}
  .columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(6rem,.23fr) minmax(6rem,.23fr) 1.2rem;gap:.8rem;padding:.75rem .45rem .5rem;color:var(--muted);font-size:.81rem}.measure small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .placeholder{display:block;max-width:100%;background:var(--progress-track);border-radius:.3rem}
  .summary-value{width:2.55rem;height:.78em;margin-block:.11em}
  .roster-pending{position:relative}
  .loading-message{position:absolute;inset:0;display:grid;place-items:center;background:color-mix(in srgb,var(--paper) 65%,transparent)}
  .loading-rows{border-top:1px solid var(--line)}
  .loading-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(6rem,.23fr) minmax(6rem,.23fr) 1.2rem;align-items:center;gap:.8rem;padding:1rem .45rem;border-bottom:1px solid var(--line)}
  .loading-row .avatar{border-radius:50%;background:var(--progress-track)}
  .loading-name{width:8rem;height:.75rem}
  .loading-number{width:3rem;height:.75rem}
  .empty{display:flex;align-items:center;gap:.7rem;color:var(--muted);padding:1rem 0}.empty p{margin:0}
  @media(max-width:650px){.columns{grid-template-columns:minmax(0,1fr) auto 1rem;gap:.4rem}.columns span:nth-child(3){display:none}.summary{align-items:flex-start;flex-direction:column}.summary dl{width:100%;justify-content:space-between;gap:.5rem}.roster a,.loading-row{grid-template-columns:minmax(0,1fr) auto 1rem;gap:.4rem}.roster .measure:nth-child(3),.loading-row .measure:nth-child(3){display:none}.avatar{width:1.8rem;height:1.8rem}.identity{gap:.45rem}.title form{width:100%}}
  @media(any-pointer:coarse){.title input,.title button{min-height:44px}}
</style>
