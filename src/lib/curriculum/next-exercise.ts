import { eligibleTransfer, skillEvidence } from '#lib/progress/skill-progress.js';
import type { PracticeAttempt, ProgressMap } from '#lib/progress/model.ts';
import type { NextProblemRecommendation } from '#lib/progress/recommendations.svelte.ts';
import { adaptiveExercise, exercisesForSkill, skillById, skills, type Skill } from './skills';
import { findQuestion } from './index';
import { courseLessons } from './topics';
import type { PracticeQuestion } from './types';
import { walkthroughs } from './walkthroughs';

export type PracticeChoiceKind = 'check' | 'repair' | 'application' | 'transfer';

export interface PracticeChoice {
	question: PracticeQuestion;
	lesson: (typeof courseLessons)[number] | undefined;
	href: string;
	reason: string;
	kind: PracticeChoiceKind;
	skillId: string;
	workedExampleHref?: string;
}

const lessons = new Map(courseLessons.map((lesson) => [lesson.id, lesson]));
const choiceLimit = 16;
const reviewIntervalMs = 86_400_000;
const reasons: Record<PracticeChoiceKind, string> = {
	check: 'Try a short problem from a blank editor.',
	repair: 'Try a smaller problem first.',
	application: 'Apply the idea in a harder problem.',
	transfer: 'Try a fresh problem and choose your own approach.'
};

function choice(question: PracticeQuestion, skill: Skill, kind: PracticeChoiceKind): PracticeChoice {
	const base = '/practice/' + encodeURIComponent(question.id);
	const topic = 'topic=' + encodeURIComponent(skill.id);
	const href = kind === 'transfer' ? base + '?mode=transfer' : base + '?' + topic + (kind === 'check' ? '&mode=check' : '');
	const workedExampleHref = kind === 'repair' && walkthroughs[skill.id]
		? '/curriculum?' + topic + '#worked-example' : undefined;
	return { question, href, kind, skillId: skill.id, lesson: lessons.get(skill.id), reason: reasons[kind], workedExampleHref };
}

function choices(skill: Skill, kind: PracticeChoiceKind, progress: ProgressMap, exclude?: string) {
	const role = kind === 'repair' ? 'prerequisite' : kind;
	return exercisesForSkill(skill.id, role)
		.filter(({ id }) => id !== exclude && (kind === 'check' || kind === 'transfer' ? !progress[id] : !progress[id]?.solved))
		.map((question) => choice(question, skill, kind));
}

export function latestCodingAttempt(progress: ProgressMap) {
	return Object.values(progress).map((record) => record.latest)
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId))[0];
}

function repairs(skill: Skill, progress: ProgressMap, current: string) {
	const smaller = choices(skill, 'repair', progress, current);
	if (smaller.length) return smaller;
	// Reopen the worked example and try a smaller task again when they have already seen the whole set.
	return exercisesForSkill(skill.id, 'prerequisite').filter(({ id }) => id !== current)
		.map((question) => choice(question, skill, 'repair'));
}

function firstOption(skill: Skill, progress: ProgressMap, exclude?: string) {
	return choices(skill, 'check', progress, exclude)[0] ?? choices(skill, 'application', progress, exclude)[0];
}

function focusedCheckAfterRepair(skill: Skill, progress: ProgressMap, current: string) {
	const fresh = choices(skill, 'check', progress, current);
	if (fresh.length) return fresh;
	return exercisesForSkill(skill.id, 'check').filter(({ id }) => {
		const record = progress[id];
		return id !== current && record && !record.solved && record.latest.assessment?.mode === 'check' &&
			record.latest.assessment.assistance === 'none' && record.best.assessment?.assistance !== 'used';
	}).map((question) => ({ ...choice(question, skill, 'check'), reason: 'Try this short problem again.' }));
}

function unresolvedDifficulty(skillId: string, progress: ProgressMap, after: PracticeAttempt | undefined) {
	return Object.entries(progress).some(([id, { latest }]) =>
		adaptiveExercise(id)?.skillId === skillId && (!latest.passed || latest.assessment?.assistance === 'used') &&
		(!after || latest.recordedAt > after.recordedAt ||
			(latest.recordedAt === after.recordedAt && latest.attemptId > after.attemptId))
	);
}

export function chooseExerciseForSkill(skillId: string, progress: ProgressMap, now = new Date()) {
	const skill = skillById(skillId);
	if (!skill) return undefined;
	const records = Object.fromEntries(Object.entries(progress).filter(([id]) => adaptiveExercise(id)?.skillId === skillId));
	const previous = latestCodingAttempt(records);
	if (previous && (!previous.passed || previous.assessment?.assistance === 'used')) {
		return repairs(skill, progress, previous.questionId)[0] ?? firstOption(skill, progress, previous.questionId);
	}
	const state = skillEvidence(records, now).get(skillId);
	const freshCheck = !state?.checks.length || unresolvedDifficulty(skill.id, records, state.checks.at(-1)?.attempt);
	const repaired = previous && adaptiveExercise(previous.questionId)?.role === 'prerequisite';
	const remaining = freshCheck && repaired
		? focusedCheckAfterRepair(skill, progress, previous.questionId)
		: choices(skill, freshCheck ? 'check' : 'application', progress);
	const review = exercisesForSkill(skill.id, 'application')[0] ?? exercisesForSkill(skill.id, 'prerequisite')[0];
	return remaining[0] ?? firstOption(skill, progress) ?? (review && choice(review, skill, 'application'));
}

function distinct(options: PracticeChoice[]) {
	const seen = new Set<string>();
	const shortlist: PracticeChoice[] = [];
	for (const option of options) {
		if (seen.has(option.question.id)) continue;
		seen.add(option.question.id);
		shortlist.push(option);
		if (shortlist.length === choiceLimit) break;
	}
	return shortlist;
}

export function relatedPracticeOptions(progress: ProgressMap, questionIds: readonly string[]) {
	const options: PracticeChoice[] = [];
	for (const id of questionIds) {
		if (progress[id]?.solved) continue;
		const placement = adaptiveExercise(id);
		if (!placement) continue;
		const skill = skillById(placement.skillId);
		const question = skill && findQuestion(id);
		if (!question || !skill) continue;
		const kind = placement.role === 'prerequisite' ? 'repair' : placement.role === 'check' ? 'check' : 'application';
		options.push(choice(question, skill, kind));
	}
	return distinct(options);
}

export function practiceOptions(progress: ProgressMap, submitted?: PracticeAttempt, now = new Date()): PracticeChoice[] {
	const prior = submitted ?? latestCodingAttempt(progress);
	const currentExercise = prior && adaptiveExercise(prior.questionId);
	const current = currentExercise && skillById(currentExercise.skillId);
	const evidence = skillEvidence(progress, now);
	const different = skills.filter(({ id }) => id !== current?.id);
	const checks = different.flatMap((skill) => evidence.get(skill.id)?.checks.length ? [] : choices(skill, 'check', progress));
	const interleaved = checks.filter((option, index) => checks.findIndex(({ skillId }) => option.skillId === skillId) === index);
	const transfers = [...different, ...(current ? [current] : [])]
		.flatMap((skill) => {
			const state = evidence.get(skill.id);
			const dueAt = state?.dueAt;
			if (dueAt === undefined || dueAt > now.getTime()) return [];
			return choices(skill, 'transfer', progress, prior?.questionId)
				.filter(({ question }) => {
					const technique = adaptiveExercise(question.id);
					return technique && eligibleTransfer(state, technique.context, now.getTime());
				}).slice(0, 3);
		});
	const transferSkills = new Set(transfers.map(({ skillId }) => skillId));
	const reviewApplications = different.flatMap((skill) => {
		const dueAt = evidence.get(skill.id)?.dueAt;
		if (dueAt === undefined || dueAt > now.getTime() || transferSkills.has(skill.id)) return [];
		const applications = exercisesForSkill(skill.id, 'application');
		const recentPass = applications.some(({ id }) => {
			const latest = progress[id]?.latest;
			return latest?.passed && now.getTime() - Date.parse(latest.recordedAt) < reviewIntervalMs;
		});
		if (recentPass) return [];
		const exercise = applications.find(({ id }) => !progress[id]) ?? applications.find(({ id }) => !progress[id]?.solved) ?? applications[0];
		return exercise ? [{ ...choice(exercise, skill, 'application'), reason: 'Revisit this technique in a practice problem.' }] : [];
	});

	if (current && prior) {
		if (!prior.passed || prior.assessment?.assistance === 'used') {
			const currentRepairs = repairs(current, progress, prior.questionId);
			const foundations = skills.filter((skill) => skill.track === 1 && skill.id !== current.id)
				.slice(0, 2).flatMap((skill) => choices(skill, 'repair', progress).slice(0, 2));
			return distinct([...currentRepairs.slice(0, 7), ...foundations, ...interleaved, ...transfers]);
		}
		if (prior.assessment?.mode === 'check' && prior.assessment.assistance === 'none') {
			const applications = choices(current, 'application', progress, prior.questionId);
			if (applications.length) return distinct(applications);
		}
		const lastCheck = evidence.get(current.id)?.checks.at(-1)?.attempt;
		if (currentExercise?.role === 'prerequisite' && (!lastCheck || unresolvedDifficulty(current.id, progress, lastCheck))) {
			const checksAfterRepair = focusedCheckAfterRepair(current, progress, prior.questionId);
			if (checksAfterRepair.length) return distinct(checksAfterRepair);
			const applications = choices(current, 'application', progress);
			if (applications.length) return distinct(applications);
		}
	}

	const mixedReviews = transfers.filter(({ skillId }) => skillId !== current?.id);
	if (mixedReviews.length) return distinct(mixedReviews);
	if (reviewApplications.length) return distinct(reviewApplications);
	// A review of the same skill may wait one more problem so the method is not telegraphed.
	const otherApplications = different.flatMap((skill) => choices(skill, 'application', progress).slice(0, 1));
	const ordinary = distinct([...interleaved, ...transfers, ...otherApplications,
		...(current ? choices(current, 'check', progress, prior?.questionId) : [])]);
	if (ordinary.length) return ordinary;
	const review = [...different, ...(current ? [current] : [])].flatMap((skill) =>
		exercisesForSkill(skill.id, 'application').filter(({ id }) => id !== prior?.questionId)
			.slice(0, 1).map((question) => choice(question, skill, 'application')));
	return distinct(review);
}

export function chooseNextExercise(
	progress: ProgressMap, recommendation: NextProblemRecommendation | null, submitted?: PracticeAttempt, now = new Date()
) {
	const prior = submitted ?? latestCodingAttempt(progress);
	const textDate = recommendation?.basedOnTextAt;
	const latestText = !submitted && textDate && (!prior || textDate > prior.recordedAt ||
		(textDate === prior.recordedAt && recommendation!.basedOnAttemptId >= prior.attemptId));
	const options = practiceOptions(progress, submitted, now);
	if (recommendation && (latestText || prior?.attemptId === recommendation.basedOnAttemptId)) {
		const suggested = options.find(({ question }) => question.id === recommendation.questionId) ??
			(latestText ? relatedPracticeOptions(progress, [recommendation.questionId])[0] : undefined);
		if (suggested) {
			return { ...suggested, reason: suggested.kind === 'transfer' ? suggested.reason : recommendation.reason };
		}
	}
	return options[0];
}
