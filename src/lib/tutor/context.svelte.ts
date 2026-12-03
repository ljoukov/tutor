import { createContext } from 'svelte';
import type { TutorPracticeRequest } from './protocol';

interface ExerciseContext {
  questionId: string;
  title: string;
  code: string;
  runOutput: string;
}

export interface RunContext {
  label: string;
  code: string;
  runOutput: string;
}

interface Turn {
  id: number;
  request: TutorPracticeRequest;
  reply: string;
  status: 'pending' | 'failed' | 'answered';
  error: string;
  caseLabel?: string;
}

export class Conversation {
  turns = $state<Turn[]>([]);
  draft = $state('');
  nextId = 1;

  append(request: TutorPracticeRequest, caseLabel?: string) {
    const id = this.nextId++;
    if (this.turns.length >= 32) this.turns.shift();
    this.turns.push({ id, request, reply: '', status: 'pending', error: '', caseLabel });
    return this.turns[this.turns.length - 1];
  }
}

class AskState {
  open = $state(false);
  exercise = $state<(() => ExerciseContext) | null>(null);
  run = $state.raw<RunContext | null>(null);
  trigger: HTMLElement | null = null;

  attachExercise(read: () => ExerciseContext) {
    this.exercise = read;
    return () => { if (this.exercise === read) this.exercise = null; };
  }

  show() {
    if (!this.open) this.trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.open = true;
  }

  aboutRun(context: RunContext) {
    if (this.open && this.run?.label === context.label && this.run.code === context.code && this.run.runOutput === context.runOutput) return;
    this.run = { label: context.label.slice(0, 120), code: context.code.slice(0, 12_000), runOutput: context.runOutput.slice(0, 5000) };
    this.show();
  }

  hide() {
    this.open = false;
    this.run = null;
  }
}

const [readAsk, writeAsk] = createContext<AskState>();
export const getAsk = readAsk;
export const provideAsk = () => writeAsk(new AskState());
