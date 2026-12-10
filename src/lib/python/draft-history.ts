import { historyField } from '@codemirror/commands';
import { ChangeSet, EditorSelection, EditorState, type Extension } from '@codemirror/state';
import { pythonDraftHistoryLimit, pythonDraftHistorySteps, type PythonDraftHistory } from './draft.js';

const fields = { history: historyField };
const encoder = new TextEncoder();

export function captureDraftHistory(state: EditorState): PythonDraftHistory | null {
  const { history } = state.toJSON(fields) as { history: Omit<PythonDraftHistory, 'version'> };
  let available = pythonDraftHistoryLimit - 64;
  const recent = (branch: PythonDraftHistory['done']) => {
    const entries = [];
    for (const entry of branch.slice(-pythonDraftHistorySteps).reverse()) {
      // Cursor-only moves between edits are unnecessary for undoing code changes.
      if (!entry.changes) continue;
      const saved = { ...entry, selectionsAfter: [] };
      const size = encoder.encode(JSON.stringify(saved)).length + 1;
      if (size > available) break;
      available -= size;
      entries.push(saved);
    }
    return entries.reverse();
  };
  const done = recent(history.done);
  const undone = recent(history.undone);
  return done.length || undone.length ? { version: 1, done, undone } : null;
}

function consistentBranch(branch: PythonDraftHistory['done'], length: number) {
  if (!Array.isArray(branch) || branch.length > pythonDraftHistorySteps) return [];
  const valid = [];
  for (const event of [...branch].reverse()) {
    const changes = ChangeSet.fromJSON(event.changes);
    if (changes.length !== length || event.mapped) break;
    const selection = EditorSelection.fromJSON(event.startSelection);
    if (selection.ranges.some(({ from, to }) => from < 0 || to > changes.newLength)) break;
    valid.push({ ...event, selectionsAfter: [] });
    length = changes.newLength;
  }
  return valid.reverse();
}

export function restoreDraftState(code: string, saved: PythonDraftHistory | null, extensions: Extension): EditorState {
  if (saved?.version === 1) {
    try {
      const data = {
        doc: code, selection: EditorSelection.single(0).toJSON(),
        history: { done: consistentBranch(saved.done, code.length), undone: consistentBranch(saved.undone, code.length) }
      };
      return EditorState.fromJSON(data, { extensions }, fields);
    } catch { /* Preserve the code when saved history is incompatible. */ }
  }
  return EditorState.create({ doc: code, extensions });
}
