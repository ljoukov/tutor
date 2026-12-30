<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Minus from '@lucide/svelte/icons/minus';
  import Plus from '@lucide/svelte/icons/plus';
  import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
  import workerSrc from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
  import { questionPage } from '#lib/curriculum/papers.js';

  let { year, question }: { year: number; question: 1 | 2 | 3 } = $props();
  const first = $derived(questionPage(year, question));
  const continues = $derived(question === 2 && questionPage(year, 3) > first + 1);
  let page = $derived(first);
  let zoom = $state(100);
  let retry = $state(0);
  let pdf = $state.raw<PDFDocumentProxy>();
  let canvas = $state<HTMLCanvasElement>();
  let failed = $state(false);
  let ready = $state(false);
  let pageText = $state('');

  $effect(() => {
    const selectedYear = year;
    retry; // Restart the same year after a transient load or render error.
    pdf = undefined;
    failed = false;
    const controller = new AbortController();
    let task: PDFDocumentLoadingTask | undefined;

    async function load() {
      const [reader, response] = await Promise.all([
        import('pdfjs-dist/legacy/build/pdf.mjs'),
        fetch('/curriculum/papers/source/' + selectedYear, {
          headers: { Accept: 'application/pdf' }, signal: controller.signal, redirect: 'error'
        })
      ]);
      if (!response.ok) throw new Error('Paper unavailable');
      const data = await response.arrayBuffer();
      if (controller.signal.aborted) return;
      reader.GlobalWorkerOptions.workerSrc = workerSrc;
      // Three older papers embed CID fonts without a Unicode map.
      task = reader.getDocument({ data, useWasm: false, cMapUrl: '/runtime/pdf/' });
      const loaded = await task.promise;
      if (!controller.signal.aborted) pdf = loaded;
    }

    void load().catch(() => {
      if (!controller.signal.aborted) failed = true;
    });
    return () => {
      controller.abort();
      void task?.destroy();
    };
  });

  $effect(() => {
    const source = pdf;
    const target = canvas;
    const number = page;
    ready = false;
    pageText = '';
    if (!source || !target) return;
    let cancelled = false;
    let rendering: RenderTask | undefined;

    async function draw(source: PDFDocumentProxy, target: HTMLCanvasElement) {
      const sheet = await source.getPage(number);
      if (cancelled) return;
      // Keep one high-resolution page in memory. CSS handles zoom and device rotation.
      const viewport = sheet.getViewport({ scale: 2000 / sheet.getViewport({ scale: 1 }).width });
      target.width = Math.ceil(viewport.width);
      target.height = Math.ceil(viewport.height);
      rendering = sheet.render({ canvas: target, viewport });
      await rendering.promise;
      if (cancelled) return;
      ready = true;
      const text = await sheet.getTextContent().catch(() => null);
      if (!cancelled && text) {
        pageText = text.items.map((item) => 'str' in item ? item.str : '').join(' ');
      }
    }
    void draw(source, target).catch(() => {
      if (!cancelled) failed = true;
    });
    return () => {
      cancelled = true;
      rendering?.cancel();
    };
  });
</script>

<section class="reader" aria-label={'BIO ' + year + ' question paper'} data-protected-statement>
  <div class="toolbar">
    <div>
      <button type="button" aria-label="Previous page" disabled={!pdf || page <= 1} onclick={() => page--}>
        <ChevronLeft size={18} />
      </button>
      <span aria-live="polite">Page {page} of {pdf?.numPages ?? '…'}</span>
      <button type="button" aria-label="Next page" disabled={!pdf || page >= pdf.numPages} onclick={() => page++}>
        <ChevronRight size={18} />
      </button>
    </div>
    <div>
      <button type="button" aria-label="Zoom out" disabled={zoom <= 100} onclick={() => zoom -= 25}>
        <Minus size={16} />
      </button>
      <button type="button" aria-label="Fit to width" title="Fit to width" onclick={() => zoom = 100}>{zoom}%</button>
      <button type="button" aria-label="Zoom in" disabled={zoom >= 300} onclick={() => zoom += 25}>
        <Plus size={16} />
      </button>
    </div>
  </div>
  {#key page}
    <div class="sheet" aria-busy={!ready && !failed}>
      {#if failed}
        <div class="notice" role="alert">
          Couldn’t load the question paper.
          <button type="button" class="button" onclick={() => retry++}>Try again</button>
        </div>
      {:else}
        {#if !ready}<div class="notice" role="status">Loading paper…</div>{/if}
        <canvas bind:this={canvas} aria-hidden="true" class:ready style:width={zoom + '%'}></canvas>
        <span class="transcript">{pageText}</span>
      {/if}
    </div>
  {/key}
  <footer>
    British Informatics Olympiad · {year}
    {#if continues && page === first}
      <button type="button" disabled={!pdf} onclick={() => page++}>Q2 continues on page {page + 1} <ChevronRight size={14} aria-hidden="true" /></button>
    {/if}
  </footer>
</section>

<style>
  footer button, .toolbar button {
    display: inline-flex; align-items: center; justify-content: center;
    border: none; color: var(--link); background: transparent; font-weight: 650;
    min-height: 42px; min-width: 42px; padding: 0; border-radius: .35rem;
  }
  .reader { border: 1px solid var(--line); border-radius: .6rem; background: var(--panel); min-width: 0; }
  .toolbar, .toolbar > div { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; }
  .toolbar { padding: .2rem; font-size: .875rem; font-variant-numeric: tabular-nums; }
  .toolbar span { display: inline-block; width: 5.25rem; text-align: center; }
  .toolbar button:disabled { color: var(--muted); opacity: .55; cursor: default; }
  .toolbar button:enabled:hover, footer button:hover { background: var(--hover); }
  .sheet {
    height: clamp(18rem, 60dvh, 52rem); overflow: auto; position: relative;
    border-block: 1px solid var(--line); background: var(--paper);
  }
  canvas { display: block; margin-inline: auto; max-width: 2000px; height: auto; visibility: hidden; }
  canvas.ready { visibility: visible; }
  .notice { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1rem; }
  .transcript { position: absolute; inset: 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  footer { color: var(--muted); font-size: .8rem; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: 1rem; padding: .4rem; }
  footer:has(button) { padding-block: 0; }
  @media (max-width: 400px) {
    .toolbar button { min-width: 36px; }
  }
</style>
