import type { Streaks } from '#lib/progress/activity.js';
import type { ActivityKind, ActivityMode } from '#lib/activity/types.js';
import type { Difficulty } from '#lib/curriculum/difficulty.js';

export interface StudentIdentity {
  uid: string;
  name: string;
  email: string | null;
  lastSeenAt: number | null;
  offset: number | null;
}

export interface Totals {
  seconds: Record<ActivityMode | 'evaluating', number>;
  counts: Record<ActivityKind, number>;
  edits: number;
  inserted: number;
  deleted: number;
  submissions: number;
  accepted: number;
  solved: number;
  runCases: number;
  failedRunCases: number;
  submitCases: number;
  failedSubmitCases: number;
  runOutcomes: Record<string, number>;
  submitOutcomes: Record<string, number>;
  trackedDays: number;
}

export interface TrendDay { date: string; activeSeconds: number; submissions: number; solved: number; recorded: boolean }
export interface TimelineEvent {
  id: string;
  at: number;
  offset: number;
  label: string;
  subject: string | null;
  detail: string | null;
  problemId?: string;
  difficulty?: Difficulty;
  topic?: string;
  attemptId?: string;
  kind?: ActivityKind;
  outcome?: string;
}
export interface ExerciseActivity {
  id: string;
  title: string;
  seconds: number;
  runs: number;
  cases: number;
  failedCases: number;
  submissions: number;
  accepted: number;
}
export interface StudentReport {
  student: StudentIdentity;
  points: number;
  date: string;
  today: string;
  offset: number | null;
  day: Totals;
  lifetime: Totals;
  period: Totals;
  days: 7 | 28;
  trend: TrendDay[];
  timeline: TimelineEvent[];
  exercises: ExerciseActivity[];
  firstRecordedDate: string | null;
  streaks: Streaks;
}

export interface RosterStudent extends StudentIdentity {
  activeSeconds: number | null;
  solved: number;
  points: number;
  dailyStreak: number;
  weeklyStreak: number;
  tracks: { number: number; covered: number; total: number }[];
}

export function dayAt(time: number, offset = 0) {
  return new Date(time + 60_000 * offset).toISOString().slice(0, 10);
}

export function moveDay(date: string, days: number) {
  return dayAt(Date.parse(date + 'T12:00:00Z') + days * 86_400_000);
}

export function validDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && dayAt(Date.parse(value)) === value);
}

export function activeSeconds(totals: Totals) {
  const { editing, thinking, reading, ask } = totals.seconds;
  return editing + thinking + reading + ask;
}

export function onPageSeconds(totals: Totals) {
  return activeSeconds(totals) + totals.seconds.idle + (totals.seconds.evaluating ?? 0);
}

export function duration(seconds: number) {
  if (seconds < 1) return '0 min';
  if (seconds < 60) return '<1 min';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function zoneLabel(offset: number | null) {
  if (offset === null) return 'UTC · device offset unavailable';
  if (offset === 0) return 'UTC';
  const minutes = Math.abs(offset);
  return `UTC${offset < 0 ? '−' : '+'}${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
