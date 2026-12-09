import type { Attachment } from 'svelte/attachments';

export const protectStatementClipboard: Attachment<HTMLElement> = (statement) => {
  const document = statement.ownerDocument;
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };

  function preventExport(event: Event) {
    const target = event.target;
    if (target instanceof Node && statement.contains(target)) {
      event.preventDefault();
      return;
    }
    // Text fields have their own selection. A previous page selection must not block them.
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;

    const selection = document.getSelection();
    if (!selection || selection.isCollapsed) return;
    for (let index = 0; index < selection.rangeCount; index++) {
      if (selection.getRangeAt(index).intersectsNode(statement)) {
        event.preventDefault();
        return;
      }
    }
  }

  document.addEventListener('copy', preventExport, options);
  document.addEventListener('cut', preventExport, options);
  document.addEventListener('dragstart', preventExport, options);
  statement.addEventListener('paste', (event) => event.preventDefault(), options);
  return () => controller.abort();
};
