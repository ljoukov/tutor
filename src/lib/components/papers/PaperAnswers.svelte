<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { SvelteMap } from 'svelte/reactivity';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import { paperOwner, type PaperQuestion } from '#lib/papers/sitting.js';
  import PaperCode from './PaperCode.svelte';
  import PaperWritten from './PaperWritten.svelte';

  let { sittingId, questions, answers, onchange, readonly }: {
    sittingId: string; questions: PaperQuestion[]; answers: Record<string, string>;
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
    <div class="navigation">
      <nav aria-label="Paper questions">
        {#each questions as q (q.number)}
          <button type="button" aria-current={selected.number === q.number ? 'true' : undefined}
            onclick={() => select(q.number)}>Q{q.number}</button>
        {/each}
      </nav>
      <nav class="parts" aria-label={'Parts of question ' + selected.number}>
        <button type="button" aria-label={'Q' + selected.number + '(a)'} aria-current={!written ? 'true' : undefined}
          onclick={() => select(selected.number)}>Program (a)</button>
        {#each selected.parts as p (p.id)}
          <button type="button" aria-label={'Q' + selected.number + '(' + p.part + ')'} aria-current={written?.id === p.id ? 'true' : undefined}
            onclick={() => select(selected.number,p.part)}>({p.part})</button>
        {/each}
      </nav>
    </div>
    <article aria-labelledby={uid + '-question'}>
      <header>
        <h2 id={uid + '-question'}>{selected.title}</h2>
        <a href={selected.url} target="_blank" rel="noopener noreferrer" aria-label={'Open question ' + selected.number + ' in the official paper (PDF, opens in a new tab)'}>
          Question paper <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>
      {#if written}
        {#key owner + '/' + sittingId + '/' + written.id}
          <PaperWritten part={written} questionNumber={selected.number} rules={selected.rules} diagram={selected.diagram}
            answer={answers[written.id] ?? ''} {readonly} {sittingId} account={page.data.user?.id ?? null}
            storageKey={`bio:paper:scratch:${owner}:${sittingId}:${written.id}`}
            onchange={(value) => { if (written) onchange(written.id,value); }} />
        {/key}
      {:else}
        {#key sampleKey}
          <section aria-labelledby={uid + '-program'}>
            <div class="part-heading"><h3 id={uid + '-program'}>Program</h3><span>{selected.codeMarks} marks</span></div>
            <PaperCode input={samples.get(sampleKey) ?? ''} oninput={setInput} code={answers['q' + selected.number] ?? ''} onchange={(code) => onchange('q' + selected.number, code)} {readonly} questionNumber={selected.number} />
          </section>
        {/key}
      {/if}
    </article>
  </section>
{/if}

<style>
  .paper-answers{min-width:0;margin-top:.65rem;}
  .navigation,nav{display:flex;align-items:center;gap:.2rem;}
  .navigation{gap:.85rem;flex-wrap:wrap;border-bottom:1px solid var(--line);}
  nav button {min-height:40px;padding:.45rem .8rem;background:transparent;border:0;border-bottom:2px solid transparent;color:var(--muted);font-weight:650;}
  nav button:hover{color:var(--ink);background:var(--hover);}
  nav button[aria-current=true]{color:var(--ink);border-bottom-color:var(--accent);}
  .parts{padding-left:.7rem;border-left:1px solid var(--line);}
  .parts button {font-size:.88rem;min-width:2.2rem;padding-inline:.5rem;}
  article > header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.25rem 1rem;padding:.5rem 0;}
  h2{font:530 var(--section-title)/1.12 var(--display);margin:0;min-width:0;overflow-wrap:break-word;}
  header a {display:inline-flex;align-items:center;gap:.25rem;min-height:40px;color:var(--link);font-weight:600;font-size:.9rem;text-decoration:none;}
  header a:hover{text-decoration:underline;}
  .part-heading {display:flex;align-items:center;gap:.5rem;margin-bottom:.4rem;}
  h3{font-size:.95rem;margin:0;} .part-heading span{color:var(--muted);font-size:.8rem;}
  @media(max-width:660px) {
    .navigation{gap:.15rem .35rem;}
    nav button{min-height:44px;padding-inline:.5rem;}
    .parts{padding-left:.2rem;gap:0;flex-wrap:wrap;}
    .parts button{min-width:2rem;padding-inline:.32rem;}
  }
</style>
