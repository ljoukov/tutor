<script lang="ts">
  import { onMount } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { indentUnit } from '@codemirror/language';
  import { python } from '@codemirror/lang-python';
  import { oneDark } from '@codemirror/theme-one-dark';

  let { code, onChange }: { code: string; onChange: (code: string) => void } = $props();
  let mount: HTMLDivElement;
  let view = $state.raw<EditorView>();

  const theme = EditorView.theme({
    '&': { backgroundColor: 'var(--editor-bg)', color: 'var(--editor-ink)', height: '100%' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--mono, monospace)', lineHeight: '1.65', overflow: 'auto' },
    '.cm-content': { padding: '.75rem 0 1rem' },
    '.cm-line': { padding: '0 .85rem' },
    '.cm-gutters': { border: 'none', backgroundColor: 'var(--editor-bg)', color: 'var(--editor-muted)', minInlineSize: '2.7rem' },
    '.cm-gutterElement': { paddingInline: '.55rem' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--editor-active)' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--lime, #d9ed9e)' },
    '.cm-matchingBracket': { backgroundColor: 'var(--editor-line)', outline: '1px solid var(--editor-muted)' }
  }, { dark: true });

  onMount(() => {
    const editor = new EditorView({
      doc: code,
      parent: mount,
      extensions: [
        basicSetup,
        python(),
        indentUnit.of('    '),
        oneDark,
        theme,
        EditorView.contentAttributes.of({ 'aria-label': 'Python editor', spellcheck: 'false' }),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          const next = update.state.doc.toString();
          if (next !== code) onChange(next);
        })
      ]
    });
    view = editor;
    return () => editor.destroy();
  });

  $effect(() => {
    if (view && view.state.doc.toString() !== code) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    }
  });
</script>

<div class="code-area">
  <div class="mount" bind:this={mount}></div>
  {#if !view}<pre aria-hidden="true">{code}</pre>{/if}
</div>

<style>
  .code-area { block-size: clamp(16rem, 37vh, 27rem); position: relative; min-inline-size: 0; background: var(--editor-bg); font-size: .88rem; }
  .code-area:focus-within { box-shadow: inset 0 0 0 1px var(--editor-line); }
  .mount { block-size: 100%; }
  pre { position: absolute; inset: 0; pointer-events: none; overflow: hidden; margin: 0; padding: .75rem 1rem .75rem 3.55rem; font: inherit; font-family: var(--mono, monospace); line-height: 1.65; color: var(--editor-ink); }
</style>
