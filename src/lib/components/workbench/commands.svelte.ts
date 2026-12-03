import { getContext, setContext } from 'svelte';

interface WorkspaceCommands {
  questionId: string;
  busy: boolean;
  canRun: boolean;
  canSubmit: boolean;
  run: () => void;
  submit: () => void;
}

const key = Symbol('workspace commands');

export function provideWorkspaceCommands() {
  let read = $state<(() => WorkspaceCommands) | null>(null);
  return setContext(key, {
    get current() { return read?.(); },
    attach(next: () => WorkspaceCommands) {
      read = next;
      return () => { if (read === next) read = null; };
    }
  });
}

export function getWorkspaceCommands() {
  return getContext<ReturnType<typeof provideWorkspaceCommands>>(key);
}
