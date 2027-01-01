import { createContext } from 'svelte';
import { noteStudyEvent } from '#lib/activity/events.js';
import { askCodeLimit, type AskNotice, type TutorPracticeRequest } from './protocol';

interface ExerciseContext {
  questionId: string;
  title: string;
  problemSnapshot?: string;
  code: string;
  runOutput: string;
  accepted?: { attemptId: string; code: string };
  review?: { uid: string; attemptId: string };
  reviewContext?: string;
  reviewLabel?: string;
  reviewSuggestion?: string;
  result?: 'failed' | 'passed' | 'accepted';
  onHelp?: () => void;
}

type ReadExerciseContext = () => ExerciseContext | undefined;

interface WrittenContext {
  writtenId: string;
  answer: string;
}

export interface RunContext {
  label: string;
  code: string;
  runOutput: string;
}

export interface Turn {
  id: string;
  request: TutorPracticeRequest;
  reply: string;
  reasoning?: string[];
  notice?: AskNotice;
  qualityReview?: true;
  status: 'pending' | 'failed' | 'answered';
  phase?: 'connecting' | 'thinking' | 'reasoning' | 'streaming';
  interrupted?: boolean;
  unsaved?: boolean;
  error: string;
  caseLabel?: string;
  contextLabel?: string;
}

export class Conversation {
  turns = $state<Turn[]>([]);
  draft = $state('');
  closed = $state(false);
  constructor(readonly id: string) {}
}

class AskState {
  open = $state(false);
  unfinished = $state(false);
  exercise = $state<ReadExerciseContext | null>(null);
  written = $state<(() => WrittenContext) | null>(null);
  run = $state.raw<RunContext | null>(null);
  qualityRequest = $state<string | null>(null);
  trigger: HTMLElement | null = null;

  attachExercise(read: ReadExerciseContext) {
    this.exercise = read;
    return () => { if (this.exercise === read) this.exercise = null; };
  }

  attachWritten(read: () => WrittenContext) {
    this.written = read;
    return () => { if (this.written === read) this.written = null; };
  }

  show() {
    if (!this.open) {
      this.trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      noteStudyEvent('askOpen');
    }
    this.open = true;
  }

  aboutRun(context: RunContext) {
    if (this.open && this.run?.label === context.label && this.run.code === context.code && this.run.runOutput === context.runOutput) return;
    this.run = { label: context.label.slice(0, 120), code: context.code.slice(0, askCodeLimit), runOutput: context.runOutput.slice(0, 5000) };
    this.show();
  }

  reviewQuality(questionId: string) {
    this.qualityRequest = questionId;
    this.show();
  }

  hide() {
    this.open = false;
    this.run = null;
    this.qualityRequest = null;
  }
}

const [readAsk, writeAsk] = createContext<AskState>();
export const getAsk = readAsk;
export const provideAsk = () => writeAsk(new AskState());
