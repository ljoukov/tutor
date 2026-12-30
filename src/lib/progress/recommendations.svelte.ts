import { resolve } from '$app/paths';
import { progressAccountHeader, type AssessmentMode } from './model';
import type { TextGrade } from './text-completion';

export interface RecentDraft {
  questionId: string;
  assessment: AssessmentMode | null;
  updatedAt: number;
}

export interface NextProblemRecommendation {
  curriculumVersion?: string;
  questionId: string;
  picks?: string[];
  reason: string;
  basedOnAttemptId: string;
  basedOnTextAt?: string;
  basedOnTextVerdict?: TextGrade['verdict'];
  relatedToText?: boolean;
  relatedPicks?: string[];
}
interface RecommendationResponse {
  recentDraft?: RecentDraft | null;
  recommendation: NextProblemRecommendation | null;
  pending: boolean;
}

export function createRecommendations() {
  let recentDraft = $state.raw<RecentDraft | null>(null);
  let current = $state.raw<NextProblemRecommendation | null>(null);
  let accountId: string | null = null;
  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    controller?.abort();
    clearTimeout(timer);
    timer = undefined;
  }

  function setAccount(id: string | null) {
    cancel();
    accountId = id;
    recentDraft = null;
    current = null;
    if (id) refresh();
  }

  function refresh(attemptId?: string) {
    if (!accountId) return;
    cancel();
    const active = new AbortController();
    controller = active;
    const headers = { [progressAccountHeader]: accountId };
    if (attemptId && current?.basedOnAttemptId !== attemptId) current = null;
    let delay = 900;
    const deadline = Date.now() + 3 * 60_000;
    async function load() {
      let again = false;
      try {
        const response = await fetch(resolve('/api/recommendations'), { headers, signal: active.signal, cache: 'no-store' });
        if (active.signal.aborted) return;
        if (response.status === 401 || response.status === 409) { current = null; recentDraft = null; return; }
        if (!response.ok) throw new Error();
        const { recommendation, pending, recentDraft: draft }: RecommendationResponse = await response.json();
        if (active.signal.aborted) return;
        recentDraft = draft ?? null;
        // A pending revision still carries the previous result until its worker finishes.
        current = pending ? null : recommendation;
        again = pending || Boolean(attemptId && recommendation?.basedOnAttemptId !== attemptId);
      } catch {
        again = Boolean(attemptId);
      }
      if (again && !active.signal.aborted && Date.now() < deadline && document.visibilityState !== 'hidden') {
        timer = setTimeout(load, delay);
        delay = Math.min(8_000, Math.ceil(delay * 1.6));
      }
    }
    void load();
  }
  return { get recentDraft() { return recentDraft; }, get current() { return current; }, setAccount, refresh, cancel };
}
