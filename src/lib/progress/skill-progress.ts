import { adaptiveExercise, skills, type Skill } from '#lib/curriculum/skills.js';
import { bankTopicId } from '#lib/curriculum/bank-topics.js';
import type { PracticeAttempt, ProgressMap, QuestionProgress } from './model';

export type SkillStatus = 'unseen' | 'practising' | 'ready' | 'independent';
export type SkillStage = 'unstarted' | 'covered' | 'solo' | 'transfer';

export interface SkillSummary {
	id: string;
	title: string;
	track: Skill['track'];
	status: SkillStatus;
	stage: SkillStage;
	attempted: boolean;
	dueAt?: string;
}

const dayMs = 86_400_000;

// The pacing graph must respect the same elapsed-time rule across time zones.
function reviewAt(attempt: PracticeAttempt, days: number) {
	return Date.parse(attempt.recordedAt) + days * dayMs;
}

function independentAttempts(record: QuestionProgress) {
	const attempts = [record.firstIndependent, record.lastIndependent, record.firstSolved, record.latest];
	const distinct = new Map<string, PracticeAttempt>();
	for (const attempt of attempts) {
		if (attempt?.passed && attempt.assessment?.assistance === 'none') distinct.set(attempt.attemptId, attempt);
	}
	return distinct.values();
}

interface Evidence {
	attempt: PracticeAttempt;
	context: string;
}

export interface SkillEvidence {
	attempted: boolean;
	practised: boolean;
	checks: Evidence[];
	transfer?: Evidence;
	dueAt?: number;
}

export function skillEvidence(progress: ProgressMap, now = new Date(), beforeChange = false) {
	const groups = new Map<string, { attempted: boolean; practised: boolean; checks: Evidence[]; transfers: Evidence[] }>();
	for (const [id, record] of Object.entries(progress)) {
		const exercise = adaptiveExercise(id);
		if (!exercise) continue;
		let group = groups.get(exercise.skillId);
		if (!group) {
			group = { attempted: false, practised: false, checks: [], transfers: [] };
			groups.set(exercise.skillId, group);
		}
		group.attempted = true;
		group.practised ||= record.solved;
		for (const attempt of independentAttempts(record)) {
			const recordedAt = Date.parse(attempt.recordedAt);
			if (attempt.questionId !== id || !Number.isFinite(recordedAt) || recordedAt > now.getTime()) continue;
			const item = { attempt, context: exercise.context };
			if (exercise.role === 'check' && attempt.assessment?.mode === 'check') group.checks.push(item);
			if (exercise.role === 'transfer' && attempt.assessment?.mode === 'transfer') group.transfers.push(item);
		}
	}
	const byTime = (a: Evidence, b: Evidence) => a.attempt.recordedAt.localeCompare(b.attempt.recordedAt);
	const evidence = new Map<string, SkillEvidence>();
	for (const [skill, group] of groups) {
		const checks = group.checks.sort(byTime);
		const transfer = group.transfers.filter((item) => checks.some(({ attempt, context }) =>
			context !== item.context && (beforeChange ? oldReviewAt(attempt) : reviewAt(attempt, 1)) <= Date.parse(item.attempt.recordedAt)
		)).sort(byTime).at(-1);
		const dueAt = transfer ? reviewAt(transfer.attempt, 7) : checks[0] ? reviewAt(checks[0].attempt, 1) : undefined;
		evidence.set(skill, { attempted: group.attempted, practised: group.practised, checks, transfer, dueAt });
	}
	return evidence;
}

// Used solely to preserve awards earned under the original local-midnight rule.
function oldReviewAt(attempt: PracticeAttempt) {
	const offset = (attempt.utcOffsetMinutes ?? 0) * 60_000;
	return (Math.floor((Date.parse(attempt.recordedAt) + offset) / dayMs) + 1) * dayMs - offset;
}

export function summarizeSkills(progress: ProgressMap, now = new Date(), beforeChange = false): SkillSummary[] {
	const evidence = skillEvidence(progress, now, beforeChange);
	const archiveAttempts = new Map<string, boolean>();
	for (const [questionId, record] of Object.entries(progress)) {
		if (adaptiveExercise(questionId)) continue;
		const topic = bankTopicId(questionId);
		if (topic) archiveAttempts.set(topic, record.solved || archiveAttempts.get(topic) === true);
	}
	return skills.map(({ id, title, track }) => {
		const state = evidence.get(id);
		const practised = state?.practised || archiveAttempts.get(id);
		const attempted = state?.attempted === true || archiveAttempts.has(id);
		const stage = state?.transfer ? 'transfer' : state?.checks.length ? 'solo' : practised ? 'covered' : 'unstarted';
		const status = stage === 'transfer' ? 'independent' : stage !== 'unstarted' ? 'ready' : attempted ? 'practising' : 'unseen';
		return { id, title, track, status, stage, attempted, ...(state?.dueAt !== undefined && { dueAt: new Date(state.dueAt).toISOString() }) };
	});
}

export function eligibleTransfer(state: SkillEvidence | undefined, context: string, at: number) {
	return state?.checks.some(({ attempt, context: checkedContext }) => checkedContext !== context && reviewAt(attempt, 1) <= at) ?? false;
}
