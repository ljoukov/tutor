import { getContext, setContext } from 'svelte';

interface WorkspaceCommands {
  questionId: string;
  busy: boolean;
  waitingForTests: boolean;
  canRun: boolean;
  canSubmit: boolean;
  run: () => void;
  submit: () => void;
}

type ReadWorkspaceCommands = () => WorkspaceCommands | undefined;

const key = Symbol('workspace commands');

export function provideWorkspaceCommands() {
  let read = $state<ReadWorkspaceCommands | null>(null);
  return setContext(key, {
    get current() { return read?.(); },
    attach(next: ReadWorkspaceCommands) {
      read = next;
      return () => { if (read === next) read = null; };
    }
  });
}

export function getWorkspaceCommands() {
  return getContext<ReturnType<typeof provideWorkspaceCommands>>(key);
}
