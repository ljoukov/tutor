<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { SvelteMap } from 'svelte/reactivity';
  import PaperReader from '#lib/components/sections/PaperReader.svelte';
  import { paperOwner, type PaperQuestion } from '#lib/papers/sitting.js';
  import PaperCode from './PaperCode.svelte';
  import PaperWritten from './PaperWritten.svelte';

  let { year, sittingId, questions, answers, onchange, readonly }: {
    year: number; sittingId: string; questions: PaperQuestion[]; answers: Record<string, string>;
    onchange: (key: string, value: string) => void; readonly: boolean;
  } = $props();
  const uid = $props.id();
  const address = $derived(page.shallow?.url ?? page.url);
  const selected = $derived(questions.find((q) => String(q.number) === address.searchParams.get('question')) ?? questions[0]);
  const written = $derived(selected?.parts.find((p) => p.part === address.searchParams.get('part')));
  const owner = $derived(paperOwner(page.data.user?.id ?? null));
  const samples = new SvelteMap<string,string>();
  const sampleKey = $derived('bio:paper:stdin:' + owner + ':' + sittingId + ':' + selected?.number);

  $effect(() => {
    const key = sampleKey;
    if (samples.has(key)) return;
    try { samples.set(key, sessionStorage.getItem(key) ?? ''); } catch { samples.set(key, ''); }
  });

  function setInput(value: string) {
    samples.set(sampleKey, value);
    try {
      if (value) sessionStorage.setItem(sampleKey, value);
      else sessionStorage.removeItem(sampleKey);
    } catch { /* Keep the open sitting usable when storage is unavailable. */ }
  }

  function select(number: number, part = 'a') {
    const url = new URL(address.href);
    url.searchParams.set('question', String(number));
    if (part === 'a') url.searchParams.delete('part'); else url.searchParams.set('part',part);
    void goto(url, { shallow:true, replace:true, state:page.state });
  }
</script>

{#if selected}
  <section class="paper-answers" aria-label="Paper answers">
    <nav aria-label={year + ' paper questions'}>
      {#each questions as q (q.number)}
        <div class="parts" role="group" aria-label={'Question ' + q.number}>
          <strong>Q{q.number}</strong>
          {#each [{ part: 'a', marks: q.codeMarks }, ...q.parts] as p (p.part)}
            {@const label = 'Q' + q.number + '(' + p.part + ')'}
            <button type="button" aria-label={label}
              title={label + ' · ' + q.title + ' · ' + (p.part === 'a' ? 'Code' : 'Written') + ' · ' + p.marks + (p.marks === 1 ? ' mark' : ' marks')}
              aria-current={selected.number === q.number && (written?.part ?? 'a') === p.part ? 'step' : undefined}
              onclick={() => select(q.number, p.part)}>({p.part})</button>
          {/each}
        </div>
      {/each}
    </nav>
    <article aria-labelledby={uid + '-question'}>
      <h2 id={uid + '-question'}>{selected.title}</h2>
      {#if written}
        {#key owner + '/' + sittingId + '/' + written.id}
          <PaperWritten part={written} questionNumber={selected.number} rules={selected.rules} diagram={selected.diagram}
            answer={answers[written.id] ?? ''} {readonly} {sittingId} account={page.data.user?.id ?? null}
            storageKey={`bio:paper:scratch:${owner}:${sittingId}:${written.id}`}
            onchange={(value) => { if (written) onchange(written.id,value); }} />
        {/key}
      {:else}
        {#key sampleKey}
          <div class="program">
            <PaperReader {year} question={selected.number} />
            <section aria-labelledby={uid + '-program'}>
              <div class="part-heading"><h3 id={uid + '-program'}>Q{selected.number}(a) · Program</h3><span>{selected.codeMarks} marks</span></div>
              <PaperCode input={samples.get(sampleKey) ?? ''} oninput={setInput} code={answers['q' + selected.number] ?? ''} onchange={(code) => onchange('q' + selected.number, code)} {readonly} questionNumber={selected.number} />
            </section>
          </div>
        {/key}
      {/if}
    </article>
  </section>
{/if}

<style>
  .paper-answers { min-width: 0; }
  nav, .parts { display: flex; align-items: center; font-size: .9rem; }
  nav { gap: .2rem 1.3rem; flex-wrap: wrap; border-bottom: 1px solid var(--line); padding-block: .45rem; }
  strong { margin-inline-end: .32rem; }
  nav button { min-height: 34px; min-width: 34px; padding: .25rem; background: transparent; border: 0; border-radius: .32rem; color: var(--link); font-weight: 620; text-underline-offset: .2em; }
  nav button:hover { background: var(--hover); text-decoration: underline; }
  nav button[aria-current] { color: var(--on-accent); background: var(--accent); font-weight: 750; text-decoration: underline 2px; }
  h2 { font: 530 var(--section-title)/1.12 var(--display); margin: .85rem 0 .65rem; overflow-wrap: anywhere; }
  .program { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: .75rem; align-items: start; }
  .program section { min-width: 0; }
  .part-heading { display: flex; align-items: baseline; gap: .5rem; margin-bottom: .4rem; }
  h3 { font-size: .95rem; margin: 0; }
  .part-heading span { color: var(--muted); font-size: .85rem; }
  @media (max-width: 840px) { .program { grid-template-columns: minmax(0,1fr); } }
  @media (any-pointer: coarse) { nav button { min-width: 44px; min-height: 44px; } }
</style>
