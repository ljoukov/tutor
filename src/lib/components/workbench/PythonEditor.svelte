<script lang="ts">
  import { onMount } from 'svelte';
  import { editSnapshotLimit, workSnapshot } from '#lib/activity/work-snapshot.js';
  import { noteStudyEvent } from '#lib/activity/events.js';
  import { protectedEditorClipboard } from '#lib/python/editor-clipboard.js';
  import type { EditorDraft } from '#lib/python/draft-client.js';
  import type { PythonDraftHistory } from '#lib/python/draft.js';
  import { captureDraftHistory, restoreDraftState } from '#lib/python/draft-history.js';
  import {
    crosshairCursor, drawSelection, EditorView, highlightActiveLine,
    highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers, rectangularSelection
  } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { defaultKeymap, history, historyKeymap, indentWithTab, isolateHistory } from '@codemirror/commands';
  import {
    bracketMatching, defaultHighlightStyle, foldGutter, foldKeymap, HighlightStyle,
    indentOnInput, indentUnit, syntaxHighlighting
  } from '@codemirror/language';
  import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
  import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
  import { lintKeymap } from '@codemirror/lint';
  import { python } from '@codemirror/lang-python';
  import { tags } from '@lezer/highlight';

  let { code, shortcutsId, onChange, onShortcut, captureWork = false, restoredDraft }: {
    code: string; shortcutsId: string; onChange: (code: string, captureHistory: () => PythonDraftHistory | null) => void;
    onShortcut: (event: KeyboardEvent) => void; captureWork?: boolean; restoredDraft?: EditorDraft;
  } = $props();
  let mount: HTMLDivElement;
  let view = $state.raw<EditorView>();
  let pasteNotice = $state(false);
  let noticeTimer: ReturnType<typeof setTimeout>;
  let lastRestored: EditorDraft | undefined;

  function setPasteNotice(blocked: boolean) {
    pasteNotice = blocked;
    clearTimeout(noticeTimer);
    if (blocked) noticeTimer = setTimeout(() => { pasteNotice = false; }, 4_000);
  }

  const editorSetup = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection({ cursorBlinkRate: 1400 }),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
    bracketMatching(),
    closeBrackets(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...lintKeymap
    ])
  ];

  const theme = EditorView.theme({
    '&': { backgroundColor: 'var(--editor-bg)', color: 'var(--editor-ink)', height: '100%' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--mono, monospace)', lineHeight: '1.65', overflow: 'auto' },
    '.cm-content': { padding: '.75rem 0 1rem', caretColor: 'var(--editor-ink)' },
    '.cm-line': { padding: '0 .85rem' },
    '.cm-gutters': { border: 'none', backgroundColor: 'var(--editor-bg)', color: 'var(--editor-muted)', minInlineSize: '2.7rem' },
    '.cm-gutterElement': { paddingInline: '.55rem' },
    // CodeMirror draws the selection behind the line, so the line tint must let it show through.
    '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--editor-focus) 10%, transparent)' },
    '.cm-activeLineGutter': { backgroundColor: 'var(--editor-active)' },
    '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--editor-ink)', marginLeft: '-1px' },
    '.cm-cursor': { boxSizing: 'content-box', marginTop: '-1px', paddingBottom: '2px' },
    '&.cm-focused .cm-matchingBracket': {
      backgroundColor: 'color-mix(in srgb, var(--editor-muted) 12%, transparent)',
      textDecoration: 'underline solid var(--editor-muted)', textUnderlineOffset: '.16em', textDecorationThickness: '1.5px'
    },
    '&.cm-focused .cm-nonmatchingBracket': {
      backgroundColor: 'transparent', textDecoration: 'underline wavy var(--editor-error)', textUnderlineOffset: '.16em'
    },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'var(--editor-selection)' },
    '.cm-panels, .cm-tooltip': { backgroundColor: 'var(--editor-toolbar)', color: 'var(--editor-ink)', borderColor: 'var(--editor-line)' },
    '.cm-searchMatch, .cm-selectionMatch': { backgroundColor: 'var(--editor-selection)', outlineColor: 'var(--editor-focus)' },
    '.cm-button, .cm-textfield': { color: 'var(--editor-ink)', background: 'var(--editor-panel)', borderColor: 'var(--editor-line)' },
    '.cm-foldPlaceholder': { color: 'var(--editor-muted)', background: 'var(--editor-active)', borderColor: 'var(--editor-line)' }
  });

  const highlights = HighlightStyle.define([
    { tag: [tags.keyword, tags.operatorKeyword], color: 'var(--editor-keyword)' },
    { tag: [tags.function(tags.variableName), tags.standard(tags.name), tags.typeName], color: 'var(--editor-function)' },
    { tag: [tags.number, tags.bool, tags.atom], color: 'var(--editor-number)' },
    { tag: [tags.string, tags.escape], color: 'var(--editor-string)' },
    { tag: [tags.comment, tags.meta], color: 'var(--editor-comment)' },
    { tag: tags.invalid, color: 'var(--editor-error)' }
  ]);

  function editorExtensions() {
    return [
      protectedEditorClipboard(setPasteNotice),
      EditorView.domEventHandlers({
        keydown(event, editor) {
          // Leave the next Tab available for navigation even when Escape collapses a selection.
          if (event.key === 'Escape') editor.setTabFocusMode(2000);
          onShortcut(event);
          return event.defaultPrevented;
        }
      }),
      keymap.of([indentWithTab]),
      EditorState.transactionExtender.of((change) =>
        change.isUserEvent('input.indent') || change.isUserEvent('delete.dedent')
          ? { annotations: isolateHistory.of('full') } : null),
      editorSetup,
      python(),
      indentUnit.of('    '),
      syntaxHighlighting(highlights),
      theme,
      EditorView.contentAttributes.of({ 'aria-label': 'Python editor', 'aria-describedby': shortcutsId, spellcheck: 'false' }),
      EditorView.updateListener.of((update) => {
        if (!update.docChanged) return;
        const { state } = update;
        const next = state.doc.toString();
        if (next !== code) {
          let inserted = 0, deleted = 0;
          update.changes.iterChangedRanges((oldStart, oldEnd, newStart, newEnd) => {
            inserted += newEnd - newStart;
            deleted += oldEnd - oldStart;
          });
          noteStudyEvent('edit', { operations: 1, inserted, deleted, ...(captureWork && { snapshot: workSnapshot(next, editSnapshotLimit) }) });
          onChange(next, () => captureDraftHistory(state));
        }
      })
    ];
  }

  onMount(() => {
    lastRestored = restoredDraft;
    const editor = new EditorView({ parent: mount, state: restoreDraftState(code, restoredDraft?.history ?? null, editorExtensions()) });
    view = editor;
    return () => { clearTimeout(noticeTimer); editor.destroy(); };
  });

  $effect(() => {
    if (!view) return;
    if (restoredDraft && restoredDraft !== lastRestored) {
      lastRestored = restoredDraft;
      view.setState(restoreDraftState(code, restoredDraft.history, editorExtensions()));
    } else if (view.state.doc.toString() !== code) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    }
  });

  export function focus() {
    view?.focus();
    view?.requestMeasure();
  }

  export function clear() {
    if (view?.state.doc.length) view.dispatch({
      changes: { from: 0, to: view.state.doc.length }, annotations: isolateHistory.of('full')
    });
  }
</script>

<div class="code-area">
  <div class="mount" bind:this={mount}></div>
  {#if !view}<pre aria-hidden="true">{code}</pre>{/if}
  <div class="clipboard-notice" class:visible={pasteNotice} role="status">{pasteNotice ? 'Paste code copied from this editor.' : ''}</div>
</div>

<style>
  .code-area { flex: 1; min-block-size: 0; position: relative; min-inline-size: 0; background: var(--editor-bg); font-size: .93rem; }
  @media (any-pointer: coarse) { .code-area { font-size: 1rem; } }
  .code-area:focus-within { box-shadow: inset 0 0 0 1px var(--editor-line); }
  .mount { block-size: 100%; }
  pre { position: absolute; inset: 0; pointer-events: none; overflow: hidden; margin: 0; padding: .75rem 1rem .75rem 3.55rem; font: inherit; font-family: var(--mono, monospace); line-height: 1.65; color: var(--editor-ink); }
  .clipboard-notice { position: absolute; inset: auto .8rem .8rem auto; z-index: 2; pointer-events: none; }
  .clipboard-notice.visible { padding: .38rem .6rem; border: 1px solid var(--editor-line); border-radius: .35rem; background: var(--editor-toolbar); color: var(--editor-ink); font-size: .8rem; }
  @media (prefers-reduced-motion: reduce) {
    .code-area :global(.cm-focused > .cm-scroller > .cm-cursorLayer) { animation-name: none !important; }
  }
</style>
