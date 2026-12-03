import { eligibleTransfer, skillEvidence } from '#lib/progress/skill-progress.js';
import type { PracticeAttempt, ProgressMap } from '#lib/progress/model.ts';
import type { NextProblemRecommendation } from '#lib/progress/recommendations.svelte.ts';
import type { TextGrade } from '#lib/progress/text-completion.ts';
import { adaptiveExercise, exercisesForSkill, skillById, skills, type Skill } from './skills';
import { findQuestion, questionTrack } from './index';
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
	application: 'Try a new application.',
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

function unresolvedDifficulty(skillId: string, progress: ProgressMap) {
	const challenges = Object.fromEntries(Object.entries(progress).filter(([id]) => {
		const exercise = adaptiveExercise(id);
		return exercise?.skillId === skillId && exercise.role !== 'prerequisite';
	}));
	return latestCodingAttempt(challenges)?.passed === false;
}

function stageEvidence(progress: ProgressMap) {
	const accepted = new Map<Skill['track'], { passed: number; applied: boolean }>();
	let highest: Skill['track'] = 1;
	for (const [id, record] of Object.entries(progress)) {
		if (!record.solved || ![record.firstSolved, record.lastIndependent, record.latest, record.best]
			.some((attempt) => attempt?.passed && attempt.assessment?.assistance !== 'used')) continue;
		const exercise = adaptiveExercise(id);
		const skill = exercise && skillById(exercise.skillId);
		const question = !skill && findQuestion(id);
		const track = skill?.track ?? (question ? questionTrack(question) : undefined);
		if (!track) continue;
		const stage = accepted.get(track) ?? { passed: 0, applied: false };
		stage.passed++;
		stage.applied ||= exercise?.role === 'application' || exercise?.role === 'transfer';
		if (exercise?.role !== 'prerequisite' && track > highest) highest = track;
		accepted.set(track, stage);
	}
	return { accepted, highest };
}

function harderApplications(skill: Skill, progress: ProgressMap) {
	if (exercisesForSkill(skill.id, 'application').some(({ id, difficulty }) => difficulty === 'Stretch' && progress[id]?.solved)) return [];
	return choices(skill, 'application', progress).filter(({ question }) => question.difficulty === 'Stretch')
		.map((option) => ({ ...option, reason: 'Apply the idea in a harder problem.' }));
}

export function chooseExerciseForSkill(skillId: string, progress: ProgressMap, now = new Date()) {
	const skill = skillById(skillId);
	if (!skill) return undefined;
	const records = Object.fromEntries(Object.entries(progress).filter(([id]) => adaptiveExercise(id)?.skillId === skillId));
	const previous = latestCodingAttempt(records);
	if (previous && !previous.passed) {
		return repairs(skill, progress, previous.questionId)[0] ?? firstOption(skill, progress, previous.questionId);
	}
	const state = skillEvidence(records, now).get(skillId);
	const freshCheck = !state?.checks.length || unresolvedDifficulty(skill.id, records);
	const role = previous && adaptiveExercise(previous.questionId)?.role;
	const repaired = role === 'prerequisite';
	if (role === 'check' || role === 'application') {
		const applications = choices(skill, 'application', progress, previous.questionId);
		const next = role === 'application' ? harderApplications(skill, progress)[0] : applications[0];
		if (next) return next;
	}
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

function writtenNeedsRepair(verdict: TextGrade['verdict'] | undefined) {
	return verdict === 'partial' || verdict === 'incorrect';
}

function relatedPracticeOptions(progress: ProgressMap, questionIds: readonly string[], verdict?: TextGrade['verdict']) {
	const options: PracticeChoice[] = [];
	const allowRepair = writtenNeedsRepair(verdict);
	const floor = stageEvidence(progress).highest;
	for (const id of questionIds) {
		if (progress[id]?.solved) continue;
		const placement = adaptiveExercise(id);
		if (!placement) continue;
		const skill = skillById(placement.skillId);
		const question = skill && findQuestion(id);
		if (!question || !skill) continue;
		if (!allowRepair && (skill.track < floor || placement.role === 'prerequisite')) continue;
		const kind = placement.role === 'prerequisite' && allowRepair ? 'repair' : placement.role === 'check' ? 'check' : 'application';
		options.push(choice(question, skill, kind));
	}
	return distinct(options);
}

export function practiceOptions(progress: ProgressMap, submitted?: PracticeAttempt, now = new Date()): PracticeChoice[] {
	const prior = submitted ?? latestCodingAttempt(progress);
	const currentExercise = prior && adaptiveExercise(prior.questionId);
	const current = currentExercise && skillById(currentExercise.skillId);
	const currentQuestion = prior && findQuestion(prior.questionId);
	const evidence = skillEvidence(progress, now);
	const different = skills.filter(({ id }) => id !== current?.id);
	const interleaved = different.flatMap((skill) =>
		evidence.get(skill.id)?.checks.length ? [] : choices(skill, 'check', progress).slice(0, 1));
	const performance = stageEvidence(progress);
	const track = current?.track ?? (currentQuestion && questionTrack(currentQuestion)) ?? 1;
	const stage = performance.accepted.get(track);
	const comfortable = stage && stage.passed >= 3 && stage.applied;
	const passedStretch = prior?.passed && prior.assessment?.assistance !== 'used' &&
		currentQuestion?.difficulty === 'Stretch' && currentExercise?.role !== 'prerequisite';
	const nextTrack = track < 3 && (comfortable || passedStretch) ? track + 1 : track;
	const preferredTrack = Math.max(nextTrack, performance.highest);
	const advancingChecks = interleaved.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack);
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
		if (!prior.passed) {
			const currentRepairs = repairs(current, progress, prior.questionId);
			const foundations = skills.filter((skill) => skill.track === 1 && skill.id !== current.id)
				.slice(0, 2).flatMap((skill) => choices(skill, 'repair', progress).slice(0, 2));
			return distinct([...currentRepairs.slice(0, 7), ...foundations, ...interleaved, ...transfers]);
		}
		if (currentExercise?.role === 'check') {
			const stretch = comfortable ? harderApplications(current, progress) : [];
			if (stretch.length) return distinct([...stretch.slice(0, 4), ...advancingChecks]);
			const applications = choices(current, 'application', progress, prior.questionId);
			if (!comfortable && applications.length) return distinct(applications);
		}
		const lastCheck = evidence.get(current.id)?.checks.at(-1)?.attempt;
		if (currentExercise?.role === 'prerequisite' && ((!lastCheck && !comfortable) || unresolvedDifficulty(current.id, progress))) {
			const checksAfterRepair = focusedCheckAfterRepair(current, progress, prior.questionId);
			if (checksAfterRepair.length) return distinct(checksAfterRepair);
			const applications = choices(current, 'application', progress);
			if (applications.length) return distinct(applications);
		}
	}

	const mixedReviews = transfers.filter(({ skillId }) => skillId !== current?.id);
	if (mixedReviews.length) return distinct(mixedReviews);
	if (reviewApplications.length) return distinct(reviewApplications);
	if (prior?.passed && current && !passedStretch && (currentExercise?.role === 'application' || comfortable)) {
		const stretch = harderApplications(current, progress);
		if (stretch.length) return distinct([...stretch.slice(0, 4), ...(comfortable ? advancingChecks : [])]);
	}
	// A review of the same skill may wait one more problem so the method is not telegraphed.
	const otherApplications = different.flatMap((skill) => choices(skill, 'application', progress).slice(0, 1));
	const onLevel = [...advancingChecks, ...otherApplications.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack)];
	if (prior?.passed && onLevel.length) return distinct(onLevel);
	const ordinary = distinct([...interleaved, ...transfers, ...otherApplications,
		...(current ? choices(current, 'check', progress, prior?.questionId) : [])]);
	if (ordinary.length) return ordinary;
	const review = [...different, ...(current ? [current] : [])].flatMap((skill) =>
		exercisesForSkill(skill.id, 'application').filter(({ id }) => id !== prior?.questionId)
			.slice(0, 1).map((question) => choice(question, skill, 'application')));
	return distinct(review);
}

export function practiceOptionsForText(progress: ProgressMap, relatedIds: readonly string[], verdict?: TextGrade['verdict'], now = new Date()) {
	const forward = practiceOptions(progress, undefined, now).filter(({ kind }) => kind !== 'repair');
	const related = relatedPracticeOptions(progress, relatedIds, verdict);
	const forwardIds = new Set(forward.map(({ question }) => question.id));
	// Once coding has established a pace, a correct answer can refine that path without restarting it.
	const relevant = writtenNeedsRepair(verdict) || !Object.values(progress).some(({ solved }) => solved)
		? related : related.filter(({ question }) => forwardIds.has(question.id));
	return distinct([...relevant, ...forward]);
}

export function chooseNextExercise(
	progress: ProgressMap, recommendation: NextProblemRecommendation | null, submitted?: PracticeAttempt, now = new Date()
) {
	const prior = submitted ?? latestCodingAttempt(progress);
	const textDate = recommendation?.basedOnTextAt;
	const latestText = !submitted && textDate && (!prior || textDate > prior.recordedAt ||
		(textDate === prior.recordedAt && recommendation!.basedOnAttemptId >= prior.attemptId));
	const options = latestText && recommendation
		? practiceOptionsForText(progress, recommendation.relatedToText === false ? [] : [recommendation.questionId],
			recommendation.relatedToText ? recommendation.basedOnTextVerdict : undefined, now)
		: practiceOptions(progress, submitted, now);
	if (recommendation && (latestText || prior?.attemptId === recommendation.basedOnAttemptId)) {
		const suggested = options.find(({ question }) => question.id === recommendation.questionId);
		if (suggested) {
			const resultAccepted = latestText ? !writtenNeedsRepair(recommendation.basedOnTextVerdict) : prior?.passed;
			return { ...suggested, reason: suggested.kind === 'transfer' || resultAccepted ? suggested.reason : recommendation.reason };
		}
	}
	return options[0];
}
