<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import PaperNavigation from '#lib/components/sections/PaperNavigation.svelte';
  import DifficultyLabel from '#lib/components/DifficultyLabel.svelte';
  import DifficultyNote from '#lib/components/DifficultyNote.svelte';
  import ProblemProse from '#lib/components/ProblemProse.svelte';
  import { protectStatementClipboard } from '#lib/components/protect-statement-clipboard.js';
  import { writtenDifficultyRating } from '#lib/curriculum/difficulty.js';
  import { getPaperLock } from '#lib/papers/lock.svelte.js';
  import { reservedExercise, reservedYears } from '#lib/papers/reserve.js';
  import { getProgress } from '#lib/progress/context.svelte.js';
  import type { PageData } from '../../../routes/text/[id]/$types';
  import PartContext from './PartContext.svelte';
  import QuestionRules from './QuestionRules.svelte';
  let { data, onAnswer }: { data: PageData; onAnswer: () => void } = $props();
  const question = $derived(data.writtenSubject);
  const rating = $derived(writtenDifficultyRating(question.id));
  const context = $derived(data.textContext);
  const official = $derived(question.kind === 'paper');
  const coding = $derived(context?.coding);
  const practice = getProgress();
  const lock = getPaperLock();
  const reserved = $derived(reservedYears(practice.progressReady ? practice.progress : undefined, lock.openedYears));
  const codingId = $derived(coding?.id ?? (question.source?.startsWith('/practice/') ? question.source.slice('/practice/'.length) : null));
  const codingUrl = $derived(codingId && !reservedExercise(codingId, reserved) ? '/practice/' + codingId : null);
</script>

<article data-protected-statement {@attach protectStatementClipboard}>
  <header>
    <div class="meta">
      {#if official}
        <span>{question.title.split(' · ')[0]}{question.marks ? ` · ${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}` : ''}</span>
      {:else if data.paperLinks && data.relatedHref}
        <span>Practice variant of <a href={data.relatedHref}>{data.paperLinks.year} Q{data.paperLinks.question}({data.paperLinks.part})</a></span>
      {/if}
      <DifficultyLabel {rating} />
    </div>
    <h1>{official && context?.title ? context.title : question.title}</h1>
    {#if official && data.paperLinks}<PaperNavigation {...data.paperLinks} workspace />{/if}
    <DifficultyNote reason={rating?.reason} />
  </header>
  {#if context && (context.rules || context.example || context.diagram)}
    <QuestionRules rules={context.rules} diagram={context.diagram} example={context.example} title={official ? 'Rules' : context.title} />
  {/if}
  {#if context?.partContext}<PartContext text={context.partContext} />{/if}
  <div class="prompt"><ProblemProse text={question.prompt} id="text-prompt" /></div>
  <button type="button" class="to-answer" onclick={onAnswer}>Write an answer <ArrowRight size={15} aria-hidden="true" /></button>
  <footer>
    {#if data.relatedHref && official}<a href={data.relatedHref}>Practice variant <ArrowRight size={14} aria-hidden="true" /></a>{/if}
    {#if codingUrl && data.textBack.href.split('?')[0] !== codingUrl}
      <a href={codingUrl}>Coding practice{coding ? ' · ' + coding.title : ''} <ArrowRight size={14} aria-hidden="true" /></a>
    {/if}
  </footer>
</article>

<style>
  article { padding: clamp(1rem, 2.5vw, 2.2rem); max-width: 80ch; }
  header { margin-bottom: 1.1rem; --difficulty-note-ink: var(--editor-muted); }
  .meta { display:flex; align-items:baseline; flex-wrap:wrap; gap:.25rem .75rem; color:var(--editor-muted); font-size:.82rem; font-weight:600; }
  h1 { font-size:clamp(1.375rem,calc(1.2rem + .5vw),1.75rem); font-weight:550; line-height:1.2; letter-spacing:-.025em; margin-top:.36rem; text-wrap:balance; }
  .prompt { margin-block-start: 1rem; --problem-prose-size: 1.0625rem; }
  a, .to-answer { display:inline-flex; align-items:center; gap:.28rem; font-size:.86rem; font-weight:620; min-height:38px; color:var(--editor-function); }
  footer { display:flex; flex-wrap:wrap; gap:.15rem 1rem; margin-top:1.1rem; }
  footer a { text-decoration:none; }
  footer a:hover, .to-answer:hover { text-decoration:underline; text-underline-offset:.2em; }
  .to-answer { display:none; background:transparent; border:0; padding:0; margin-top:.7rem; }
  @container text-workspace (max-width: 720px) { .to-answer { display:inline-flex; } a,.to-answer { min-height:44px; } }
</style>
