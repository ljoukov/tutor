import { checkHistory, problemFamily, roundProgress } from '#lib/progress/round-one.js';
import { reservedExercise, reservedYears } from '#lib/papers/reserve.js';
import { skillEvidence } from '#lib/progress/skill-progress.js';
import { stepPath } from '#lib/progress/step-return.js';
import { addAttempt, earliestSolve, type PracticeAttempt, type ProgressMap, type QuestionProgress } from '#lib/progress/model.ts';
import type { NextProblemRecommendation, RecentDraft } from '#lib/progress/recommendations.svelte.ts';
import type { TextGrade } from '#lib/progress/text-completion.ts';
import { bankTopicId } from './bank-topics';
import { validCheckMode } from './check-mode';
import { codingDifficulty, codingDifficultyRating, difficulties } from './difficulty';
import { adaptiveExercise, exercisesForSkill, skillById, skills, type Skill } from './skills';
import { findQuestion, questionTrack, questions } from './index';
import { steppingStoneLinks } from './stepping-stones';
import { curriculumTopicHref } from './navigation';
import { practiceTopicsForQuestion, topicProblemHref } from './topic-practice';
import { curriculumVersion, isRoundCheck, roundTopics } from './round-one/index';
import { exampleTopics } from './round-one/examples';
import type { PracticeQuestion } from './types';
import { walkthroughs } from './walkthroughs';

export type PracticeChoiceKind = 'check' | 'repair' | 'application' | 'transfer';

export interface PracticeChoice {
	question: PracticeQuestion;
	topic?: { id: string; title: string };
	priority?: 'review' | 'return';
	alternativeOnly?: true;
	returnLabel?: 'Resume draft' | 'Return to problem';
	href: string;
	reason: string;
	kind: PracticeChoiceKind;
	skillId: string;
	introductory?: true;
	earlierCheck?: string;
	workedExampleHref?: string;
	targetRating?: number;
}

const topicById = new Map(roundTopics.map((topic) => [topic.id, topic]));
const choiceLimit = 16;
const reviewIntervalMs = 86_400_000;
// The other introductory tasks teach a new idea using ordinary Python building blocks.
const introductoryPrerequisites: Readonly<Record<string, readonly string[]>> = {
	'rank': ['integer-rules'],
	'bounded-counts': ['digits-and-symbols']
};
const reasons: Record<PracticeChoiceKind, string> = {
	check: 'Try this problem on your own.',
	repair: 'Try a related problem first.',
	application: 'Use what you practised in a new problem.',
	transfer: 'Solve a new problem without hints to show you can use the same skill again.'
};

function choice(question: PracticeQuestion, skill: Skill, kind: PracticeChoiceKind): PracticeChoice {
	const base = '/practice/' + encodeURIComponent(question.id);
	const blind = kind === 'check' || kind === 'transfer';
	const topic = blind ? undefined : practiceTopicsForQuestion(question.id)[0];
	const href = blind ? base + '?mode=' + kind : topic ? topicProblemHref(question.id, topic.id) : base;
	const workedExampleHref = kind === 'repair' && walkthroughs[skill.id] && exampleTopics[skill.id]
		? curriculumTopicHref(exampleTopics[skill.id]) + '#worked-example' : undefined;
	const reason = kind === 'check' && !isRoundCheck(question.id) ? 'Start with a short warm-up.' : reasons[kind];
	return { question, href, kind, skillId: skill.id, topic, reason, workedExampleHref };
}

function choices(skill: Skill, kind: PracticeChoiceKind, progress: ProgressMap, exclude?: string) {
	const role = kind === 'repair' ? 'prerequisite' : kind;
	return exercisesForSkill(skill.id, role)
		.filter(({ id }) => id !== exclude && suitableDifficulty(id, skill.id, progress) &&
			(kind === 'check' || kind === 'transfer' ? !progress[id] : !progress[id]?.solved) &&
			(kind !== 'check' || !seenVariant(id, progress)))
		.map((question) => choice(question, skill, kind));
}

// Even a failed attempt or a smaller exercise can reveal the method of a
// sibling problem. Use the same families as the progress replay.
const exercisesByFamily = new Map<string, string[]>();
for (const { id } of questions) {
	const family = problemFamily(id);
	exercisesByFamily.set(family, [...(exercisesByFamily.get(family) ?? []), id]);
}

function seenVariant(id: string, progress: ProgressMap) {
	return exercisesByFamily.get(problemFamily(id))?.some(other => other !== id && progress[other]);
}

function attemptsByRecency(progress: ProgressMap) {
	return Object.values(progress).map((record) => record.latest)
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId));
}

export function latestCodingAttempt(progress: ProgressMap) {
	return attemptsByRecency(progress)[0];
}

export function repairLabel(currentId: string, candidateId: string) {
	const current = codingDifficultyRating(currentId);
	const candidate = codingDifficultyRating(candidateId);
	return current && candidate && candidate.score < current.score ? 'Try a smaller problem' : 'Try a related problem';
}

function repairChoices(skill: Skill, progress: ProgressMap, current: string): PracticeChoice[] {
	const target = codingDifficultyRating(current);
	if (!target) return [];
	const noHarder = (id: string) => {
		const rating = codingDifficultyRating(id);
		return rating && rating.score <= target.score && difficulties.indexOf(rating.difficulty) <= difficulties.indexOf(target.difficulty);
	};
	// An authored step may teach the relevant operation in a different topic.
	// Keep independent checks and transfers in reserve.
	const linked: PracticeChoice[] = [];
	const reserved = reservedYears(progress);
	for (const [id, reason] of steppingStoneLinks.get(current) ?? []) {
		const role = adaptiveExercise(id)?.role;
		if (reservedExercise(id, reserved) || role === 'check' || role === 'transfer' || progress[id]?.solved || !noHarder(id)) continue;
		const topic = bankTopicId(id);
		const source = topic && skillById(topic);
		const question = findQuestion(id);
		if (!source || !question || !suitableDifficulty(id, source.id, progress)) continue;
		if (source.id !== skill.id && !canIntroduce(source.id, topicAttempts(progress))) continue;
		linked.push({ ...choice(question, source, 'repair'), reason });
	}
	if (linked.length) {
		const first = linked.findIndex(({ question }) => question.adaptive?.repairFor?.includes(current));
		if (first > 0) linked.unshift(...linked.splice(first, 1));
		return linked;
	}
	const placement = adaptiveExercise(current);
	if (!placement || placement.role === 'prerequisite') return [];
	const smaller = choices(skill, 'repair', progress, current).filter(({ question }) => noHarder(question.id) && !reservedExercise(question.id, reserved))
		.map((candidate) => ({ ...candidate, reason: repairLabel(current, candidate.question.id) + ' first.' }));
	const easy = smaller.filter(isEasy);
	const available = easy.length ? easy : smaller;
	const best = available.find(({ question }) => !progress[question.id]) ?? available[0];
	return best ? [best] : [];
}

function repairChoice(skill: Skill, progress: ProgressMap, current: string) {
	return repairChoices(skill, progress, current)[0];
}

// The workbench and Ask share the same first choice. Ask may pick a different
// authored step when the student's question pinpoints a particular obstacle.
export function practiceSteps(id: string, progress: ProgressMap) {
	const topic = bankTopicId(id);
	const skill = topic && skillById(topic);
	if (!skill || progress[id]?.solved) return [];
	return repairChoices(skill, progress, id).flatMap(({ question, reason }) => {
		const role = adaptiveExercise(question.id)?.role;
		if (role === 'check' || role === 'transfer' || progress[question.id]?.solved) return [];
		return [{ id: question.id, title: question.title,
			reason: steppingStoneLinks.get(id)?.some(([step]) => step === question.id) ? reason : question.skill }];
	});
}

export function smallerExercise(id: string, progress: ProgressMap) {
	if (progress[id]?.solved) return;
	const topic = bankTopicId(id);
	const skill = topic && skillById(topic);
	return skill ? repairChoice(skill, progress, id)?.question : undefined;
}

function firstOption(skill: Skill, progress: ProgressMap, exclude?: string) {
	const checks = choices(skill, 'check', progress, exclude);
	if (exclude) checks.sort(byRating);
	return checks[0] ?? choices(skill, 'application', progress, exclude)[0];
}

function byRating(a: PracticeChoice, b: PracticeChoice) {
	return (codingDifficultyRating(a.question.id)?.score ?? Infinity) - (codingDifficultyRating(b.question.id)?.score ?? Infinity);
}

function focusedCheckAfterRepair(skill: Skill, progress: ProgressMap, current: string) {
	const fresh = choices(skill, 'check', progress, current);
	if (fresh.length) return fresh.sort(byRating);
	return exercisesForSkill(skill.id, 'check').filter(({ id }) => {
		const record = progress[id];
		return id !== current && suitableDifficulty(id, skill.id, progress) && record && !record.solved && record.latest.assessment?.mode === 'check' &&
			record.latest.assessment.assistance === 'none' && record.best.assessment?.assistance !== 'used';
	}).map((question) => ({ ...choice(question, skill, 'check'), reason: 'Try this short problem again.' }));
}

// Only infer a return to an unfinished problem when its linked step was the
// next problem attempted and the learner has just solved that step for the first time.
function afterSteppingStone(progress: ProgressMap, step: PracticeAttempt | undefined, previous: PracticeAttempt | undefined) {
	if (!step?.passed || step.assessment || !previous || previous.passed || progress[previous.questionId].solved) return;
	if (firstPass(progress[step.questionId])?.attemptId !== step.attemptId) return;
	const gap = Date.parse(step.recordedAt) - Date.parse(previous.recordedAt);
	if (gap <= 0 || gap > 7 * reviewIntervalMs) return;
	return linkedFollowup(progress, step.questionId, previous.questionId, !!previous.assessment);
}

function linkedFollowup(progress: ProgressMap, stepId: string, parentId: string, assessment: boolean): PracticeChoice | undefined {
	const topic = bankTopicId(parentId);
	const skill = topic && skillById(topic);
	if (!skill) return;
	if (!steppingStoneLinks.get(parentId)?.some(([id]) => id === stepId)) {
		// The support button can also recommend a prerequisite when all direct
		// links are checks. Reconstruct that choice before the new solve.
		if (assessment || bankTopicId(stepId) !== skill.id) return;
		const before = { ...progress };
		delete before[stepId];
		if (repairChoice(skill, before, parentId)?.question.id !== stepId) return;
	}
	// Keep the original draft for ordinary practice. An assessment needs fresh
	// evidence in its own skill, even if the step belonged to a different one.
	if (assessment) return focusedCheckAfterRepair(skill, progress, stepId)[0];
	const question = findQuestion(parentId);
	if (!question || !suitableDifficulty(question.id, skill.id, progress)) return;
	return { ...choice(question, skill, 'application'), priority: 'return' as const, reason: 'You finished the smaller problem. Continue your draft.' };
}

// A learner can choose a smaller problem before submitting anything. Only a
// first practice solve on that path can take precedence over the usual picks.
export function stepReturn(account: string | null | undefined, progress: ProgressMap, now: Date,
	submitted?: PracticeAttempt, writtenAt?: string): PracticeChoice | undefined {
	if (!account) return;
	const step = latestCodingAttempt(progress);
	if (!step?.passed || step.assessment || (submitted && submitted.attemptId !== step.attemptId) ||
		firstPass(progress[step.questionId])?.attemptId !== step.attemptId) return;
	const path = stepPath(account, step.questionId);
	if (!path || Date.parse(step.recordedAt) < path.at || now.getTime() - path.at > 7 * reviewIntervalMs ||
		(writtenAt && Date.parse(writtenAt) >= path.at)) return;
	const parent = progress[path.parentId];
	if (parent?.solved || parent?.latest.assessment || reservedExercise(path.parentId, reservedYears(progress))) return;
	for (const { latest } of Object.values(progress)) {
		if (latest.attemptId === step.attemptId || Date.parse(latest.recordedAt) < path.at) continue;
		// Permit only completed nested steps between this detour and the solve.
		const child = path.descendants.find(item => item.stepId === latest.questionId);
		if (!child || !latest.passed || latest.assessment || Date.parse(latest.recordedAt) < child.at) return;
	}
	const followup = linkedFollowup(progress, step.questionId, path.parentId, false);
	if (!followup) return;
	return { ...followup, returnLabel: path.hasDraft ? 'Resume draft' : 'Return to problem',
		reason: path.hasDraft ? followup.reason : 'You finished the smaller problem. Pick up where you left off.' };
}

function unresolvedDifficulty(skillId: string, progress: ProgressMap) {
	const challenges = Object.fromEntries(Object.entries(progress).filter(([id]) => {
		const exercise = adaptiveExercise(id);
		return exercise?.skillId === skillId && exercise.role !== 'prerequisite';
	}));
	return latestCodingAttempt(challenges)?.passed === false;
}

function firstPass(record: QuestionProgress) {
	if (!record.solved) return;
	// Replaying a previously solved task cannot turn an assisted solve into a fresh independent pass.
	return record.firstSolved ?? earliestSolve(record.best, record.latest, record.firstIndependent, record.lastIndependent);
}

function acceptedWithoutRecordedHelp(record: QuestionProgress) {
	const first = firstPass(record);
	return first && first.assessment?.assistance !== 'used';
}

function suitableDifficulty(id: string, skillId: string, progress: ProgressMap) {
	if (codingDifficulty(id) !== 'Hard') return true;
	const medium = Object.entries(progress).filter(([id, record]) => bankTopicId(id) === skillId &&
		codingDifficulty(id) === 'Medium' && acceptedWithoutRecordedHelp(record));
	return medium.length >= 2 || medium.length === 1 && checkHistory(progress, new Date()).independent.has(medium[0][0]);
}

function stageEvidence(progress: ProgressMap) {
	const accepted = new Map<Skill['track'], { passed: number; applied: boolean }>();
	let highest: Skill['track'] = 1;
	for (const [id, record] of Object.entries(progress)) {
		if (!acceptedWithoutRecordedHelp(record)) continue;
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

function advancedApplications(skill: Skill, progress: ProgressMap) {
	return choices(skill, 'application', progress).filter(({ question }) => codingDifficulty(question.id) !== 'Easy')
		.sort((a, b) => Number(codingDifficulty(a.question.id) === 'Hard') - Number(codingDifficulty(b.question.id) === 'Hard'));
}

export function chooseExerciseForSkill(skillId: string, progress: ProgressMap, now = new Date()) {
	const skill = skillById(skillId);
	if (!skill) return undefined;
	const [latest, before] = attemptsByRecency(progress);
	const followup = afterSteppingStone(progress, latest, before);
	if (followup?.skillId === skillId) return followup;
	const records = Object.fromEntries(Object.entries(progress).filter(([id]) => bankTopicId(id) === skillId));
	const previous = latestCodingAttempt(records);
	const role = previous && adaptiveExercise(previous.questionId)?.role;
	if (previous && !previous.passed) {
		const repair = repairChoice(skill, progress, previous.questionId);
		if (repair || role !== 'prerequisite') return repair ?? firstOption(skill, progress, previous.questionId);
	}
	if (!(role === 'prerequisite' && unresolvedDifficulty(skill.id, progress))) {
		const next = ratedOptions(progress, topicAttempts(progress), checkHistory(progress, now).independent, latest)
			.find((option) => option.skillId === skillId);
		if (next) return next;
	}
	const state = skillEvidence(records, now).get(skillId);
	const freshCheck = !state?.checks.length || unresolvedDifficulty(skill.id, records);
	const repaired = role === 'prerequisite';
	if (role === 'check' || role === 'application') {
		const applications = choices(skill, 'application', progress, previous.questionId);
		const next = role === 'application' ? advancedApplications(skill, progress)[0] : applications[0];
		if (next) return next;
	}
	const remaining = freshCheck && repaired
		? focusedCheckAfterRepair(skill, progress, previous.questionId)
		: choices(skill, freshCheck ? 'check' : 'application', progress);
	const review = exercisesForSkill(skill.id, 'application').find(({ id }) => suitableDifficulty(id, skill.id, progress))
		?? exercisesForSkill(skill.id, 'prerequisite').find(({ id }) => suitableDifficulty(id, skill.id, progress));
	return remaining[0] ?? firstOption(skill, progress) ?? (review && choice(review, skill, 'application'));
}

function distinct(options: PracticeChoice[]) {
	const seen = new Set<string>();
	const checks = new Set<string>();
	const shortlist: PracticeChoice[] = [];
	for (const option of options) {
		if (seen.has(option.question.id)) continue;
		const key = option.kind === 'check' || option.kind === 'transfer' ? problemFamily(option.question.id) : null;
		if (key) {
			if (checks.has(key)) continue;
			checks.add(key);
		}
		seen.add(option.question.id);
		shortlist.push(option);
		if (shortlist.length === choiceLimit) break;
	}
	return shortlist;
}

function withAlternativeChoices(priority: PracticeChoice[], progress: ProgressMap, forward: () => PracticeChoice[]) {
	const options = distinct(priority);
	const count = options.filter(({ question }, index) => index === 0 || !progress[question.id]?.solved).length;
	if (!count || count >= 3) return options;
	const included = new Set(options.map(({ question }) => question.id));
	const alternatives = distinct(forward()).filter(({ question }) => !included.has(question.id) && !progress[question.id]?.solved);
	return [...options, ...alternatives.slice(0, Math.min(3 - count, choiceLimit - options.length))];
}

function isEasy({ question }: PracticeChoice) {
	return codingDifficulty(question.id) === 'Easy';
}

function isWithinIntroductoryLevel({ question }: PracticeChoice) {
	const difficulty = codingDifficulty(question.id);
	return difficulty === 'Easy' || difficulty === 'Medium';
}

function topicAttempts(progress: ProgressMap) {
	const attempted = new Map<string, QuestionProgress[]>();
	for (const [id, record] of Object.entries(progress)) {
		const topic = bankTopicId(id);
		if (!topic) continue;
		const previous = attempted.get(topic) ?? [];
		previous.push(record);
		attempted.set(topic, previous);
	}
	return attempted;
}

function outstandingCheck(records: QuestionProgress[]) {
	const failed = records.map(({ latest }) => latest)
		.filter(({ passed, assessment }) => !passed && assessment?.mode === 'check' && assessment.assistance === 'none')
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
	if (!failed || records.some(({ lastIndependent, latest, best }) => [lastIndependent, latest, best].some((attempt) =>
		attempt?.passed && attempt.assessment?.assistance === 'none' && attempt.recordedAt > failed.recordedAt))) return undefined;
	return failed;
}

function ratedOptions(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, independent: ReadonlySet<string>, prior?: PracticeAttempt) {
	const levels = new Map<string, number>();
	const independentProblems = new Set<string>();
	for (const id of independent) {
		if (adaptiveExercise(id)?.role === 'prerequisite') continue;
		const topic = bankTopicId(id);
		const score = codingDifficultyRating(id)?.score;
		if (!topic || score === undefined) continue;
		independentProblems.add(problemFamily(id));
		levels.set(topic, Math.max(levels.get(topic) ?? 0, score));
	}
	const [strongest] = [...levels].sort((a, b) => b[1] - a[1]);
	const broadEvidence = levels.size >= 2 && independentProblems.size >= 3;
	if (!strongest || (strongest[1] < 1300 && (!broadEvidence || strongest[1] < 900))) return [];

	// A strong solution can raise the starting point elsewhere. Larger jumps
	// require independent work in the topic where they will be used.
	const baseline = Math.max(1000, Math.min(1300, strongest[1] - 200));
	const current = prior && bankTopicId(prior.questionId);
	const currentScore = prior && codingDifficultyRating(prior.questionId)?.score;
	const focus = prior?.passed && currentScore && currentScore >= baseline - 100 &&
		independent.has(prior.questionId) ? current : strongest[0];

	const perTopic = skills.flatMap((skill) => {
		if ((!prior?.passed && current === skill.id) || !canIntroduce(skill.id, attempted) ||
			outstandingCheck(attempted.get(skill.id) ?? [])) return [];
		const level = levels.get(skill.id);
		const target = Math.min(2000, Math.max(baseline, (level ?? 0) + 100));
		const ceiling = Math.min(2000, Math.max(baseline, (level ?? 0) + 200));
		const options = exercisesForSkill(skill.id).flatMap((question) => {
			const role = adaptiveExercise(question.id)?.role;
			const score = codingDifficultyRating(question.id)?.score;
			if (progress[question.id] || !score || score > ceiling || score < target - 200 ||
				(role !== 'check' && role !== 'application') || (role === 'check' && seenVariant(question.id, progress))) return [];
			if (score < baseline - 100 || (score >= 1500 && (level ?? 0) < score - 200)) return [];
			return [{ ...choice(question, skill, role), targetRating: target, score,
				reason: level && score > level ? 'Try a step up in this topic.' : 'Try a problem near your current practice level.' }];
		}).sort((a, b) => Math.abs(a.score - target) - Math.abs(b.score - target) ||
			Number(a.kind !== 'check') - Number(b.kind !== 'check'));
		return options.length ? [options] : [];
	}).sort(([a], [b]) => Number(b.skillId === focus && b.score >= b.targetRating) -
		Number(a.skillId === focus && a.score >= a.targetRating) ||
		Math.abs(a.score - a.targetRating) - Math.abs(b.score - b.targetRating) ||
		Number(a.kind !== 'check') - Number(b.kind !== 'check') ||
		Number(attempted.has(a.skillId)) - Number(attempted.has(b.skillId)));
	// Cover useful alternatives before filling the shortlist with another
	// problem on the same topic.
	const ranked: PracticeChoice[] = [...perTopic.map(([first]) => first), ...perTopic.flatMap((options) => options.slice(1, 2))];
	return ranked;
}

function canIntroduce(skillId: string, attempted: ReturnType<typeof topicAttempts>) {
	return (introductoryPrerequisites[skillId] ?? []).every((id) => !outstandingCheck(attempted.get(id) ?? []));
}

function earlierFoundation(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, current: string, now: Date) {
	const prior = [...attempted].flatMap(([id, records]) => {
		if (id === bankTopicId(current)) return [];
		const failed = outstandingCheck(records);
		if (!failed || codingDifficulty(failed.questionId) !== 'Easy') return [];
		const age = now.getTime() - Date.parse(failed.recordedAt);
		return age >= 0 && age <= 7 * reviewIntervalMs ? [{ id, failed }] : [];
	}).sort((a, b) => b.failed.recordedAt.localeCompare(a.failed.recordedAt));
	for (const { id, failed } of prior) {
		const skill = skillById(id);
		const question = findQuestion(failed.questionId);
		if (!skill || !question) continue;
		const authored = exercisesForSkill(skill.id, 'prerequisite').find(({ id, adaptive }) =>
			codingDifficulty(id) === 'Easy' && adaptive?.repairFor?.includes(failed.questionId));
		const context = adaptiveExercise(question.id)?.context;
		const check = choices(skill, 'check', progress).find((option) => isEasy(option) &&
			(authored || adaptiveExercise(option.question.id)?.context === context));
		const next = authored && !progress[authored.id] ? choice(authored, skill, 'repair') : check ?? choice(question, skill, 'check');
		const reason = next.question.id === question.id ? 'Retry an earlier foundational check.' : 'Revisit an earlier check with a short related problem.';
		return { ...next, earlierCheck: failed.questionId, reason };
	}
	return undefined;
}

function shortIntroductions(skill: Skill, progress: ProgressMap) {
	return exercisesForSkill(skill.id, 'prerequisite').filter(({ id }) => !progress[id] && codingDifficulty(id) === 'Easy')
		.map((entry) => ({ ...choice(entry, skill, 'application'), reason: 'Try a short introduction to this topic.' }));
}

function introductoryOptions(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, current?: Skill) {
	const unvisited = skills.flatMap((skill) => {
		if (attempted.has(skill.id) || !canIntroduce(skill.id, attempted)) return [];
		const check = choices(skill, 'check', progress).find(isEasy);
		if (check) return [{ ...check, reason: isRoundCheck(check.question.id)
			? 'Try a new topic on your own.' : check.reason }];
		// These topics start with a small prerequisite exercise before a harder check.
		return shortIntroductions(skill, progress).slice(0, 1);
	});
	if (!unvisited.length) return [];

	const track = (option: PracticeChoice) => skillById(option.skillId)!.track;
	const started = new Map<Skill['track'], number>();
	for (const skill of skills) {
		if (attempted.has(skill.id)) started.set(skill.track, (started.get(skill.track) ?? 0) + 1);
	}
	const tracks = [...new Set(unvisited.map(track))].sort((a, b) => (started.get(a) ?? 0) - (started.get(b) ?? 0) || a - b);
	const openings = tracks.flatMap((number) => unvisited.filter((option) => track(option) === number));

	if (current && attempted.get(current.id)?.length === 1 && canIntroduce(current.id, attempted)) {
		const followups = [...choices(current, 'application', progress), ...choices(current, 'check', progress), ...shortIntroductions(current, progress)]
			.filter((option) => !progress[option.question.id] && isEasy(option));
		if (followups.length) return [...followups, ...openings.slice(0, Math.max(0, 3 - followups.length))];
	}

	const preferred = openings.filter((option) => track(option) === tracks[0]);
	return preferred.length >= 3 ? preferred : openings.slice(0, 3);
}

function introductoryChoices(options: PracticeChoice[]) {
	return options.map((option) => ({ ...option, introductory: true as const }));
}

function revisitFoundations(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, performance: ReturnType<typeof stageEvidence>) {
	return skills.flatMap((skill) => {
		if (performance.accepted.has(skill.track) || !canIntroduce(skill.id, attempted)) return [];
		const fresh = [...choices(skill, 'check', progress), ...shortIntroductions(skill, progress)].find(isEasy);
		if (fresh) return [fresh];
		const retry = exercisesForSkill(skill.id, 'check').find(({ id }) => codingDifficulty(id) === 'Easy');
		return retry ? [{ ...choice(retry, skill, 'check'), reason: 'Try a short foundational check again.' }] : [];
	});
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
		if (!placement || (placement.role === 'check' && seenVariant(id, progress))) continue;
		const skill = skillById(placement.skillId);
		const question = skill && findQuestion(id);
		if (!question || !skill || !suitableDifficulty(id, skill.id, progress)) continue;
		if (!allowRepair && (skill.track < floor || placement.role === 'prerequisite')) continue;
		const kind = placement.role === 'prerequisite' && allowRepair ? 'repair' : placement.role === 'check' ? 'check' : 'application';
		options.push(choice(question, skill, kind));
	}
	return distinct(options);
}

function pacedOptions(progress: ProgressMap, submitted: PracticeAttempt | undefined, now: Date, independent: ReadonlySet<string>): PracticeChoice[] {
	const [latest, before] = attemptsByRecency(progress);
	const prior = submitted ?? latest;
	const followup = prior?.attemptId === latest?.attemptId ? afterSteppingStone(progress, prior, before) : undefined;
	const currentExercise = prior && adaptiveExercise(prior.questionId);
	const currentTopic = prior && bankTopicId(prior.questionId);
	const current = currentTopic ? skillById(currentTopic) : undefined;
	const currentQuestion = prior && findQuestion(prior.questionId);
	const attempted = topicAttempts(progress);
	const evidence = skillEvidence(progress, now);
	const different = skills.filter(({ id }) => id !== current?.id && (attempted.has(id) || canIntroduce(id, attempted)));
	const interleaved = different.flatMap((skill) => {
		if (evidence.get(skill.id)?.checks.length) return [];
		const checks = choices(skill, 'check', progress);
		const tried = attempted.get(skill.id)?.some(acceptedWithoutRecordedHelp);
		const check = (tried && checks.find(({ question }) => codingDifficulty(question.id) === 'Medium')) || checks[0];
		return check ? [check] : [];
	});
	const performance = stageEvidence(progress);
	const track = current?.track ?? (currentQuestion && questionTrack(currentQuestion)) ?? 1;
	const stage = performance.accepted.get(track);
	const comfortable = stage && stage.passed >= 3 && stage.applied;
	const passedHard = prior?.passed && prior.assessment?.assistance !== 'used' &&
		codingDifficulty(prior.questionId) === 'Hard' && currentExercise?.role !== 'prerequisite';
	const nextTrack = track < 3 && (comfortable || passedHard) ? track + 1 : track;
	const preferredTrack = Math.max(nextTrack, performance.highest);
	const advancingChecks = interleaved.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack);

	const easyPass = prior?.passed && codingDifficulty(prior.questionId) === 'Easy';
	const introductory = introductoryOptions(progress, attempted, easyPass ? current : undefined);
	const repair = current && prior && !prior.passed ? repairChoice(current, progress, prior.questionId) : undefined;
	const otherApplications = () => different.flatMap((skill) => choices(skill, 'application', progress).slice(0, 1));
	const withForwardChoices = (priority: PracticeChoice[]) => withAlternativeChoices(priority, progress,
		() => [...advancingChecks, ...interleaved, ...otherApplications()]);
	const rated = ratedOptions(progress, attempted, independent, prior);
	const introductoryPhase = introductory.length > 0 || performance.accepted.size < 3;
	if (followup && (rated.length || !introductoryPhase)) return withForwardChoices([followup, ...rated]);
	if (rated.length) {
		if (current && prior && currentExercise?.role === 'prerequisite' && unresolvedDifficulty(current.id, progress)) {
			const check = focusedCheckAfterRepair(current, progress, prior.questionId)[0];
			if (check) return withForwardChoices([check, ...rated]);
		}
		const earlier = prior?.passed ? earlierFoundation(progress, attempted, prior.questionId, now) : undefined;
		return withForwardChoices([...(repair ? [repair] : []), rated[0], ...(earlier ? [earlier] : []), ...rated.slice(1)]);
	}
	if (introductoryPhase) {
		const foundations = introductory.length ? introductory : revisitFoundations(progress, attempted, performance);
		const withFoundations = (priority: PracticeChoice[]) => withAlternativeChoices(priority, progress, () =>
			introductoryChoices(different.flatMap((skill) => {
				const fresh = attempted.has(skill.id) ? choices(skill, 'application', progress) : [
					...choices(skill, 'check', progress), ...shortIntroductions(skill, progress)
				];
				return fresh.filter(isEasy).slice(0, 1);
			})));
		if (followup && isWithinIntroductoryLevel(followup)) return withFoundations(introductoryChoices([followup, ...foundations]));
		if (current && prior && !prior.passed) {
			const next = foundations.filter(({ skillId }) => skillId !== current.id);
			if (repair && isWithinIntroductoryLevel(repair)) next.unshift(repair);
			return withFoundations(introductoryChoices(next));
		}
		if (current && prior && currentExercise?.role === 'prerequisite' && unresolvedDifficulty(current.id, progress)) {
			const checks = focusedCheckAfterRepair(current, progress, prior.questionId).filter(isWithinIntroductoryLevel);
			const easy = checks.filter(isEasy);
			const followups = easy.length ? easy : checks.length ? checks : shortIntroductions(current, progress);
			if (followups.length) return withFoundations(introductoryChoices(followups));
		}
		const next = introductoryChoices(foundations);
		const earlier = prior?.passed ? earlierFoundation(progress, attempted, prior.questionId, now) : undefined;
		if (earlier && next.length) {
			return withFoundations([next[0], { ...earlier, introductory: true }, ...next.slice(1)]);
		}
		return withFoundations(next);
	}

	if (current && prior) {
		if (!prior.passed) {
			return withForwardChoices([...(repair ? [repair] : []), ...interleaved]);
		}
		if (currentExercise?.role === 'check') {
			const applicationsOnLevel = comfortable ? advancedApplications(current, progress) : [];
			if (applicationsOnLevel.length) return withForwardChoices([...applicationsOnLevel.slice(0, 4), ...advancingChecks]);
			const applications = choices(current, 'application', progress, prior.questionId);
			if (!comfortable && applications.length) return withForwardChoices(applications);
		}
		const lastCheck = evidence.get(current.id)?.checks.at(-1)?.attempt;
		if (currentExercise?.role === 'prerequisite' && ((!lastCheck && !comfortable) || unresolvedDifficulty(current.id, progress))) {
			const checksAfterRepair = focusedCheckAfterRepair(current, progress, prior.questionId);
			if (checksAfterRepair.length) return withForwardChoices(checksAfterRepair);
			const applications = choices(current, 'application', progress);
			if (applications.length) return withForwardChoices(applications);
		}
	}

	if (prior?.passed && current && !passedHard && (currentExercise?.role === 'application' || comfortable)) {
		const applications = advancedApplications(current, progress);
		if (applications.length) return withForwardChoices([...applications.slice(0, 4), ...(comfortable ? advancingChecks : [])]);
	}
	// A review of the same skill may wait one more problem so the method is not telegraphed.
	const applications = otherApplications();
	const onLevel = [...advancingChecks, ...applications.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack)];
	if (prior?.passed && onLevel.length) return withForwardChoices(onLevel);
	const ordinary = distinct([...interleaved, ...applications,
		...(current ? choices(current, 'check', progress, prior?.questionId) : [])]);
	if (ordinary.length) return ordinary;
	const review = [...different, ...(current ? [current] : [])].flatMap((skill) =>
		exercisesForSkill(skill.id, 'application').filter(({ id }) => id !== prior?.questionId && suitableDifficulty(id, skill.id, progress))
			.slice(0, 1).map((question) => choice(question, skill, 'application')));
	return distinct(review);
}

// The existing exercise sequence sets a difficulty band and supplies small steps.
// Only the Round One evidence for the specific technique can schedule a transfer.
export function practiceOptions(progress: ProgressMap, submitted?: PracticeAttempt, now = new Date()): PracticeChoice[] {
	if (submitted && !progress[submitted.questionId]) {
		progress = { ...progress, [submitted.questionId]: addAttempt(undefined, submitted) };
	}
	const reserved = reservedYears(progress);
	const { independent } = checkHistory(progress, now);
	const paced = pacedOptions(progress, submitted, now, independent).filter(({ question, kind }) =>
		!reservedExercise(question.id, reserved) &&
		(kind !== 'check' || progress[question.id] || !seenVariant(question.id, progress)));
	if (paced.length < 3) {
		const attempted = topicAttempts(progress);
		const extra = skills.flatMap(skill => canIntroduce(skill.id, attempted)
			? [...choices(skill, 'check', progress), ...choices(skill, 'application', progress)] : [])
			.filter(option => !reservedExercise(option.question.id, reserved) && (!paced[0]?.introductory || isEasy(option)));
		paced.push(...distinct(extra).filter(option => paced.every(existing => existing.question.id !== option.question.id))
			.slice(0, 3 - paced.length));
	}
	const prior = submitted ?? latestCodingAttempt(progress);
	if (!prior?.passed || paced[0]?.priority === 'return' || paced[0]?.kind === 'repair' ||
		(adaptiveExercise(prior.questionId)?.role === 'prerequisite' && paced[0]?.skillId === bankTopicId(prior.questionId))) return paced;

	const intro = paced[0]?.introductory;
	// A topic can be absent from the bounded shortlist. Its review still has
	// to compete with the level demonstrated elsewhere, even after a long gap.
	const strongest = Math.max(0, ...Array.from(independent, id => codingDifficultyRating(id)?.score ?? 0));
	const baseline = paced[0]?.targetRating ? Math.min(1300, Math.max(1000, strongest - 200)) : 0;
	const attempted = topicAttempts(progress);
	const evidence = roundProgress(progress, now);
	const started = new Set(evidence.topics.filter(topic => topic.practised).map(topic => topic.id));
	const checks = evidence.topics.flatMap((topic) => {
		const definition = topicById.get(topic.id);
		if (!definition || (!started.has(topic.id) && definition.prerequisites.some(id => !started.has(id)))) return [];
		return topic.techniques.flatMap((technique) => {
			const id = technique.nextCheck;
			if (!id || progress[id] || !isRoundCheck(id) || reservedExercise(id, reserved) || seenVariant(id, progress)) return [];
			const transfer = technique.stage === 'solo' || technique.stage === 'transfer';
			if (!transfer && (technique.stage !== 'practised' || intro)) return [];
			const grouping = bankTopicId(id);
			const skill = grouping && skillById(grouping);
			const question = findQuestion(id);
			const rating = codingDifficultyRating(id);
			if (!skill || !question || !rating || !canIntroduce(skill.id, attempted) || !suitableDifficulty(id, skill.id, progress)) return [];
			if (intro && rating.difficulty !== 'Easy' && (!transfer || rating.score > 1100)) return [];
			const recent = attempted.get(skill.id) ?? [];
			const level = Math.max(800, ...recent.filter(record => independent.has(record.latest.questionId))
				.map(record => codingDifficultyRating(record.latest.questionId)?.score ?? 0));
			const targetRating = Math.min(2000, Math.max(baseline, level + 100, paced.find(option => option.skillId === skill.id)?.targetRating ?? 1000));
			if (rating.score > targetRating + 100 || (!transfer && rating.score < Math.max(baseline - 100, targetRating - 200))) return [];
			const priority = technique.reviewDue ? 0 : transfer ? 1 : 2;
			const previous = technique.evidence.findLast(item => item.kind === 'check' || item.kind === 'transfer');
			const days = previous && Math.floor((now.getTime() - Date.parse(previous.at)) / reviewIntervalMs);
			const option: PracticeChoice = {
				...choice(question, skill, transfer ? 'transfer' : 'check'), targetRating,
				...(intro && { introductory: true }),
				...(transfer && technique.reviewDue && rating.score >= Math.max(baseline, targetRating - 100) &&
					prior.assessment?.mode !== 'transfer' && { priority: 'review' }),
				reason: days && days >= 7 ? `You solved a similar problem on your own ${days} days ago.`
					: transfer ? reasons.transfer : 'You’ve practised this idea. Try it on your own.'
			};
			return [{ option, priority, recent: definition.recent, distance: Math.abs(rating.score - targetRating) }];
		});
	}).sort((a, b) => a.priority - b.priority || a.distance - b.distance || (b.option.targetRating ?? 0) - (a.option.targetRating ?? 0) || b.recent - a.recent);
	const reviews = checks.filter(({ option }) => option.kind === 'transfer').map(({ option }) => option);
	const fresh = checks.filter(({ option }) => option.kind === 'check').map(({ option }) => option);
	// A different context becomes available after a day. It needn't displace
	// new work every day. Reserve one slot for retrieval and one for a step up.
	const review = reviews.find(option => option.priority) ?? reviews[0];
	const lead = review && (!baseline || review.priority);
	const ordered = distinct([
		...(lead ? [review] : []), ...paced.slice(0, 1), ...fresh.slice(0, 1),
		...(!lead && review ? [review] : []), ...paced.slice(1), ...fresh.slice(1, 3)
	]);
	if (!baseline) return ordered;
	const core = ordered.filter(option => (codingDifficultyRating(option.question.id)?.score ?? 0) >= baseline &&
		(option.kind !== 'transfer' || option.priority));
	if (!core.length) return ordered;
	const alternatives = ordered.filter(option => !core.includes(option)).map(option => ({ ...option, alternativeOnly: true as const }));
	return [...core.slice(0, 2), ...alternatives.slice(0, 1), ...core.slice(2), ...alternatives.slice(1)];
}

export function resumeDraft(progress: ProgressMap, draft: RecentDraft | null, now: Date, writtenAt?: string) {
	if (!draft || !Number.isFinite(draft.updatedAt) || now.getTime() - draft.updatedAt > 7 * reviewIntervalMs ||
		draft.updatedAt > now.getTime() + 60_000 || progress[draft.questionId]?.solved) return;
	const latest = latestCodingAttempt(progress);
	if ((latest && Date.parse(latest.recordedAt) + 2000 >= draft.updatedAt) ||
		(writtenAt && Date.parse(writtenAt) >= draft.updatedAt)) return;
	const { questionId, assessment } = draft;
	if (assessment !== null && !validCheckMode(questionId, assessment)) return;
	const question = findQuestion(questionId);
	if (!question) return;
	return {
		question, kind: assessment ?? 'application' as const,
		href: '/practice/' + encodeURIComponent(questionId) + (assessment ? '?mode=' + assessment : ''),
		reason: 'Continue where you left off.'
	};
}

export function practiceOptionsForText(progress: ProgressMap, relatedIds: readonly string[], verdict?: TextGrade['verdict'], now = new Date()) {
	const forward = practiceOptions(progress, undefined, now).filter(({ kind }) => kind !== 'repair');
	const attempted = topicAttempts(progress);
	const reserved = reservedYears(progress);
	let related = relatedPracticeOptions(progress, relatedIds, verdict).filter(({ skillId, question }) =>
		!reservedExercise(question.id, reserved) && (attempted.has(skillId) || canIntroduce(skillId, attempted)));
	if (forward.some(({ introductory }) => introductory)) {
		related = introductoryChoices(related.filter(isEasy));
	}
	const forwardIds = new Set(forward.map(({ question }) => question.id));
	// Once coding has established a pace, a correct answer can refine that path without restarting it.
	const relevant = writtenNeedsRepair(verdict) || !Object.values(progress).some(({ solved }) => solved)
		? related : related.filter(({ question }) => forwardIds.has(question.id));
	return distinct([...relevant, ...forward]);
}

function nextPracticeContext(progress: ProgressMap, recommendation: NextProblemRecommendation | null,
	submitted: PracticeAttempt | undefined, now: Date) {
	if (recommendation?.curriculumVersion && recommendation.curriculumVersion !== curriculumVersion) recommendation = null;
	const prior = submitted ?? latestCodingAttempt(progress);
	const textDate = recommendation?.basedOnTextAt;
	const latestText = !submitted && textDate && (!prior || textDate > prior.recordedAt ||
		(textDate === prior.recordedAt && recommendation!.basedOnAttemptId >= prior.attemptId));
	const currentRecommendation = recommendation && (latestText || prior?.attemptId === recommendation.basedOnAttemptId)
		? recommendation : null;
	const options = latestText && recommendation
		? practiceOptionsForText(progress, recommendation.relatedPicks ?? (recommendation.relatedToText === false ? [] : [recommendation.questionId]),
			recommendation.relatedPicks?.length || recommendation.relatedToText ? recommendation.basedOnTextVerdict : undefined, now)
		: practiceOptions(progress, submitted, now);
	const suggested = options.find(({ question, alternativeOnly }) => !alternativeOnly && question.id === currentRecommendation?.questionId &&
		(!options[0]?.priority || options[0].question.id === question.id));
	const resultAccepted = latestText ? !writtenNeedsRepair(currentRecommendation?.basedOnTextVerdict) : prior?.passed;
	const primary = suggested && currentRecommendation
		? { ...suggested, reason: suggested.kind === 'transfer' || suggested.kind === 'check' || resultAccepted ? suggested.reason : currentRecommendation.reason }
		: options[0];
	return { primary, options, picks: suggested ? currentRecommendation?.picks ?? [] : [] };
}

export function chooseNextExercise(
	progress: ProgressMap, recommendation: NextProblemRecommendation | null, submitted?: PracticeAttempt, now = new Date()
) {
	return nextPracticeContext(progress, recommendation, submitted, now).primary;
}

export function rankPracticeAlternatives<T extends { skillId: string }>(
	primarySkillId: string, eligible: readonly T[], ranked: readonly T[] = []
) {
	const selected = new Set(ranked);
	const topics = new Set([primarySkillId, ...ranked.map(({ skillId }) => skillId)]);
	const varied: T[] = [];
	const repeated: T[] = [];
	for (const option of eligible) {
		if (selected.has(option)) continue;
		(topics.has(option.skillId) ? repeated : varied).push(option);
		topics.add(option.skillId);
	}
	return [...selected, ...varied, ...repeated].slice(0, 2);
}

export function choosePracticeRecommendations(progress: ProgressMap, recommendation: NextProblemRecommendation | null, now = new Date()) {
	const { primary, options, picks } = nextPracticeContext(progress, recommendation, undefined, now);
	if (!primary) return [];
	const eligible = options.filter(({ question }) => question.id !== primary.question.id && !progress[question.id]?.solved);
	const byId = new Map(eligible.map((option) => [option.question.id, option]));
	const ranked = picks.flatMap((id) => byId.get(id) ?? []);
	return [primary, ...rankPracticeAlternatives(primary.skillId, eligible, ranked)];
}
