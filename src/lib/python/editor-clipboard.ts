import { EditorSelection, type EditorState } from '@codemirror/state';
import { EditorView, ViewPlugin } from '@codemirror/view';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { managedNonce, randomBytes } from '@noble/ciphers/utils.js';
import { base64url } from 'jose';

const prefix = 'BIO-CODE-1:';
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const clipboardEvents = ['copy', 'cut', 'paste', 'dragstart', 'drop', 'beforeinput'] as const;
const isClipboardInput = (event: InputEvent) => /^(?:insertFrom(?:Paste|Drop)|deleteBy(?:Cut|Drag))/u.test(event.inputType);

function copiedRanges(state: EditorState) {
  const selection = state.selection.ranges.filter((range) => !range.empty);
  if (selection.length) {
    return { ranges: selection, text: selection.map(({ from, to }) => state.sliceDoc(from, to)).join(state.lineBreak), linewise: false };
  }
  const lines = [...new Set(state.selection.ranges.map(({ head }) => state.doc.lineAt(head).number))]
    .map((number) => state.doc.line(number));
  return {
    ranges: lines.map(({ from, to }) => ({ from, to: Math.min(to + 1, state.doc.length) })),
    text: lines.map((line) => line.text).join(state.lineBreak), linewise: true
  };
}

function pasteChange(state: EditorState, source: string, linewise: boolean) {
  const text = state.toText(source);
  const byLine = text.lines === state.selection.ranges.length;
  let next = 1;
  if (linewise && state.selection.ranges.every((range) => range.empty)) {
    let previous = -1;
    return state.changeByRange((range) => {
      const from = state.doc.lineAt(range.from).from;
      if (from === previous) return { range };
      previous = from;
      const insert = state.toText((byLine ? text.line(next++).text : source) + state.lineBreak);
      return { changes: { from, insert }, range: EditorSelection.cursor(range.from + insert.length, -1) };
    });
  }
  if (byLine) {
    return state.changeByRange(({ from, to }) => {
      const insert = text.line(next++).text;
      return { changes: { from, to, insert }, range: EditorSelection.cursor(from + insert.length, -1) };
    });
  }
  return state.replaceSelection(text);
}

export function protectedEditorClipboard(setPasteNotice: (blocked: boolean) => void) {
  return ViewPlugin.fromClass(class {
    // Keep the key in this editor instance. Copies expire when it is unmounted.
    readonly key = randomBytes(32);
    readonly cipher = managedNonce(xchacha20poly1305)(this.key);
    readonly document: Document;
    readonly guardSelection: (event: Event) => void;

    constructor(view: EditorView) {
      this.document = view.contentDOM.ownerDocument;
      this.guardSelection = (event) => {
        const target = event.target;
        if ((target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.selectionStart !== null) {
          // Find and Replace can both contain or introduce code. Other page fields keep native clipboard behavior.
          if (view.dom.contains(target)) {
            if (event instanceof ClipboardEvent) this.clipboardField(event, target);
            else if ((event instanceof InputEvent && isClipboardInput(event)) || event.type === 'dragstart' || event.type === 'drop') event.preventDefault();
          }
          return;
        }
        if (event.type !== 'copy' && event.type !== 'cut' && event.type !== 'dragstart') return;
        const selection = this.document.getSelection();
        if (!selection || selection.isCollapsed) return;
        for (let index = 0; index < selection.rangeCount; index++) {
          const range = selection.getRangeAt(index);
          if (range.intersectsNode(view.contentDOM) && (event.type === 'dragstart' ||
            !view.contentDOM.contains(range.startContainer) || !view.contentDOM.contains(range.endContainer) ||
            !(event.target instanceof Node && view.contentDOM.contains(event.target)))) {
            event.preventDefault();
            return;
          }
        }
      };
      for (const name of clipboardEvents) this.document.addEventListener(name, this.guardSelection, true);
    }

    destroy() {
      for (const name of clipboardEvents) this.document.removeEventListener(name, this.guardSelection, true);
      this.key.fill(0);
    }

    write(event: ClipboardEvent, text: string, linewise: boolean) {
      if (!event.clipboardData) return false;
      try {
        const protectedText = prefix + base64url.encode(this.cipher.encrypt(encoder.encode((linewise ? '1' : '0') + text)));
        event.clipboardData.clearData();
        event.clipboardData.setData('text/plain', protectedText);
        return true;
      } catch {
        // Keep the original document if the platform did not accept the copy.
        return false;
      }
    }

    read(event: ClipboardEvent) {
      const protectedText = event.clipboardData?.getData('text/plain');
      if (!protectedText?.startsWith(prefix)) return;
      const encoded = protectedText.slice(prefix.length);
      try {
        const data = base64url.decode(encoded);
        if (base64url.encode(data) !== encoded) return;
        return decoder.decode(this.cipher.decrypt(data));
      } catch {
        // Plain, modified or foreign clipboard content may not enter the editor.
      }
    }

    clipboardField(event: ClipboardEvent, field: HTMLInputElement | HTMLTextAreaElement) {
      event.preventDefault();
      const from = field.selectionStart ?? 0;
      const to = field.selectionEnd ?? from;
      if (event.type === 'paste') {
        if (field.readOnly) return;
        const decoded = this.read(event);
        setPasteNotice(decoded === undefined);
        if (decoded === undefined) return;
        field.setRangeText(decoded.slice(1), from, to, 'end');
      } else {
        if (from === to || !this.write(event, field.value.slice(from, to), false) || event.type !== 'cut' || field.readOnly) return;
        field.setRangeText('', from, to, 'end');
      }
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }

    copy(event: ClipboardEvent, view: EditorView) {
      event.preventDefault();
      const { ranges, text, linewise } = copiedRanges(view.state);
      if (this.write(event, text, linewise) && event.type === 'cut' && !view.state.readOnly) {
        view.dispatch({ changes: ranges, scrollIntoView: true, userEvent: 'delete.cut' });
      }
      return true;
    }

    paste(event: ClipboardEvent, view: EditorView) {
      event.preventDefault();
      if (view.state.readOnly) return true;
      const decoded = this.read(event);
      setPasteNotice(decoded === undefined);
      if (decoded !== undefined) view.dispatch(pasteChange(view.state, decoded.slice(1), decoded[0] === '1'), { scrollIntoView: true, userEvent: 'input.paste' });
      return true;
    }
  }, {
    eventHandlers: {
      copy(event, view) { return this.copy(event, view); },
      cut(event, view) { return this.copy(event, view); },
      paste(event, view) { return this.paste(event, view); },
      dragstart: () => true,
      drop: () => true,
      beforeinput(event) {
        if (!isClipboardInput(event)) return false;
        if (event.inputType.startsWith('insertFromPaste')) setPasteNotice(true);
        return true;
      }
    }
  });
}
