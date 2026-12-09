<script lang="ts">
  import { onMount } from 'svelte';
  import { noteAnswerEdit } from '#lib/activity/events.js';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import { protectStatementClipboard } from '#lib/components/protect-statement-clipboard.js';
  import PythonScratchpad from '#lib/components/text/PythonScratchpad.svelte';
  import QuestionRules from '#lib/components/text/QuestionRules.svelte';
  import PartContext from '#lib/components/text/PartContext.svelte';
  import { parseLocal, writeLocal, type PaperQuestion } from '#lib/papers/sitting.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.ts';
  import PaperFeedback from './PaperFeedback.svelte';

  let { part, questionNumber, rules, diagram, answer, readonly, onchange, storageKey, sittingId, account }: {
    part: PaperQuestion['parts'][number]; questionNumber: number; answer: string; readonly: boolean;
    rules?: string; diagram?: string; onchange: (value: string) => void; storageKey: string; sittingId: string; account: string | null;
  } = $props();
  const lock = getPaperLock();
  const id = $props.id();
  let pane = $state<'answer'|'scratch'>('answer');
  let code = $state('');
  let input = $state('');
  onMount(() => {
    const saved = parseLocal<{code?:string;input?:string}>(storageKey);
    if (typeof saved?.code === 'string') code = saved.code;
    if (typeof saved?.input === 'string') input = saved.input;
  });

  function saveScratch(nextCode: string, nextInput: string) {
    code = nextCode;
    input = nextInput;
    writeLocal(storageKey, code || input ? { code, input } : null);
  }

  function editAnswer(value: string) {
    noteAnswerEdit(answer, value);
    onchange(value);
  }
</script>

<div class="mobile-panes" role="group" aria-label="Written workspace">
  <button type="button" aria-pressed={pane === 'answer'} onclick={() => pane = 'answer'}>Answer</button>
  <button type="button" aria-pressed={pane === 'scratch'} onclick={() => pane = 'scratch'}>Python scratchpad</button>
</div>

<div class="work" class:show-scratch={pane === 'scratch'}>
  <section class="writing" aria-labelledby={id + '-prompt-heading'}>
    <div class="problem" data-protected-statement {@attach protectStatementClipboard}>
      <div class="heading">
        <h3 id={id + '-prompt-heading'}>Q{questionNumber}({part.part})</h3>
        <span>{part.marks} {part.marks === 1 ? 'mark' : 'marks'}</span>
      </div>
      {#if part.setup}<PartContext text={part.setup} />{/if}
      <div class="prompt"><ProblemProse text={part.prompt} id={id + '-prompt'} /></div>
      {#if rules}<QuestionRules {rules} {diagram} open={false} />{/if}
    </div>
    <div class="response">
      {#if readonly}
        <h3>Submitted answer</h3>
        <div class="submitted" role="group" aria-label={'Submitted answer for question ' + questionNumber + '(' + part.part + ')'}>
          {answer.trim() || 'No answer submitted.'}
        </div>
        {#if account && answer.trim() && lock.allowsAssistance}
          <PaperFeedback {account} {sittingId} part={part.id} />
        {/if}
      {:else}
        <label for={id + '-answer'}>Your answer</label>
        <textarea id={id + '-answer'} data-answer-editor aria-label={'Q' + questionNumber + '(' + part.part + ')'}
          aria-describedby={id + '-prompt'} maxlength="32000" value={answer}
          oninput={(event) => editAnswer(event.currentTarget.value)}></textarea>
      {/if}
    </div>
  </section>
  <div class="scratch">
    <PythonScratchpad title="Python scratchpad" {code} {input} onchange={(value) => saveScratch(value,input)}
      oninput={(value) => saveScratch(code,value)} />
  </div>
</div>

<style>
  .work { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);gap:.65rem;min-height:clamp(26rem,calc(100dvh - 14rem),65rem);align-items:stretch; }
  .writing {display:flex;flex-direction:column;min-width:0;background:var(--panel);border:1px solid var(--line);border-radius:.5rem;overflow:hidden;}
  .problem {padding:clamp(.85rem,2vw,1.3rem);border-bottom:1px solid var(--line);}
  .heading {display:flex;align-items:baseline;gap:.6rem;}
  h3,label {margin:0;font:650 .95rem/1.4 'Instrument Sans Variable',sans-serif;}
  .heading span {font-size:.83rem;color:var(--muted);}
  .prompt {margin:.55rem 0 0;}
  .response {flex:1;display:flex;flex-direction:column;gap:.45rem;min-height:12rem;padding:clamp(.85rem,2vw,1.3rem);}
  textarea,.submitted {flex:1;min-height:11rem;width:100%;padding:.65rem .75rem;background:var(--paper);border:1px solid var(--line);border-radius:.4rem;color:var(--ink);font:inherit;line-height:1.55;}
  textarea {resize:vertical;}
  .submitted {white-space:pre-wrap;overflow-wrap:anywhere;}
  .scratch {display:flex;flex-direction:column;min-height:0;min-width:0;}
  .scratch > :global(section) {flex:1;display:flex;flex-direction:column;}
  .scratch :global(.editor) {flex:1;height:auto;min-height:13rem;}
  .scratch :global(.output) {max-height:13rem;overflow:auto;}
  .mobile-panes {display:none;}
  @media(max-width:760px) {
    .work {grid-template-columns:minmax(0,1fr);min-height:clamp(22rem,calc(100svh - 16rem),48rem);}
    .scratch,.show-scratch .writing{display:none;} .show-scratch .scratch{display:flex;}
    .mobile-panes {display:flex;gap:.35rem;margin-bottom:.45rem;}
    .mobile-panes button {flex:1;min-height:44px;color:var(--muted);background:transparent;border:1px solid var(--line);border-radius:.35rem;font:600 .9rem/1.2 'Instrument Sans Variable',sans-serif;}
    .mobile-panes [aria-pressed=true] {background:var(--soft);color:var(--ink);}
    textarea {font-size:1rem;}
  }
</style>
